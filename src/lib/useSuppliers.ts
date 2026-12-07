import { useEffect, useState } from 'react'
import type { SupplierPart } from '../types'

export interface SupplierSearchResponse {
  items: SupplierPart[]
  errors: { supplier: string; message: string }[]
  updatedAt: string
}

export function mergeSupplierParts(current: SupplierPart[], incoming: SupplierPart[]) {
  const result = new Map(current.map(part => [part.id, part]))
  for (const part of incoming) result.set(part.id, part)
  return [...result.values()]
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
