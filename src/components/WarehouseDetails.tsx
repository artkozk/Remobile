import { useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, ClipboardCheck, History, Package, Pencil } from 'lucide-react'
import { applyStockMovement } from '../lib/inventory'
import { money, shortDate } from '../lib/search'
import type { Part, StockMovement } from '../types'
import { Modal } from './Modal'
import { Select } from './Select'

const operationTypes: StockMovement['type'][] = ['Поступление', 'Списание', 'Инвентаризация']

export function WarehouseDetails({ part, onClose, onChange, onEdit, onOpenOrder }: {
  part: Part
  onClose: () => void
  onChange: (part: Part) => void
  onEdit: () => void
  onOpenOrder: (id: string) => void
}) {
  const [operation, setOperation] = useState<StockMovement['type'] | null>(null)
  const [amount, setAmount] = useState(1)
  const [actual, setActual] = useState(part.stock)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const movements = part.movements ?? []

  const submit = () => {
    try {
      if (operation === 'Инвентаризация') {
        if (!Number.isInteger(actual) || actual < 0) throw new Error('Введите фактический остаток целым числом')
        onChange(applyStockMovement(part, actual - part.stock, 'Инвентаризация', { comment: comment || `Фактический остаток: ${actual} шт.` }))
      } else {
        if (!Number.isInteger(amount) || amount <= 0) throw new Error('Введите целое количество больше нуля')
        onChange(applyStockMovement(part, operation === 'Поступление' ? amount : -amount, operation ?? 'Списание', { comment }))
      }
      setOperation(null); setComment(''); setAmount(1); setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось изменить остаток')
    }
  }

  return <Modal title={`Товар · ${part.code}`} onClose={onClose} wide><div className="warehouse-detail">
    <header className="warehouse-product-header"><span className="warehouse-product-icon"><Package size={24} /></span><div><h3>{part.name}</h3><p>{part.group || `${part.brand} / ${part.category}`}</p></div><button className="secondary-button" onClick={onEdit}><Pencil size={16} />Редактировать</button></header>
    <div className="warehouse-product-stats"><div><span>Остаток</span><strong className={part.stock <= part.minStock ? 'stock-low-text' : ''}>{part.stock} шт.</strong></div><div><span>Минимум</span><strong>{part.minStock} шт.</strong></div><div><span>Закупка</span><strong>{money(part.purchasePrice)}</strong></div><div><span>Ремонтная</span><strong>{money(part.repairPrice)}</strong></div><div><span>Розничная</span><strong>{money(part.retailPrice)}</strong></div></div>
    <dl className="warehouse-product-info"><div><dt>Бренд</dt><dd>{part.brand || '—'}</dd></div><div><dt>Категория</dt><dd>{part.category}</dd></div><div><dt>Тип устройства</dt><dd>{part.deviceTypes.join(', ')}</dd></div><div><dt>Совместимые модели</dt><dd>{part.models.join(', ') || '—'}</dd></div><div><dt>Поставщик</dt><dd>{part.supplier}</dd></div><div><dt>Гарантия</dt><dd>{part.warrantyDays} дн.</dd></div></dl>
    <div className="stock-operation-actions"><button className="primary-button" onClick={() => { setOperation('Поступление'); setActual(part.stock); setError('') }}><ArrowDownToLine size={16} />Оприходовать</button><button className="secondary-button" onClick={() => { setOperation('Списание'); setActual(part.stock); setError('') }}><ArrowUpFromLine size={16} />Списать</button><button className="secondary-button" onClick={() => { setOperation('Инвентаризация'); setActual(part.stock); setError('') }}><ClipboardCheck size={16} />Инвентаризация</button></div>
    {operation && <section className="stock-operation-form"><h3>{operation}</h3><div className="form-grid two">{operation === 'Инвентаризация' ? <label>Фактический остаток, шт.<input autoFocus type="number" min="0" step="1" value={actual} onChange={event => setActual(Number(event.target.value))} /></label> : <label>Количество, шт.<input autoFocus type="number" min="1" step="1" value={amount} onChange={event => setAmount(Number(event.target.value))} /></label>}<label>Операция<Select ariaLabel="Тип складской операции" value={operation} onChange={value => { setOperation(value as StockMovement['type']); setError('') }} options={operationTypes} /></label><label className="field-full">Комментарий<input value={comment} onChange={event => setComment(event.target.value)} placeholder="Причина, документ или поставщик" /></label></div>{error && <p className="form-error" role="alert">{error}</p>}<footer><button className="primary-button" onClick={submit}>Провести операцию</button><button className="secondary-button" onClick={() => { setOperation(null); setError('') }}>Отмена</button></footer></section>}
    <section className="stock-history"><header><History size={17} /><h3>История движения</h3><span>{movements.length}</span></header>{movements.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Дата</th><th>Операция</th><th>Изменение</th><th>Остаток</th><th>Документ / комментарий</th></tr></thead><tbody>{movements.map(movement => <tr key={movement.id}><td>{shortDate(movement.at)}</td><td>{movement.type}</td><td className={movement.quantity >= 0 ? 'money-in' : 'money-out'}>{movement.quantity > 0 ? '+' : ''}{movement.quantity} шт.</td><td>{movement.before} → <strong>{movement.after}</strong></td><td>{movement.orderId && movement.orderNumber ? <button className="table-link" onClick={() => onOpenOrder(movement.orderId!)}>{movement.orderNumber}</button> : '—'}{movement.comment && <small>{movement.comment}</small>}</td></tr>)}</tbody></table></div> : <div className="empty-state">Движений после импорта ещё не было. Новые операции будут сохранены здесь.</div>}</section>
  </div></Modal>
}
