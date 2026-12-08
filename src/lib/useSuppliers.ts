import { useEffect, useState } from 'react'
import { supplierParts } from '../data'
import { readDatabaseValue, updateDatabase } from './database'
import type { SupplierPart } from '../types'

export interface SupplierSearchResponse {
  items: SupplierPart[]
  errors: { supplier: string; message: string }[]
  updatedAt: string
}

export function mergeSupplierParts(current: SupplierPart[], incoming: SupplierPart[]) {
  function merge(existing: SupplierPart | undefined, part: SupplierPart) {
    if (!existing) return part
    if (existing.priceBasis === 'personal' && part.priceBasis !== 'personal') {
      return { ...existing, url: existing.url || part.url }
    }
    return { ...part, id: existing.id, url: part.url || existing.url }
  }
  const byId = new Map<string, SupplierPart>()
  for (const part of [...current, ...incoming]) byId.set(part.id, merge(byId.get(part.id), part))
  const bySku = new Map<string, SupplierPart>()
  for (const part of byId.values()) {
    const sku = part.sku?.trim().toUpperCase()
    const key = sku ? `${part.supplier}:sku:${sku}` : `id:${part.id}`
    bySku.set(key, merge(bySku.get(key), part))
  }
  return [...bySku.values()]
}

export function pricedSupplierPart(part: SupplierPart, discounts?: Partial<Record<SupplierPart['supplier'], number>>) {
  const discount = discounts?.[part.supplier] ?? 0
  if (!discount || part.priceBasis === 'personal') return part
  return { ...part, price: Math.round(part.price * (100 - discount)) / 100, priceType: `Расчёт со скидкой ${discount}%` }
}

const catalogKey = 'supplier-catalog-v2'
function savedCatalog() {
  try {
    const legacy: SupplierPart[] | null = JSON.parse(localStorage.getItem('remobile-supplier-catalog-v1') ?? 'null')
    if (Array.isArray(legacy) && legacy.length) return legacy
  } catch { /* Start from the bundled examples. */ }
  return supplierParts
}

export function useSupplierCatalog(enabled: boolean) {
  const [parts, setParts] = useState(supplierParts)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!enabled) return
    let active = true
    void readDatabaseValue<SupplierPart[]>(catalogKey).then(stored => {
      if (!active) return
      setParts(stored ?? savedCatalog())
      setReady(true)
    }, () => {
      if (active) setError('Не удалось открыть сохранённый каталог')
    })
    return () => { active = false }
  }, [enabled])

  async function save(update: (current: SupplierPart[]) => SupplierPart[]) {
    let parts: SupplierPart[] = []
    await updateDatabase([catalogKey], values => {
      parts = update(values[catalogKey] as SupplierPart[] | undefined ?? savedCatalog())
      return [[catalogKey, parts]]
    })
    setParts(parts)
  }

  return { parts, save, ready, error }
}

export async function requestSupplierParts(query: string, signal?: AbortSignal): Promise<SupplierSearchResponse> {
  const response = await fetch(`/api/suppliers/search?q=${encodeURIComponent(query)}`, { signal })
  const data = await response.json() as SupplierSearchResponse & { error?: string }
  if (!response.ok) throw new Error(data.error || 'Не удалось обновить каталоги')
  return { items: Array.isArray(data.items) ? data.items : [], errors: data.errors ?? [], updatedAt: data.updatedAt }
}

export function useSupplierSearch(query: string, enabled: boolean) {
  const [items, setItems] = useState<SupplierPart[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!enabled || query.trim().length < 2) { setItems([]); setLoading(false); setError(''); return }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true); setError('')
      try {
        const result = await requestSupplierParts(query, controller.signal)
        setItems(result.items)
        if (!result.items.length && result.errors.length) setError(result.errors.map(item => `${item.supplier}: ${item.message}`).join(' · '))
      } catch (cause) {
        if (controller.signal.aborted) return
        setItems([])
        setError(cause instanceof Error ? cause.message : 'Каталоги временно недоступны')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 450)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, enabled])
  return { items, loading, error }
}
