import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Settings } from 'lucide-react'
import type { OrderStatus } from '../types'
import { orderStatuses, statusClass } from '../lib/status'

export function StatusControl({ value, onChange, onSettings }: { value: OrderStatus; onChange: (status: OrderStatus) => void; onSettings?: () => void }) {
  const options = orderStatuses.filter(status => status !== value
    && (!['Выдан', 'Без ремонта'].includes(value) || !['Выдан', 'Без ремонта'].includes(status)))
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!button.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); button.current?.focus() }
    }
    const closeOnScroll = () => setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', closeOnScroll)
    window.addEventListener('scroll', closeOnScroll, true)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', closeOnScroll)
      window.removeEventListener('scroll', closeOnScroll, true)
    }
  }, [open])

  const toggle = () => {
    if (!open && button.current) {
      const rect = button.current.getBoundingClientRect()
      const menuHeight = options.length * 34 + (onSettings ? 42 : 12)
      const top = rect.bottom + menuHeight + 6 > window.innerHeight ? Math.max(8, rect.top - menuHeight - 4) : rect.bottom + 4
      setPosition({ top, left: Math.min(rect.left, window.innerWidth - 176) })
    }
    setOpen(!open)
  }

  return <>
    <button ref={button} type="button" className={`status ${statusClass(value)}`} onClick={event => { event.stopPropagation(); toggle() }} aria-label={`Статус заказа: ${value}`} aria-haspopup="menu" aria-expanded={open}>{value}</button>
    {open && createPortal(<div ref={menu} className="status-menu" role="menu" style={position} onClick={event => event.stopPropagation()}>
      {onSettings && <button type="button" className="status-settings" onClick={() => { setOpen(false); onSettings() }} aria-label="Настроить статусы"><Settings size={17} /></button>}
      {options.map(status => <button type="button" role="menuitem" key={status} className={`status ${statusClass(status)}`} onClick={() => { onChange(status); setOpen(false); button.current?.focus() }}>{status}</button>)}
    </div>, document.body)}
  </>
}
