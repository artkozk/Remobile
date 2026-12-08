import { useEffect, useRef, useState, type SetStateAction } from 'react'
import { initialCashState } from '../data'
import type { CashState, Part, Sale } from '../types'
import { readDatabaseValue, updateDatabase } from './database'
import { mergeImportedCash } from './finance'
import { mergeImportedPartPrices } from './inventory'
import type { Ledger } from './sales'
import { fetchWorkspaceSeed } from './useWorkspaceOrders'

const cashStorageKey = 'remobile-cash-v1'
const keys = ['ledger-revision', 'parts', 'cash-v2', 'sales']
type VersionedLedger = Ledger & { revision: number }
export type WorkspaceWrite = {
  keys: string[]
  write: (values: Record<string, unknown>) => [string, unknown][]
}

function fromValues(values: Record<string, unknown>): VersionedLedger | undefined {
  if (typeof values['ledger-revision'] !== 'number') return
  return {
    revision: values['ledger-revision'],
    parts: values.parts as Part[],
    cash: values['cash-v2'] as CashState,
    sales: values.sales as Sale[],
  }
}

function legacyCash(): CashState {
  try {
    const stored: CashState | null = JSON.parse(localStorage.getItem(cashStorageKey) ?? 'null')
    if (stored?.accounts?.length && Array.isArray(stored.transactions)) return stored
  } catch { /* Start with the imported cash accounts. */ }
  return initialCashState
}

function entries(next: VersionedLedger, previous?: VersionedLedger): [string, unknown][] {
  const values: [string, unknown][] = [['ledger-revision', next.revision]]
  if (next.parts !== previous?.parts) values.push(['parts', next.parts])
  if (next.cash !== previous?.cash) values.push(['cash-v2', next.cash])
  if (next.sales !== previous?.sales) values.push(['sales', next.sales])
  return values
}

async function loadOperations() {
  const revision = await readDatabaseValue<number>('ledger-revision')
  const imported = revision === undefined
    ? await fetchWorkspaceSeed<{ parts: Part[]; cash?: CashState }>('operations')
    : undefined
  let ledger!: VersionedLedger
  await updateDatabase(keys, values => {
    const stored = fromValues(values)
    if (stored) { ledger = stored; return [] }
    if (!imported) throw new Error('Нужна выгрузка склада и кассы')
    const saved = values.parts as Part[] | undefined
    const migratePrices = saved && localStorage.getItem('remobile-stock-prices-v2') !== 'done'
    ledger = {
      revision: 0,
      parts: migratePrices ? mergeImportedPartPrices(saved, imported.parts) : saved ?? imported.parts,
      cash: mergeImportedCash(legacyCash(), imported.cash),
      sales: [],
    }
    return entries(ledger)
  })
  return ledger
}

const emptyLedger: VersionedLedger = { parts: [], cash: initialCashState, sales: [], revision: 0 }

export function useOperations(enabled: boolean) {
  const [ledger, setLedger] = useState(emptyLedger)
  const latest = useRef<VersionedLedger | undefined>(undefined)
  const queued = useRef<Promise<void>>(Promise.resolve())
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!enabled) return
    let active = true
    void loadOperations().then(next => {
      if (!active) return
      latest.current = next
      setLedger(next)
      setReady(true)
    }, () => {
      if (active) setError('Склад и касса не загрузились. Обновите страницу, чтобы повторить.')
    })
    return () => { active = false }
  }, [enabled])

  useEffect(() => {
    if (!ready) return
    try { localStorage.setItem(cashStorageKey, JSON.stringify(ledger.cash)) } catch { /* IndexedDB stores the journal. */ }
  }, [ready, ledger.cash])

  function change(update: (previous: Ledger) => Ledger, workspace?: WorkspaceWrite): Promise<string> {
    const previous = latest.current
    if (!previous) return Promise.resolve('Склад и касса ещё загружаются')
    let result: Ledger
    try { result = update(previous) } catch (cause) {
      return Promise.resolve(cause instanceof Error ? cause.message : 'Операцию не удалось провести')
    }
    if (result === previous && !workspace) return Promise.resolve('')

    const next = { ...result, revision: previous.revision + 1 }
    latest.current = next
    setLedger(next)
    // The finance, stock and sales records either commit together or roll back together.
    const saved = queued.current.then(() => updateDatabase(['ledger-revision', ...(workspace?.keys ?? [])], values => {
      if (values['ledger-revision'] !== previous.revision) throw new Error('Склад или касса изменились в другой вкладке. Проверьте данные и повторите операцию.')
      return [...entries(next, previous), ...(workspace?.write(values) ?? [])]
    })).then(() => {
      setError('')
      return ''
    }, async cause => {
      const message = cause instanceof Error ? cause.message : 'Склад и кассу не удалось сохранить'
      if (latest.current === next) {
        const stored = await loadOperations().catch(() => undefined)
        if (latest.current === next) {
          latest.current = stored
          if (stored) setLedger(stored)
          else setReady(false)
        }
      }
      setError(message)
      return message
    })
    queued.current = saved.then(() => undefined)
    return saved
  }

  const setParts = (value: SetStateAction<Part[]>) => change(previous => ({
    ...previous, parts: typeof value === 'function' ? value(previous.parts) : value,
  }))
  const setCashState = (value: SetStateAction<CashState>) => change(previous => ({
    ...previous, cash: typeof value === 'function' ? value(previous.cash) : value,
  }))
  return { ...ledger, ready, error, change, setParts, setCashState }
}
