import { Printer, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import type { AppSettings, RepairOrder } from '../types'
import { orderMoney } from '../lib/orderClosure'
import { orderTotals } from '../lib/domain'
import { amountInWords, code128Bars, printAmount, printDate } from '../lib/printValues'
import './printDocument.css'

export type DocumentType = 'Квитанция о приёме' | 'Акт выполненных работ' | 'Гарантийный талон' | 'Товарный чек' | 'Счёт-фактура' | 'Отказной лист' | 'Зарплатная ведомость'

function PrintLogo() {
  return <div className="print-logo" aria-label="ReMobile"><b>RE</b><strong>MOBILE</strong></div>
}

function Company({ settings, compact = false }: { settings: AppSettings; compact?: boolean }) {
  if (compact) return <div className="print-company-compact"><b>{settings.company}</b><div>{settings.address}</div><div>Тел. {settings.phone}</div></div>
  return <dl className="print-address"><div><dt>Исполнитель:</dt><dd>{settings.company}</dd></div><div><dt>Адрес:</dt><dd>{settings.address}</dd></div><div><dt>Телефон:</dt><dd>{settings.phone}</dd></div></dl>
}

function OrderBarcode({ number }: { number: string }) {
  const barcode = code128Bars(number)
  if (!barcode) return null
  return <svg className="print-barcode" role="img" aria-label={`Штрихкод заказа ${number}`} viewBox={`0 0 ${barcode.width} 38`} preserveAspectRatio="none" shapeRendering="crispEdges">
    {barcode.bars.map(({ x, width }) => <rect key={x} x={x} width={width} height="38" fill="#000" />)}
  </svg>
}

function Signatures({ order, consent, cut }: { order: RepairOrder; consent?: boolean; cut?: boolean }) {
  return <div className={`print-signatures${cut ? ' print-cut' : ''}`}>
    <div>Исполнитель: <span className="print-sign-line" />{!cut && order.master && ` / ${order.master} /`}</div>
    <div><span className="print-sign-line" /> / {order.customer.name} /{consent && <div className="print-consent">С условиями гарантии ознакомлен и согласен</div>}</div>
  </div>
}

function ItemsTable({ order, total }: { order: RepairOrder; total: number }) {
  const itemTotal = order.items.length ? order.items.reduce((sum, item) => sum + item.qty * item.price, 0) : total
  return <table className="print-table">
    <thead><tr><th>№</th><th>Код</th><th>Наименование товаров и услуг</th><th>Гар-тия</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr></thead>
    <tbody>
      {order.items.map((line, index) => <tr key={line.id}><td>{index + 1}</td><td>{line.code || '—'}</td><td>{line.name}</td><td>{line.warranty || '—'}</td><td>{line.qty} шт.</td><td>{printAmount(line.price)}</td><td>{printAmount(line.price * line.qty)}</td></tr>)}
      {!order.items.length && <tr><td colSpan={7}>{total ? 'Состав работ отсутствует в карточке заказа' : 'Позиции отсутствуют'}</td></tr>}
    </tbody>
    <tbody className="print-totals">
      <tr><td colSpan={4} /><td colSpan={2}>Сумма чека:</td><td>{printAmount(itemTotal)}</td></tr>
      <tr><td colSpan={4} /><td colSpan={2}>Скидка:</td><td>{printAmount(Math.max(0, itemTotal - total))}</td></tr>
      <tr><td colSpan={4} /><td colSpan={2}>Итого:</td><td>{printAmount(total)}</td></tr>
    </tbody>
  </table>
}

function IntakeTerms({ days }: { days: number }) {
  return <ol className="print-terms">
    <li>Технический центр не несёт ответственности за возможную потерю данных в памяти устройства, связанную с заменой плат, установкой программного обеспечения, заменой носителя информации.</li>
    <li>Заказчик принимает на себя риск возможной полной или частичной утраты работоспособности устройства в процессе ремонта (тепловой обработки), в случае грубых нарушений пользователем условий эксплуатации, наличия следов попадания токопроводящей жидкости (коррозии), либо механических повреждений.</li>
    <li>На восстановленные после попадания жидкости устройства гарантия не распространяется и не продлевается.</li>
    <li>Срок бесплатного хранения устройства составляет {days} дней с момента приёма его в ремонт. Далее устройство принимается на ответственное хранение.</li>
    <li>В случае отказа заказчика от ремонта устройства стоимость диагностики неисправности платная.</li>
    <li>В случае утери квитанции устройство выдаётся по предъявлению паспорта на имя заказчика.</li>
  </ol>
}

function WarrantyTerms() {
  return <ol className="print-terms">
    <li>Гарантийный ремонт распространяется только на неисправности, возникшие в результате произведённого ремонта.</li>
    <li>Гарантия устанавливается на каждый товар или услугу отдельно.</li>
    <li>Гарантийный ремонт не распространяется на аксессуары, поставляемые с оборудованием.</li>
    <li>Сервисный центр может отказать в гарантийном ремонте в следующих случаях
      <ul><li>Использование неодобренных аксессуаров</li><li>Нарушение условий эксплуатации и хранения</li><li>Несанкционированное вмешательство</li><li>Механические, химические или тепловые воздействия</li><li>Стихийные бедствия, контакт с жидкостью</li></ul>
    </li>
    <li>Данные услуги по желанию клиента могут быть выполнены за отдельную плату.</li>
    <li>Устройство проверено во всех режимах.</li>
  </ol>
}

function PrintSheet({ type, order, settings }: { type: DocumentType; order: RepairOrder; settings: AppSettings }) {
  const totals = orderTotals(order)
  const intake = type === 'Квитанция о приёме'
  const act = type === 'Акт выполненных работ'
  const warranty = type === 'Гарантийный талон'
  const date = printDate(order.createdAt)
  const numberAndDate = `№ ${order.number}${date ? ` от ${date}` : ''}`
  const deviceName = [order.device.brand, order.device.model, order.device.serial && `(${order.device.serial})`].filter(Boolean).join(' ')
  const heading = <h1>{intake ? 'Квитанция' : act ? 'Акт выполненных работ (оказанных услуг)' : type}{act ? <br /> : ' '}{numberAndDate}</h1>
  return <article className={`print-sheet print-sheet-${intake ? 'intake' : act ? 'act' : warranty ? 'warranty' : 'generic'}`}>
    {warranty && heading}
    <header className="print-company">
      {act && <PrintLogo />}
      <Company settings={settings} compact={act} />
      {!act && <PrintLogo />}
    </header>
    {!warranty && heading}
    <div className="print-client">
      <dl><div><dt>Заказчик:</dt><dd>{order.customer.name}</dd></div>
        {(!warranty || order.customer.phone) && <div><dt>Телефон:</dt><dd>{order.customer.phone}</dd></div>}
        {!intake && <div><dt>Марка/модель:</dt><dd>{deviceName}</dd></div>}
      </dl>
      {intake && <OrderBarcode number={order.number} />}
    </div>
    {intake ? <>
      <div className="print-device">
        <div><b>Марка/модель:</b> {deviceName}</div>
        <div><b>Комплектация:</b> {order.device.kit}</div>
        <div><b>Внешний вид:</b> {order.device.appearance}</div>
        <div><b>Причина ремонта со слов заказчика:</b> {order.problem}</div>
        <div><b>Предоплата:</b> {printAmount(order.receivedPrepayment ?? order.prepayment)}</div>
        <div><b>Ориентировочная стоимость ремонта:</b> {printAmount(totals.total)}</div>
        <div><b>Ориентировочная дата готовности:</b> {printDate(order.dueDate)}</div>
        <div><b>Примечание:</b> {order.comment}</div>
      </div>
      <IntakeTerms days={settings.storageDays} />
    </> : <ItemsTable order={order} total={totals.total} />}
    {act && <div className="print-statement">
      <p>Всего наименований {order.items.length}, на сумму {printAmount(totals.total)} руб.</p>
      <b>{amountInWords(totals.total)}</b>
      <p className="print-acceptance">Вышеперечисленные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.</p>
    </div>}
    {warranty && <WarrantyTerms />}
    {type === 'Отказной лист' && <div className="print-statement"><p><b>Причина возврата без ремонта:</b> {order.returnReason || order.recommendations || 'Не указана'}</p>{order.returnedAt && <p><b>Дата возврата:</b> {printDate(order.returnedAt)}</p>}</div>}
    {type === 'Товарный чек' && <p className="print-statement">Оплачено: {orderMoney(order.prepayment)}. Остаток к оплате: {orderMoney(Math.max(0, totals.balance))}.</p>}
    {type === 'Счёт-фактура' && <p className="print-statement">Итого к оплате: {orderMoney(totals.total)}. Документ сформирован по заказу {order.number}.</p>}
    <Signatures order={order} consent={intake || warranty} cut={intake} />
  </article>
}

export function PrintDocument({ types, order, settings, onClose }: { types: DocumentType[]; order: RepairOrder; settings: AppSettings; onClose: () => void }) {
  const title = types.length === 1 ? types[0] : `Документы заказа ${order.number}`
  return createPortal(<div className="print-overlay" role="dialog" aria-modal="true" aria-label={title} onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); onClose() }
  }}>
    <div className="print-toolbar" data-print-hide><strong>{title}</strong>
      <button type="button" className="primary-button" autoFocus onClick={() => window.print()}><Printer size={17} />Печать / сохранить PDF</button>
      <button type="button" className="icon-button" onClick={onClose} aria-label="Закрыть"><X size={20} /></button>
    </div>
    <div className="print-packet">{types.map(type => <PrintSheet key={type} type={type} order={order} settings={settings} />)}</div>
  </div>, document.body)
}
