import { useMemo, useState } from 'react'
import { Check, PackagePlus } from 'lucide-react'
import { inferPart } from '../lib/domain'
import type { Part, Supplier } from '../types'
import { Modal } from './Modal'

export function WarehouseForm({ onClose, onSave }: { onClose: () => void; onSave: (part: Part) => void }) {
  const [name, setName] = useState('')
  const [stock, setStock] = useState(1)
  const [minStock, setMinStock] = useState(1)
  const [purchasePrice, setPurchasePrice] = useState(0)
  const [repairPrice, setRepairPrice] = useState(0)
  const [retailPrice, setRetailPrice] = useState(0)
  const [supplier, setSupplier] = useState<Supplier>('Smart48')
  const [models, setModels] = useState('')
  const [error, setError] = useState('')
  const inferred = useMemo(() => inferPart(name), [name])
  const save = () => {
    if (!name.trim() || purchasePrice < 0 || retailPrice < 0) { setError('Введите название и проверьте цены.'); return }
    onSave({ id: Math.random().toString(36).slice(2), code: String(Math.floor(1000 + Math.random() * 9000)), name: name.trim(), brand: inferred.brand, category: inferred.category, deviceTypes: inferred.deviceTypes, models: models.trim() ? models.split(',').map(x => x.trim()).filter(Boolean) : inferred.models, stock, minStock, purchasePrice, repairPrice, retailPrice, supplier, warrantyDays: 30 })
  }
  return <Modal title="Новый товар" onClose={onClose}><div className="simple-form">
    <label>Название <b>*</b><input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Дисплей Xiaomi Redmi Note 13…" /></label>
    {name && <div className="classification"><Check size={18} /><div><strong>Категория определена автоматически</strong><span>{inferred.brand} → {inferred.category} → {inferred.deviceTypes.join(', ')}</span></div></div>}
    <div className="form-grid two"><label>Совместимые модели<input value={models} onChange={e => setModels(e.target.value)} placeholder={inferred.models.join(', ') || 'Определятся из названия'} /></label><label>Поставщик<select value={supplier} onChange={e => setSupplier(e.target.value as Supplier)}><option>Smart48</option><option>Liberty</option><option>Другой</option><option>Склад</option></select></label><label>Количество<input type="number" min="0" value={stock} onChange={e => setStock(Number(e.target.value))} /></label><label>Минимальный остаток<input type="number" min="0" value={minStock} onChange={e => setMinStock(Number(e.target.value))} /></label><label>Закупочная цена, ₽<input type="number" min="0" value={purchasePrice} onChange={e => setPurchasePrice(Number(e.target.value))} /></label><label>Ремонтная цена, ₽<input type="number" min="0" value={repairPrice} onChange={e => setRepairPrice(Number(e.target.value))} /></label><label>Розничная цена, ₽<input type="number" min="0" value={retailPrice} onChange={e => setRetailPrice(Number(e.target.value))} /></label></div>
    {error && <p className="form-error">{error}</p>}<button className="primary-button full" onClick={save}><PackagePlus size={18} />Добавить на склад</button>
  </div></Modal>
}
