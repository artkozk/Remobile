import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type SelectOption = { value: string; label: string; hint?: string }

export function Select({ value, options, onChange, ariaLabel, disabled = false, className = '' }: {
  value: string
  options: (string | SelectOption)[]
  onChange: (value: string) => void
  ariaLabel: string
  disabled?: boolean
  className?: string
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const normalized = options.map(option => typeof option === 'string' ? { value: option, label: option } : option)
  const selected = normalized.find(option => option.value === value)
  const currentIndex = Math.max(0, normalized.findIndex(option => option.value === value))

  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"], [role="option"]')?.focus()
  }, [open])

  const choose = (option: SelectOption) => {
    onChange(option.value)
    setOpen(false)
    root.current?.querySelector<HTMLButtonElement>('[role="combobox"]')?.focus()
  }

  const onTriggerKeyDown = (event: React.KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      setActive(currentIndex)
      setOpen(true)
    }
  }

  const onOptionKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); root.current?.querySelector<HTMLButtonElement>('[role="combobox"]')?.focus(); return }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = (index + (event.key === 'ArrowDown' ? 1 : -1) + normalized.length) % normalized.length
      setActive(next)
      root.current?.querySelectorAll<HTMLElement>('[role="option"]')[next]?.focus()
    }
    if (event.key === 'Tab') setOpen(false)
  }

  return <div ref={root} className={`app-select ${open ? 'open' : ''} ${className}`}>
    <button id={id} type="button" role="combobox" aria-label={ariaLabel} aria-expanded={open} aria-controls={`${id}-list`} aria-haspopup="listbox" disabled={disabled || !normalized.length} onClick={() => { setActive(currentIndex); setOpen(!open) }} onKeyDown={onTriggerKeyDown}>
      <span>{selected?.label ?? value ?? 'Не выбрано'}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div id={`${id}-list`} className="app-select-menu" role="listbox" aria-label={ariaLabel}>
      {normalized.map((option, index) => <button id={`${id}-option-${index}`} type="button" role="option" aria-selected={option.value === value} tabIndex={index === active ? 0 : -1} key={option.value} onClick={() => choose(option)} onKeyDown={event => onOptionKeyDown(event, index)}>
        <span>{option.label}{option.hint && <small>{option.hint}</small>}</span>{option.value === value && <Check size={15} />}
      </button>)}
    </div>}
  </div>
}
