import { useMemo, useState } from 'react'
import { ArrowDownToLine, Search } from 'lucide-react'
import { fuzzyFilter, fuzzyScore, money, normalize } from '../lib/search'
import type { RepairRule } from '../types'

const PAGE_SIZE = 40

const confidenceLabel = (rule: RepairRule) => rule.confidence === 'high' ? 'Устойчивая цена' : rule.confidence === 'medium' ? 'Средняя точность' : 'Мало наблюдений'

export function PriceSettings({ rules, onChange, onExport }: {
  rules: RepairRule[]
  onChange: (rules: RepairRule[]) => void
  onExport: (rules: RepairRule[]) => void
}) {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('all')
  const [page, setPage] = useState(1)
  const filtered = useMemo(() => {
    const scoped = rules.filter(rule => scope === 'all'
      || (scope === 'models' && !rule.modelPatterns.includes(''))
      || (scope === 'general' && rule.modelPatterns.includes(''))
      || (scope === 'uncertain' && (rule.confidence === 'low' || rule.minPrice !== rule.maxPrice)))
    const text = (rule: RepairRule) => `${rule.workName} ${rule.issue} ${(rule.aliases ?? []).join(' ')} ${rule.modelPatterns.join(' ')} ${rule.deviceTypes.join(' ')}`
    const terms = normalize(query).split(' ').filter(Boolean)
    return fuzzyFilter(scoped, query, text).filter(rule => terms.every(term => fuzzyScore(term, text(rule)) > 0))
  }, [rules, query, scope])
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const update = (id: string, patch: Partial<RepairRule>) => onChange(rules.map(rule => rule.id === id ? { ...rule, ...patch } : rule))

  return <section className="panel settings-section price-settings">
    <header><div><h2>Прайс работ</h2><p>Фактические и индивидуальные цены. Для дисплеев и разъёмов сначала действуют правила автоматического расчёта выше.</p></div><button type="button" className="secondary-button" onClick={() => onExport(filtered)}><ArrowDownToLine size={16} />Экспорт CSV</button></header>
    <div className="price-toolbar">
      <div className="input-with-icon"><Search size={17} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Работа или модель…" aria-label="Поиск по прайсу" /></div>
      <select value={scope} onChange={event => { setScope(event.target.value); setPage(1) }} aria-label="Фильтр прайса">
        <option value="all">Все правила</option>
        <option value="models">По моделям</option>
        <option value="general">Общие цены</option>
        <option value="uncertain">Требуют проверки</option>
      </select>
      <span>{filtered.length} правил</span>
    </div>
    <div className="table-wrap"><table className="data-table price-table"><thead><tr><th>Вкл.</th><th>Работа и модель</th><th>Базовая / запасная</th><th>Наблюдения</th><th>Фактический диапазон</th><th>Расчёт и причина разброса</th></tr></thead><tbody>
      {visible.map(rule => <tr key={rule.id} className={rule.enabled === false ? 'rule-disabled' : ''}>
        <td><input type="checkbox" checked={rule.enabled !== false} onChange={event => update(rule.id, { enabled: event.target.checked })} aria-label={`Использовать ${rule.workName} ${rule.modelPatterns.join(' ')}`} /></td>
        <td><strong>{rule.workName}</strong><small>{rule.modelPatterns.filter(Boolean).join(', ') || 'Любая модель'} · {rule.deviceTypes.join(', ')}</small></td>
        <td><input className="price-rule-input" type="number" min="0" step="1" value={rule.fixedPrice} onChange={event => update(rule.id, { fixedPrice: Math.max(0, Number(event.target.value) || 0) })} aria-label={`Цена ${rule.workName} ${rule.modelPatterns.join(' ')}`} /></td>
        <td><strong>{rule.sampleCount ?? 0}</strong><small>{rule.recentCount ?? 0} за 180 дней · {confidenceLabel(rule)}</small></td>
        <td><strong>{money(rule.minPrice ?? rule.fixedPrice)}–{money(rule.maxPrice ?? rule.fixedPrice)}</strong><small>Медиана {money(rule.medianPrice ?? rule.fixedPrice)}</small></td>
        <td><span className="price-reason">{rule.reason || 'Цена задана вручную.'}</span></td>
      </tr>)}
    </tbody></table>{!visible.length && <div className="empty-state">Правила не найдены.</div>}</div>
    <footer className="table-footer price-footer"><span>{filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} из {filtered.length}</span><div><button type="button" className="secondary-button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Назад</button><span>{currentPage} / {pages}</span><button type="button" className="secondary-button" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Далее</button></div></footer>
  </section>
}
