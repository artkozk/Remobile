import { useRef, useState, type FormEvent } from 'react'
import type { SupplierPart } from '../types'
import { Modal } from './Modal'

export interface SupplierImportOptions {
  supplier: SupplierPart['supplier']
  basis: NonNullable<SupplierPart['priceBasis']>
  full: boolean
}

export function SupplierImportDialog({ initialSupplier, onImport, onClose }: {
  initialSupplier: SupplierPart['supplier']
  onImport: (file: File, options: SupplierImportOptions) => Promise<void>
  onClose: () => void
}) {
  const [supplier, setSupplier] = useState(initialSupplier)
  const [basis, setBasis] = useState<SupplierImportOptions['basis'] | ''>('')
  const [full, setFull] = useState(false)
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const pending = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || !file || !basis) return
    pending.current = true
    setLoading(true)
    setError('')
    try {
      await onImport(file, { supplier, basis, full })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось сохранить прайс')
    } finally {
      pending.current = false
      setLoading(false)
    }
  }

  return <Modal title="Импорт прайс-листа" onClose={() => { if (!pending.current) onClose() }}>
    <form className="form-content sale-form" onSubmit={event => void submit(event)}>
      <label>Поставщик<select value={supplier} onChange={event => setSupplier(event.target.value as SupplierPart['supplier'])}><option value="Smart48">Smart48</option><option value="Liberty">Liberty Project</option></select></label>
      <label>Цены в файле<select required value={basis} onChange={event => setBasis(event.target.value as SupplierImportOptions['basis'] | '')}>
        <option value="">Выберите тип цены</option><option value="personal">Персональные, скидка учтена</option><option value="base">Базовые, применить настроенную скидку</option>
      </select></label>
      <label>Файл CSV, TSV или JSON<input required type="file" accept=".csv,.tsv,.json" onChange={event => setFile(event.target.files?.[0])} /></label>
      <label className="supplier-option"><input type="checkbox" checked={full} onChange={event => setFull(event.target.checked)} />Заменить сохранённый каталог этого поставщика целиком</label>
      <small>Обязательные колонки — название и цена. Добавьте артикул, остаток и совместимость, если они есть в выгрузке.</small>
      {error && <p className="supplier-search-status error" role="alert">{error}</p>}
      <footer className="sale-actions"><button type="button" className="secondary-button" disabled={loading} onClick={onClose}>Отмена</button><button className="primary-button" disabled={loading || !file || !basis}>{loading ? 'Загрузка…' : 'Импортировать'}</button></footer>
    </form>
  </Modal>
}
