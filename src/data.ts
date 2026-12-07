import type { AppSettings, DeviceType, Employee, Part, RepairOrder, SupplierPart } from './types'
import { supplierCatalog } from './generated/supplierCatalog'
import { importedDeviceModels } from './generated/deviceModels'

export interface DeviceModel { brand: string; model: string; type: DeviceType }

export const employees: Employee[] = [
  { id: 'e1', name: 'Данил Баннов', role: 'Владелец · мастер', salaryPercent: 20 },
  { id: 'e2', name: 'Кожакин Артемий', role: 'Мастер', salaryPercent: 20 },
]

export const initialSettings: AppSettings = {
  company: 'Сервисный центр «Remobile»',
  address: 'Липецкая область, г. Липецк, проспект Победы, д. 106А',
  phone: '+7 909 224-40-40',
  supplierMarkup: 15,
  storageDays: 30,
  pricing: {
    displayCheapLimit: 3000,
    displayExpensiveLimit: 10000,
    displayBaseWork: 2500,
    displayMediumWork: 3500,
    displayExpensiveWork: 5000,
    connectorBaseWork: 1500,
    connectorTypeCWork: 1000,
    tabletWorkExtra: 500,
  },
}

export const initialCashState: import('./types').CashState = {
  accounts: [{ id: 'main', name: 'Наличные', cashBalance: 10235, bankBalance: -697.2, archived: false }],
  transactions: [],
}

const coreDeviceModels: DeviceModel[] = [
  { brand: 'Apple', model: 'iPhone 13', type: 'Смартфон' },
  { brand: 'Apple', model: 'iPhone 13 Pro', type: 'Смартфон' },
  { brand: 'Apple', model: 'iPhone 14 Pro Max', type: 'Смартфон' },
  { brand: 'Xiaomi', model: 'Redmi Note 13', type: 'Смартфон' },
  { brand: 'Xiaomi', model: 'Redmi Note 13 Pro Plus', type: 'Смартфон' },
  { brand: 'Xiaomi', model: 'Redmi Note 14 Pro 5G', type: 'Смартфон' },
  { brand: 'Xiaomi', model: 'Poco X7', type: 'Смартфон' },
  { brand: 'Samsung', model: 'Galaxy A54', type: 'Смартфон' },
  { brand: 'Sony', model: 'DualSense PS5', type: 'Геймпад' },
  { brand: 'Microsoft', model: 'Xbox Series X|S Controller', type: 'Геймпад' },
  { brand: 'Sony', model: 'PlayStation 5', type: 'Игровая приставка' },
  { brand: 'JBL', model: 'Charge 5', type: 'Колонка' },
]

export const deviceModels: DeviceModel[] = [...new Map([...importedDeviceModels, ...coreDeviceModels].map(item => [`${item.brand}\0${item.model}`.toLocaleLowerCase('ru-RU'), item])).values()]

export const initialParts: Part[] = [
  { id: 'p1', code: '1201', name: 'Дисплей для iPhone 13 + тачскрин (Incell)', brand: 'Apple', category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'], stock: 2, minStock: 1, purchasePrice: 5900, repairPrice: 6500, retailPrice: 6900, supplier: 'Склад', warrantyDays: 90 },
  { id: 'p2', code: '1202', name: 'Дисплей для Xiaomi Redmi Note 13 Pro Plus / Note 14 Pro 5G / Poco X7 + тачскрин (черный)', brand: 'Xiaomi', category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['Redmi Note 13 Pro Plus', 'Redmi Note 14 Pro 5G', 'Poco X7'], stock: 1, minStock: 1, purchasePrice: 2600, repairPrice: 2600, retailPrice: 2990, supplier: 'Склад', warrantyDays: 30 },
  { id: 'p3', code: '1203', name: 'Аккумулятор для iPhone 13', brand: 'Apple', category: 'Аккумуляторы', deviceTypes: ['Смартфон'], models: ['iPhone 13'], stock: 3, minStock: 1, purchasePrice: 1450, repairPrice: 1700, retailPrice: 1900, supplier: 'Склад', warrantyDays: 90 },
  { id: 'p4', code: '543', name: 'Оригинальный потенциометр PS5 2.3 кОм', brand: 'Sony', category: '3D-аналоги', deviceTypes: ['Геймпад'], models: ['DualSense PS5'], stock: 39, minStock: 10, purchasePrice: 120, repairPrice: 300, retailPrice: 350, supplier: 'Склад', warrantyDays: 30 },
  { id: 'p5', code: '545', name: 'Оригинальный потенциометр Xbox Series 10 кОм', brand: 'Microsoft', category: '3D-аналоги', deviceTypes: ['Геймпад'], models: ['Xbox Series X|S Controller'], stock: 35, minStock: 10, purchasePrice: 130, repairPrice: 300, retailPrice: 350, supplier: 'Склад', warrantyDays: 30 },
  { id: 'p6', code: '546', name: 'Оригинальные грибки PS4 / PS5, комплект 2 шт.', brand: 'Sony', category: 'Ремкомплекты и грибки', deviceTypes: ['Геймпад'], models: ['DualSense PS5', 'DualShock PS4'], stock: 18, minStock: 5, purchasePrice: 150, repairPrice: 300, retailPrice: 400, supplier: 'Склад', warrantyDays: 14 },
  { id: 'p7', code: '1310', name: 'Разъём зарядки USB-C для JBL Charge 5', brand: 'JBL', category: 'Запчасти для колонок', deviceTypes: ['Колонка'], models: ['Charge 5'], stock: 4, minStock: 2, purchasePrice: 240, repairPrice: 400, retailPrice: 500, supplier: 'Склад', warrantyDays: 30 },
  { id: 'p8', code: '1311', name: 'Шлейф нижний для Redmi Note 13', brand: 'Xiaomi', category: 'Шлейфы', deviceTypes: ['Смартфон'], models: ['Redmi Note 13'], stock: 2, minStock: 1, purchasePrice: 350, repairPrice: 500, retailPrice: 650, supplier: 'Склад', warrantyDays: 30 },
]

export const supplierParts: SupplierPart[] = supplierCatalog

const item = (id: string, kind: 'work' | 'part', name: string, price: number, cost: number, salaryPercent = 20): import('./types').OrderItem => ({ id, kind, name, qty: 1, price, cost, salaryPercent, warranty: kind === 'work' ? '1 мес.' : '30 дн.', source: kind === 'part' ? 'stock' : 'custom', refId: kind === 'part' ? 'p2' : undefined, automatic: true })

export const initialOrders: RepairOrder[] = [
  {
    id: 'o1', number: 'A003008', createdAt: '2026-12-06T09:20:00', dueDate: '2026-12-07T18:00:00', status: 'На ремонте',
    customer: { name: 'Александр М.', phone: '+7 900 000-10-01' },
    device: { type: 'Смартфон', brand: 'Xiaomi', model: 'Redmi Note 13 Pro Plus', serial: 'DEMO-001', color: 'Чёрный', kit: 'Без комплекта', appearance: 'Потёртости', password: '' },
    problem: 'Замена дисплейного модуля', items: [item('i1', 'work', 'Замена дисплейного модуля', 3400, 0), item('i2', 'part', 'Дисплей Redmi Note 13 Pro Plus / Note 14 Pro 5G / Poco X7', 2600, 2600)],
    prepayment: 0, manager: 'Данил Баннов', master: 'Данил Баннов', comment: '', recommendations: '',
    history: [{ id: 'h1', at: '2026-12-06T09:20:00', text: 'Заказ создан, стоимость рассчитана по прайсу' }, { id: 'h2', at: '2026-12-06T10:05:00', text: 'Статус изменён на «На ремонте»' }],
  },
  {
    id: 'o2', number: 'A003007', createdAt: '2026-12-05T12:10:00', dueDate: '2026-12-06T18:00:00', status: 'Готов',
    customer: { name: 'Олег М.', phone: '+7 900 000-10-02' },
    device: { type: 'Геймпад', brand: 'Microsoft', model: 'Xbox Series X|S Controller', serial: 'DEMO-002', color: 'Белый', kit: 'Без комплекта', appearance: 'Без повреждений', password: '' },
    problem: 'Дрейф стика', items: [{ ...item('i3', 'work', 'Замена потенциометров стика', 2000, 0, 25) }],
    prepayment: 0, manager: 'Данил Баннов', master: 'Артемий Кожакин', comment: '', recommendations: 'Проверить оба стика',
    history: [{ id: 'h3', at: '2026-12-05T12:10:00', text: 'Заказ создан' }, { id: 'h4', at: '2026-12-06T08:40:00', text: 'Ремонт завершён' }],
  },
  {
    id: 'o3', number: 'A003006', createdAt: '2026-12-04T10:30:00', dueDate: '2026-12-05T18:00:00', status: 'Выдан',
    customer: { name: 'Елена К.', phone: '+7 900 000-10-03' },
    device: { type: 'Смартфон', brand: 'Apple', model: 'iPhone 14 Pro Max', serial: 'DEMO-003', color: 'Фиолетовый', kit: 'Кабель', appearance: 'Царапины', password: '' },
    problem: 'Не работает микрофон', items: [{ ...item('i4', 'work', 'Замена нижнего шлейфа', 6000, 1500) }],
    prepayment: 0, manager: 'Данил Баннов', master: 'Данил Баннов', comment: '', recommendations: '',
    history: [{ id: 'h5', at: '2026-12-04T10:30:00', text: 'Заказ создан' }, { id: 'h5b', at: '2026-12-05T16:20:00', text: 'Устройство выдано, оплачено наличными' }],
  },
]
