import { useRef, useState } from 'react'
import { Check, PackagePlus, Save } from 'lucide-react'
import { inferPart } from '../lib/domain'
import type { DeviceType, Part, Supplier } from '../types'
import { Modal } from './Modal'
import { Select } from './Select'

const categories = ['Дисплеи', 'Аккумуляторы', 'Разъёмы', '3D-аналоги', 'Ремкомплекты и грибки', 'Кнопки', 'Шлейфы', 'Камеры', 'Запчасти для колонок', 'Прочее']
const deviceTypes = ['Смартфон', 'Планшет', 'Геймпад', 'Игровая приставка', 'Ноутбук', 'Колонка', 'Другое']

type StockPreset = { brand: string; model: string; type: DeviceType; category?: string }

export function WarehouseForm({ part, preset, onClose, onSave }: { part?: Part; preset?: StockPreset; onClose: () => void; onSave: (part: Part) => void | Promise<string> }) {
  const initialInference = inferPart(part?.name ?? '')
  const [name, setName] = useState(part?.name ?? '')
  const [code, setCode] = useState(() => part?.code ?? String(Date.now()).slice(-6))
  const [brand, setBrand] = useState(part?.brand ?? preset?.brand ?? '')
  const [category, setCategory] = useState(part?.category ?? preset?.category ?? 'Прочее')
  const [group, setGroup] = useState(part?.group ?? '')
  const [deviceType, setDeviceType] = useState(part?.deviceTypes[0] ?? preset?.type ?? 'Смартфон')
  const [stock, setStock] = useState(part?.stock ?? 1)
  const [minStock, setMinStock] = useState(part?.minStock ?? 1)
  const [purchasePrice, setPurchasePrice] = useState(part?.purchasePrice ?? 0)
  const [repairPrice, setRepairPrice] = useState(part?.repairPrice ?? 0)
  const [retailPrice, setRetailPrice] = useState(part?.retailPrice ?? 0)
  const [supplier, setSupplier] = useState<Supplier>(part?.supplier ?? 'Smart48')
  const [warrantyDays, setWarrantyDays] = useState(part?.warrantyDays ?? 30)
  const [models, setModels] = useState(part?.models.join(', ') ?? preset?.model ?? '')
  const [classificationTouched, setClassificationTouched] = useState(Boolean(part))
  const [groupTouched, setGroupTouched] = useState(Boolean(part?.group))
  const [error, setError] = useState('')
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)

  const changeName = (value: string) => {
    setName(value)
    if (part || classificationTouched) return
    const inferred = inferPart(value)
    setBrand(preset?.brand || (inferred.brand === 'Универсальное' ? '' : inferred.brand))
    setCategory(preset?.category ?? inferred.category)
    setDeviceType(preset?.type ?? inferred.deviceTypes[0])
    if (!models) setModels(inferred.models.join(', '))
    if (!groupTouched) {
      const groupBrand = preset?.brand || (inferred.brand === 'Универсальное' ? '' : inferred.brand)
      setGroup([groupBrand, preset?.category ?? inferred.category].filter(Boolean).join(' / '))
    }
  }
  const save = async () => {
    if (pending.current) return
    if (!name.trim()) { setError('Введите название товара'); return }
    if (!code.trim()) { setError('Введите код товара'); return }
    const numbers = [stock, minStock, purchasePrice, repairPrice, retailPrice, warrantyDays]
    if (numbers.some(value => !Number.isFinite(value) || value < 0) || !Number.isInteger(stock) || !Number.isInteger(minStock)) {
      setError('Количество должно быть целым, а цены и остатки — неотрицательными'); return
    }
    const inferred = inferPart(name)
    pending.current = true
    setSaving(true)
    const result = await onSave({
      id: part?.id ?? `P-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      code: code.trim(), name: name.trim(), brand: brand.trim() || inferred.brand, category,
      group: group.trim() || `${brand.trim() || inferred.brand} / ${category}`,
      deviceTypes: [deviceType],
      models: models.trim() ? models.split(',').map(value => value.trim()).filter(Boolean) : inferred.models,
      stock: part?.stock ?? stock, minStock, purchasePrice, repairPrice, retailPrice, supplier, warrantyDays,
      movements: part?.movements,
    })
    if (result) setError(result)
    pending.current = false
    setSaving(false)
  }
  return <Modal title={part ? 'Редактировать товар' : 'Новый товар'} onClose={() => { if (!pending.current) onClose() }}><div className="simple-form warehouse-form">
    <label>Название <b>*</b><input autoFocus value={name} onChange={event => changeName(event.target.value)} placeholder="Дисплей Xiaomi Redmi Note 13…" /></label>
    {name && <div className="classification"><Check size={18} /><div><strong>{classificationTouched ? 'Группа и совместимость' : 'Определено автоматически — можно изменить'}</strong><span>{brand || 'Бренд не указан'} → {category} → {deviceType}</span></div></div>}
    <div className="form-grid two">
      <label>Код товара <b>*</b><input value={code} onChange={event => setCode(event.target.value)} /></label>
      <label>Бренд<input value={brand} onChange={event => { setBrand(event.target.value); setClassificationTouched(true) }} placeholder="Xiaomi" /></label>
      <label>Категория<Select ariaLabel="Категория товара" value={category} onChange={value => { setCategory(value); setClassificationTouched(true) }} options={[...new Set([...categories, category])]} /></label>
      <label>Тип устройства<Select ariaLabel="Тип устройства товара" value={deviceType} onChange={value => { setDeviceType(value); setClassificationTouched(true) }} options={[...new Set([...deviceTypes, deviceType])]} /></label>
      <label className="field-full">Группа на складе<input value={group} onChange={event => { setGroup(event.target.value); setGroupTouched(true) }} placeholder="Xiaomi / Дисплеи" /></label>
      <label className="field-full">Совместимые модели<textarea value={models} onChange={event => setModels(event.target.value)} placeholder={initialInference.models.join(', ') || 'Например: Redmi Note 13, Redmi Note 13 Pro'} /></label>
      <label>Поставщик<Select ariaLabel="Поставщик товара" value={supplier} onChange={value => setSupplier(value as Supplier)} options={['Smart48', 'Liberty', 'Другой', 'Склад']} /></label>
      <label>Гарантия, дней<input type="number" min="0" step="1" value={warrantyDays} onChange={event => setWarrantyDays(Number(event.target.value))} /></label>
      <label>Количество<input type="number" min="0" step="1" value={stock} onChange={event => setStock(Number(event.target.value))} disabled={Boolean(part)} /></label>
      <label>Минимальный остаток<input type="number" min="0" step="1" value={minStock} onChange={event => setMinStock(Number(event.target.value))} /></label>
      <label>Закупочная цена, ₽<input type="number" min="0" step="0.01" value={purchasePrice} onChange={event => setPurchasePrice(Number(event.target.value))} /></label>
      <label>Ремонтная цена, ₽<input type="number" min="0" step="0.01" value={repairPrice} onChange={event => setRepairPrice(Number(event.target.value))} /></label>
      <label>Розничная цена, ₽<input type="number" min="0" step="0.01" value={retailPrice} onChange={event => setRetailPrice(Number(event.target.value))} /></label>
    </div>
    {part && <p className="field-hint">Остаток изменяется оприходованием, списанием или инвентаризацией в карточке товара.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button full" disabled={saving} onClick={save}>{part ? <Save size={18} /> : <PackagePlus size={18} />}{part ? 'Сохранить изменения' : 'Добавить на склад'}</button>
  </div></Modal>
}
