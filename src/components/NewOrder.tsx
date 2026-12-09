import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import advertisingSources from '../../public/remobile/advertising-sources.json'
import { ArrowRight, Check, Package, Plus, Search, Trash2, Wrench } from 'lucide-react'
import { deviceModels, employees } from '../data'
import { compatiblePart, inferDeviceType, orderTotals, ruleFor, ruleSupportsDevice } from '../lib/domain'
import { calculateWorkPrice, roundRepairQuote } from '../lib/pricing'
import { fuzzyFilter, money } from '../lib/search'
import { canonicalBrand, canonicalModel, suggestBrands, uniqueDeviceModels } from '../lib/deviceSearch'
import { mergeSupplierParts, pricedSupplierPart, useSupplierSearch } from '../lib/useSuppliers'
import type { AppSettings, CashAccount, DeviceType, OrderItem, Part, PaymentMethod, RepairOrder, RepairRule, SupplierPart } from '../types'
import { Modal } from './Modal'
import { Select } from './Select'
import { WarehouseForm } from './WarehouseForm'

const deviceTypes: DeviceType[] = ['Смартфон', 'Планшет', 'Геймпад', 'Игровая приставка', 'Ноутбук', 'Колонка']
const uid = () => Math.random().toString(36).slice(2, 9)
const localDateTime = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
const initialDueDate = localDateTime(new Date(Date.now() + 2 * 86400000))
const deviceCatalog = uniqueDeviceModels(deviceModels)

export function NewOrder({ parts, catalogParts, rules, settings, accounts, nextNumber, preset, onClose, onCreate, onSaveStock }: {
  parts: Part[]
  catalogParts: SupplierPart[]
  rules: RepairRule[]
  settings: AppSettings
  accounts: CashAccount[]
  nextNumber: string
  preset?: { brand: string; model: string; issue: string; partId: string } | null
  onClose: () => void
  onCreate: (order: RepairOrder, printReceipt?: boolean, payment?: { accountId: string; method: PaymentMethod }) => Promise<string>
  onSaveStock: (part: Part) => Promise<string>
}) {
  const [orderType, setOrderType] = useState('Платный')
  const [newStock, setNewStock] = useState(false)
  const [customer, setCustomer] = useState('')
  const [phones, setPhones] = useState([''])
  const [advertisingSource, setAdvertisingSource] = useState('')
  const [inn, setInn] = useState('')
  const [type, setType] = useState<DeviceType>(() => deviceModels.find(item => item.brand === preset?.brand && item.model === preset?.model)?.type ?? 'Смартфон')
  const [brand, setBrand] = useState(preset?.brand ?? '')
  const [model, setModel] = useState(preset?.model ?? '')
  const [showModels, setShowModels] = useState(false)
  const [showBrands, setShowBrands] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)
  const suggestionId = useId()
  const [problem, setProblem] = useState(preset?.issue ?? '')
  const [serial, setSerial] = useState('')
  const [color, setColor] = useState('')
  const [kit, setKit] = useState('')
  const [appearance, setAppearance] = useState(['царапины', 'потертости'])
  const [prepaymentEnabled, setPrepaymentEnabled] = useState(false)
  const [prepayment, setPrepayment] = useState(0)
  const [paymentAccount, setPaymentAccount] = useState(accounts.find(account => !account.archived)?.id ?? '')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Наличными')
  const [master, setMaster] = useState(employees[0].name)
  const [dueDate, setDueDate] = useState(initialDueDate)
  const [password, setPassword] = useState('')
  const [comment, setComment] = useState('')
  const [manualPrice, setManualPrice] = useState(1000)
  const [priceTouched, setPriceTouched] = useState(false)
  const [partChoice, setPartChoice] = useState(preset?.partId ?? '')
  const [excluded, setExcluded] = useState<string[]>([])
  const [extraItems, setExtraItems] = useState<OrderItem[]>([])
  const [extraWork, setExtraWork] = useState('')
  const [error, setError] = useState('')

  const modelResults = useMemo(() => {
    const typedModels = ['Смартфон', 'Другое'].includes(type) ? deviceCatalog : deviceCatalog.filter(item => item.type === type)
    return fuzzyFilter(typedModels, `${canonicalBrand(brand)} ${canonicalModel(model)}`, d => `${d.brand} ${d.model} ${d.type}`).slice(0, 6)
  }, [brand, model, type])
  const brandResults = useMemo(() => suggestBrands(deviceCatalog, brand), [brand])
  const brandsOpen = showBrands && Boolean(brand.trim()) && brandResults.length > 0
  const modelsOpen = showModels && Boolean(model.trim() || brand.trim())
  const effectiveType = inferDeviceType(type, brand, model)
  const issues = useMemo(() => [...new Set(rules.filter(rule => ruleSupportsDevice(rule, effectiveType, model)).map(rule => rule.issue))], [rules, effectiveType, model])
  const rule = ruleFor(rules, problem, effectiveType, model)
  const stockOptions = useMemo(() => rule?.partCategory && model ? parts.filter(p => p.stock > 0 && compatiblePart(p, effectiveType, model, rule.partCategory)) : [], [parts, rule, effectiveType, model])
  const supplierQuery = `${model} ${rule?.partCategory === 'Дисплеи' ? 'дисплей' : rule?.partCategory === 'Аккумуляторы' ? 'аккумулятор' : rule?.partCategory === 'Разъёмы' ? 'разъём' : rule?.partCategory ?? ''}`.trim()
  const liveSuppliers = useSupplierSearch(supplierQuery, Boolean(rule?.partCategory && model))
  const supplierOptions = useMemo(() => {
    if (!rule?.partCategory || !model) return []
    return mergeSupplierParts(catalogParts, liveSuppliers.items)
      .filter(part => part.stock > 0 && compatiblePart(part, effectiveType, model, rule.partCategory))
      .map(part => pricedSupplierPart(part, settings.supplierDiscounts))
  }, [rule, effectiveType, model, liveSuppliers.items, catalogParts, settings.supplierDiscounts])
  const selectedPart: Part | SupplierPart | undefined = [...stockOptions, ...supplierOptions].find(p => p.id === partChoice) ?? stockOptions[0] ?? supplierOptions[0]

  const automaticItems = useMemo(() => {
    if (!rule || excluded.includes('auto-work')) return []
    const result: OrderItem[] = []
    let partPrice = 0
    if (selectedPart && !excluded.includes('auto-part')) {
      const stock = 'purchasePrice' in selectedPart
      const price = stock ? selectedPart.repairPrice : Math.ceil(selectedPart.price * (1 + settings.supplierMarkup / 100) / 10) * 10
      const cost = stock ? selectedPart.purchasePrice : selectedPart.price
      partPrice = price
      result.push({ id: 'auto-part', kind: 'part', refId: stock ? selectedPart.id : undefined, code: stock ? selectedPart.code : selectedPart.sku, name: selectedPart.name, qty: 1, price, cost, warranty: stock && selectedPart.warrantyDays ? `${selectedPart.warrantyDays} дн.` : '30 дн.', salaryPercent: 0, source: stock ? 'stock' : 'supplier', supplier: stock ? 'Склад' : selectedPart.supplier, automatic: true })
    }
    const calculated = calculateWorkPrice(rule, settings.pricing, effectiveType, selectedPart)
    const extraPartsTotal = extraItems.filter(item => item.kind === 'part').reduce((sum, item) => sum + item.price * item.qty, 0)
    const baseWork = priceTouched
      ? Math.max(0, manualPrice - partPrice)
      : calculated.strategy === 'history' ? Math.max(0, calculated.amount - partPrice) : calculated.amount
    const workPrice = Math.max(0, baseWork - extraPartsTotal)
    result.unshift({ id: 'auto-work', kind: 'work', name: rule.workName, qty: 1, price: workPrice, cost: 0, warranty: rule.warrantyMonths ? `${rule.warrantyMonths} мес.` : 'нет', salaryPercent: rule.salaryPercent, source: 'custom', automatic: true })
    return result
  }, [rule, selectedPart, excluded, priceTouched, manualPrice, settings.supplierMarkup, settings.pricing, effectiveType, extraItems])
  const baseItems: OrderItem[] = rule ? automaticItems : problem && !excluded.includes('manual-work') ? [{ id: 'manual-work', kind: 'work', name: problem, qty: 1, price: manualPrice, cost: 0, warranty: '1 мес.', salaryPercent: 20, source: 'custom' }] : []
  const unroundedItems = [...baseItems, ...extraItems]
  const subtotal = orderTotals({ items: unroundedItems, prepayment: 0 }).total
  const rounding = !priceTouched && automaticItems.some(item => item.id === 'auto-work')
    ? Math.round((roundRepairQuote(subtotal) - subtotal) * 100) / 100
    : 0
  const items = rounding ? unroundedItems.map(item => item.id === 'auto-work'
    ? { ...item, price: Math.round((item.price + rounding) * 100) / 100 } : item) : unroundedItems
  const workCalculation = calculateWorkPrice(rule, settings.pricing, effectiveType, selectedPart)
  const totals = orderTotals({ items, prepayment: prepaymentEnabled ? prepayment : 0 })

  const selectModel = (value: typeof deviceModels[number]) => {
    setType(value.type); setBrand(value.brand); setModel(value.model); setShowModels(false); setPartChoice(''); setExcluded([]); setExtraItems([]); setExtraWork(''); setPriceTouched(false)
  }
  const selectBrand = (value: string) => {
    setBrand(value)
    setShowBrands(false)
  }
  const suggestionKeys = <T,>(event: KeyboardEvent<HTMLInputElement>, options: T[], visible: boolean, show: (value: boolean) => void, select: (option: T) => void) => {
    if (event.key === 'Escape' && visible) {
      event.stopPropagation(); show(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!options.length) return
      event.preventDefault(); show(true)
      const next = activeSuggestion < 0 ? (event.key === 'ArrowDown' ? 0 : options.length - 1) : activeSuggestion + (event.key === 'ArrowDown' ? 1 : -1)
      setActiveSuggestion((next + options.length) % options.length)
    } else if (event.key === 'Enter' && visible && options[activeSuggestion] !== undefined) {
      event.preventDefault(); select(options[activeSuggestion])
    }
  }
  const changeType = (value: DeviceType) => {
    setType(value); setBrand(''); setModel(''); setProblem(''); setPartChoice(''); setExcluded([]); setExtraItems([]); setExtraWork(''); setPriceTouched(false)
  }
  const addExtraWork = () => {
    if (!extraWork) return
    const extraRule = ruleFor(rules, extraWork, effectiveType, model)
    const calculated = calculateWorkPrice(extraRule, settings.pricing, effectiveType)
    setExtraItems(current => [...current, { id: uid(), kind: 'work', name: extraRule?.workName ?? extraWork, qty: 1, price: calculated.amount, cost: 0, warranty: extraRule?.warrantyMonths ? `${extraRule.warrantyMonths} мес.` : '1 мес.', salaryPercent: extraRule?.salaryPercent ?? 20, source: 'custom' }])
    setExtraWork('')
    setPriceTouched(false)
  }
  const addSelectedPart = () => {
    if (!selectedPart) return
    const stock = 'purchasePrice' in selectedPart
    const price = stock ? selectedPart.repairPrice : Math.ceil(selectedPart.price * (1 + settings.supplierMarkup / 100) / 10) * 10
    setExtraItems(current => [...current, { id: uid(), kind: 'part', refId: stock ? selectedPart.id : undefined, code: stock ? selectedPart.code : selectedPart.sku, name: selectedPart.name, qty: 1, price, cost: stock ? selectedPart.purchasePrice : selectedPart.price, warranty: stock && selectedPart.warrantyDays ? `${selectedPart.warrantyDays} дн.` : '30 дн.', salaryPercent: 0, source: stock ? 'stock' : 'supplier', supplier: stock ? 'Склад' : selectedPart.supplier }])
    setPriceTouched(false)
  }
  const buildOrder = (): RepairOrder | null => {
    if (!customer.trim()) { setError('Заполните имя клиента.'); return null }
    if (prepaymentEnabled && (prepayment < 0 || prepayment > totals.total)) { setError('Предоплата не может превышать стоимость заказа.'); return null }
    if (prepaymentEnabled && prepayment > 0 && !paymentAccount) { setError('Выберите кассу для предоплаты.'); return null }
    const now = new Date().toISOString()
    return {
      id: uid(), number: nextNumber, createdAt: now, dueDate: dueDate ? new Date(dueDate).toISOString() : '', status: 'Новый', orderType,
      customer: { name: customer.trim(), phone: phones.map(phone => phone.trim()).filter(Boolean).join(', '), inn: inn.trim() },
      device: { type: effectiveType, brand: canonicalBrand(brand), model: canonicalModel(model), serial, color, kit, appearance: appearance.join(', '), password }, problem, items: items.map(x => ({ ...x, id: uid() })),
      prepayment: prepaymentEnabled ? prepayment : 0, manager: employees[0].name, master, comment, recommendations: '', advertisingSource,
      history: [{ id: uid(), at: now, text: 'Заказ создан' }],
    }
  }
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)
  const submit = async (printReceipt = false) => {
    if (pending.current) return
    const order = buildOrder()
    if (!order) return
    pending.current = true
    setSaving(true)
    const error = await onCreate(order, printReceipt, prepaymentEnabled && prepayment > 0 ? { accountId: paymentAccount, method: paymentMethod } : undefined)
    pending.current = false
    if (error) { setError(error); setSaving(false) }
  }
  const close = () => { if (!pending.current) onClose() }

  return <><Modal title="Новый заказ" onClose={close} wide>
    <form className="new-order-form" autoComplete="off" onSubmit={event => { event.preventDefault(); submit() }}>
      <div className="form-content">
        <section className="form-section"><h3>Тип заказа</h3><label className="field-full"><span className="sr-only">Тип заказа</span><Select ariaLabel="Тип заказа" value={orderType} onChange={setOrderType} options={['Платный', 'Гарантийный']} /></label></section>
        <section className="form-section"><h3>Клиент</h3><div className="form-grid two">
          <label><span>Имя <b>*</b></span><input value={customer} onChange={e => setCustomer(e.target.value)} autoFocus /></label>
          <label>Телефон<div className="phone-field"><input value={phones[0]} onChange={e => setPhones([e.target.value, ...phones.slice(1)])} inputMode="tel" /><button type="button" className="icon-button" onClick={() => setPhones([...phones, ''])} aria-label="Добавить телефон"><Plus size={16} /></button></div></label>
          {phones.slice(1).map((phone, index) => <label key={index}>Дополнительный телефон<div className="phone-field"><input value={phone} onChange={e => setPhones(phones.map((value, phoneIndex) => phoneIndex === index + 1 ? e.target.value : value))} inputMode="tel" /><button type="button" className="icon-button" onClick={() => setPhones(phones.filter((_, phoneIndex) => phoneIndex !== index + 1))} aria-label="Удалить телефон"><Trash2 size={15} /></button></div></label>)}
          <label>Рекламный источник<Select ariaLabel="Рекламный источник" value={advertisingSource} onChange={setAdvertisingSource} options={[{ value: '', label: 'Не указан' }, ...advertisingSources]} /></label>
          <label>ИНН<input value={inn} onChange={e => setInn(e.target.value)} inputMode="numeric" /></label>
        </div></section>
        <section className="form-section"><h3>Устройство и неисправности</h3><div className="form-grid two">
          <label>Серийный номер / IMEI<input value={serial} onChange={e => setSerial(e.target.value)} /></label>
          <label>Тип устройства<Select ariaLabel="Тип устройства" value={type} onChange={changeType} options={[...deviceTypes, 'Другое']} /></label>
          <label className="search-field">Марка<input aria-label="Марка" role="combobox" autoComplete="off" spellCheck={false} aria-expanded={brandsOpen}
            aria-controls={brandsOpen ? `${suggestionId}-brands` : undefined} aria-autocomplete="list"
            aria-activedescendant={brandsOpen && brandResults[activeSuggestion] ? `${suggestionId}-brand-${activeSuggestion}` : undefined}
            value={brand} onChange={e => { setBrand(e.target.value); setShowBrands(true); setActiveSuggestion(-1) }}
            onFocus={() => { setShowBrands(true); setShowModels(false); setActiveSuggestion(-1) }} onBlur={() => setShowBrands(false)}
            onKeyDown={event => suggestionKeys(event, brandResults, brandsOpen, setShowBrands, selectBrand)} placeholder="Например: Samsung" />
            {brandsOpen && <div className="suggestions" role="listbox" id={`${suggestionId}-brands`} aria-label="Марки">{brandResults.map((value, index) => <button type="button" role="option" aria-selected={activeSuggestion === index} tabIndex={-1}
              id={`${suggestionId}-brand-${index}`} key={value} onMouseDown={event => event.preventDefault()} onClick={() => selectBrand(value)}>{value}</button>)}</div>}
          </label>
          <label className="search-field">Модель<div className="input-with-icon"><Search size={16} /><input aria-label="Модель" role="combobox" autoComplete="off" spellCheck={false} aria-expanded={modelsOpen && modelResults.length > 0}
            aria-controls={modelsOpen && modelResults.length ? `${suggestionId}-models` : undefined} aria-autocomplete="list"
            aria-activedescendant={modelsOpen && modelResults[activeSuggestion] ? `${suggestionId}-model-${activeSuggestion}` : undefined}
            value={model} onFocus={() => { setShowModels(true); setShowBrands(false); setActiveSuggestion(-1) }} onBlur={() => setShowModels(false)}
            onKeyDown={event => suggestionKeys(event, modelResults, modelsOpen, setShowModels, selectModel)}
            onChange={e => { setModel(e.target.value); setShowModels(true); setActiveSuggestion(-1); setPartChoice(''); setExcluded([]); setExtraItems([]); setExtraWork(''); setPriceTouched(false) }} placeholder="Например: iPhone 13" /></div>
            {modelsOpen && (modelResults.length ? <div className="suggestions" role="listbox" id={`${suggestionId}-models`} aria-label="Модели">{modelResults.map((d, index) => <button type="button" role="option" aria-selected={activeSuggestion === index} tabIndex={-1}
              id={`${suggestionId}-model-${index}`} key={`${d.brand}-${d.model}-${d.type}`} onMouseDown={event => event.preventDefault()} onClick={() => selectModel(d)}><span>{d.brand} <strong>{d.model}</strong><small>{d.type}</small></span><ArrowRight size={16} /></button>)}</div> : model.trim() && <div className="suggestions suggestion-empty">Использовать «{model}»</div>)}
          </label>
          <label>Цвет<input value={color} onChange={e => setColor(e.target.value)} /></label>
          <label>Комплектация<input value={kit} onChange={e => setKit(e.target.value)} /></label>
          <fieldset className="appearance-field"><legend>Внешний вид</legend>{['царапины', 'потертости'].map(value => <label className="checkbox-label" key={value}><input type="checkbox" checked={appearance.includes(value)} onChange={() => setAppearance(appearance.includes(value) ? appearance.filter(item => item !== value) : [...appearance, value])} />{value}</label>)}</fieldset>
          <label>Неисправность<input list="issues" value={problem} onChange={e => { setProblem(e.target.value); setPartChoice(''); setExcluded([]); setExtraItems([]); setExtraWork(''); setPriceTouched(false) }} placeholder={type === 'Геймпад' ? 'Например: дрейф стика' : ''} /><datalist id="issues">{issues.map(i => <option key={i} value={i} />)}</datalist></label>
          <div className="intake-stock-action"><button type="button" className="secondary-button" onClick={() => setNewStock(true)}><Plus size={15} />Новая запчасть на складе</button></div>
        </div></section>
        {(rule || problem) && <section className="form-section smart-section"><div className="section-title"><h3>Работы и запчасти</h3></div>
          {rule?.partCategory && model && <div className="part-picker"><div className="part-picker-heading"><span>{rule.partCategory}</span><small>{model}</small></div>
            {[...stockOptions, ...supplierOptions].length ? <div className="part-options">{stockOptions.map(p => <button type="button" className={selectedPart?.id === p.id ? 'selected' : ''} key={p.id} onClick={() => { setPartChoice(p.id); setExcluded(excluded.filter(x => x !== 'auto-part')); setPriceTouched(false) }}><Package size={18} /><span><strong>{p.name}</strong><small>Склад · {p.stock} шт. · себестоимость {money(p.purchasePrice)}</small></span><b>{money(p.repairPrice || p.purchasePrice)}</b>{selectedPart?.id === p.id && <Check size={17} />}</button>)}
              {supplierOptions.map(p => <button type="button" className={selectedPart?.id === p.id ? 'selected' : ''} key={p.id} onClick={() => { setPartChoice(p.id); setExcluded(excluded.filter(x => x !== 'auto-part')); setPriceTouched(false) }}><Package size={18} /><span><strong>{p.name}</strong><small>{p.supplier} · {p.quality || p.availability} · {p.availability}</small></span><b>{money(p.price)}</b>{selectedPart?.id === p.id && <Check size={17} />}</button>)}</div> : null}
            {(liveSuppliers.loading || liveSuppliers.error) && <div className="supplier-search-status" role="status">{liveSuppliers.loading ? 'Обновляем цены Smart48 и Liberty…' : `Не удалось обновить: ${liveSuppliers.error}. Показаны сохранённые цены.`}</div>}
            {selectedPart && <button type="button" className="text-button add-selected-part" onClick={addSelectedPart}><Plus size={15} />Добавить выбранную запчасть ещё раз</button>}
          </div>}
          <div className="auto-lines">{items.map(line => <div className="auto-line" key={line.id}>{line.kind === 'work' ? <Wrench size={18} /> : <Package size={18} />}<div><strong>{line.name}</strong><small>{line.kind === 'work' ? `Работа · зарплата ${line.salaryPercent}%` : `${line.source === 'stock' ? 'Списание со склада' : `Закупка: ${line.supplier}`} · себестоимость ${money(line.cost)}`}</small>{line.id === 'auto-work' && !priceTouched && <small className="price-explanation">{workCalculation.explanation}</small>}</div><b>{money(line.price)}</b><button type="button" className="icon-button danger" onClick={() => ['auto-work', 'auto-part', 'manual-work'].includes(line.id) ? setExcluded([...excluded, line.id]) : setExtraItems(extraItems.filter(item => item.id !== line.id))} aria-label={`Удалить ${line.name}`}><Trash2 size={17} /></button></div>)}</div>
          {issues.length > 1 && <div className="add-work-row"><Select ariaLabel="Дополнительная работа" value={extraWork} onChange={setExtraWork} options={[{ value: '', label: 'Выберите дополнительную работу' }, ...issues.filter(issue => issue !== rule?.issue && issue !== problem)]} /><button type="button" className="secondary-button" disabled={!extraWork} onClick={addExtraWork}><Plus size={15} />Добавить работу</button></div>}
        </section>}
        <section className="form-section"><h3>Дополнительная информация</h3><div className="form-grid two">
          <label>Ориентировочная цена<input type="number" min="0" value={priceTouched ? manualPrice : totals.total} onChange={e => { setManualPrice(Number(e.target.value)); setPriceTouched(true) }} /></label>
          <label>Предоплата<div className="prepayment-field">{prepaymentEnabled && <input aria-label="Сумма предоплаты" type="number" min="0" value={prepayment} onChange={e => setPrepayment(Number(e.target.value))} />}<button type="button" className="secondary-button" onClick={() => setPrepaymentEnabled(!prepaymentEnabled)}>{prepaymentEnabled ? 'Убрать' : 'Нет'}</button></div></label>
          {prepaymentEnabled && <><label>Касса предоплаты<Select ariaLabel="Касса предоплаты" value={paymentAccount} onChange={setPaymentAccount} options={accounts.filter(account => !account.archived).map(account => ({ value: account.id, label: account.name }))} /></label><label>Способ предоплаты<Select ariaLabel="Способ предоплаты" value={paymentMethod} onChange={value => setPaymentMethod(value as PaymentMethod)} options={['Наличными', 'Безналом']} /></label></>}
          <label>Мастер<Select ariaLabel="Мастер" value={master} onChange={setMaster} options={employees.map(employee => employee.name)} /></label>
          <label>Крайний срок<input type="datetime-local" value={dueDate} onChange={e => setDueDate(e.target.value)} /></label>
          <label>Пароль<input value={password} onChange={e => setPassword(e.target.value)} /></label>
        </div><label>Комментарий приемщика<textarea value={comment} onChange={e => setComment(e.target.value)} /></label></section>
      </div>
      <footer className="new-order-footer"><div className="new-order-total"><span>{rounding ? 'Предварительно, с округлением до 500 ₽' : 'Предварительно'}</span><strong>{money(totals.total)}</strong></div>{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="primary-button" disabled={saving}>Создать</button><button type="button" className="text-button" onClick={close}>Закрыть</button><button type="button" className="secondary-button" disabled={saving} onClick={() => void submit(true)}>Печать (1)</button></footer>
    </form>
  </Modal>
  {newStock && <WarehouseForm preset={{ brand: canonicalBrand(brand), model: canonicalModel(model), type: effectiveType, category: rule?.partCategory }}
    onClose={() => setNewStock(false)} onSave={async part => {
      const error = await onSaveStock(part)
      if (!error) {
        if (part.stock > 0 && rule?.partCategory && compatiblePart(part, effectiveType, model, rule.partCategory)) {
          setPartChoice(part.id); setExcluded(current => current.filter(id => id !== 'auto-part')); setPriceTouched(false)
        }
        setNewStock(false)
      }
      return error
    }} />}
  </>
}
