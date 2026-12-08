export type DeviceType = string
export type OrderStatus = 'Новый' | 'На ремонте' | 'На согласовании' | 'Ждет запчасть' | 'Готов' | 'Без ремонта' | 'Выдан'
export type PartCategory = string
export type Supplier = string

export interface StockMovement {
  id: string
  at: string
  type: 'Поступление' | 'Списание' | 'Установка в заказ' | 'Возврат из заказа' | 'Инвентаризация' | 'Продажа' | 'Возврат продажи'
  quantity: number
  before: number
  after: number
  orderId?: string
  orderNumber?: string
  saleId?: string
  comment?: string
}

export interface Part {
  id: string
  code: string
  name: string
  brand: string
  category: PartCategory
  group?: string
  deviceTypes: DeviceType[]
  models: string[]
  stock: number
  minStock: number
  purchasePrice: number
  repairPrice: number
  retailPrice: number
  supplier: Supplier
  warrantyDays: number
  movements?: StockMovement[]
}

export interface SupplierPart {
  id: string
  supplier: 'Smart48' | 'Liberty'
  name: string
  category: PartCategory
  deviceTypes: DeviceType[]
  models: string[]
  price: number
  stock: number
  updatedAt: string
  sku?: string
  url?: string
  quality?: string
  availability?: string
  priceType?: string
  priceBasis?: 'personal' | 'base'
  retailPrice?: number
}

export interface RepairRule {
  id: string
  issue: string
  workName: string
  aliases?: string[]
  deviceTypes: DeviceType[]
  modelPatterns: string[]
  fixedPrice: number
  minPrice?: number
  maxPrice?: number
  medianPrice?: number
  sampleCount?: number
  recentCount?: number
  confidence?: 'high' | 'medium' | 'low'
  reason?: string
  enabled?: boolean
  partCategory?: PartCategory
  warrantyMonths: number
  salaryPercent: number
}

export interface OrderItem {
  id: string
  code?: string
  kind: 'work' | 'part'
  refId?: string
  name: string
  qty: number
  price: number
  cost: number
  warranty: string
  salaryPercent: number
  source: 'stock' | 'supplier' | 'custom'
  supplier?: Supplier
  automatic?: boolean
}

export interface HistoryEntry {
  id: string
  at: string
  text: string
}

export interface RepairOrder {
  id: string
  number: string
  createdAt: string
  dueDate: string
  readyAt?: string
  issuedAt?: string
  returnedAt?: string
  returnReason?: string
  receivedPrepayment?: number
  refundedAfterIssue?: number
  status: OrderStatus
  orderType?: string
  customer: { name: string; phone: string; inn?: string }
  device: {
    type: DeviceType
    brand: string
    model: string
    serial: string
    color: string
    kit: string
    appearance: string
    password: string
  }
  problem: string
  items: OrderItem[]
  prepayment: number
  manager: string
  master: string
  comment: string
  recommendations: string
  advertisingSource?: string
  location?: string
  totalOverride?: number | null
  costOverride?: number | null
  history: HistoryEntry[]
}

export interface Employee {
  id: string
  name: string
  role: string
  salaryPercent: number
}

export interface PricingSettings {
  displayCheapLimit: number
  displayExpensiveLimit: number
  displayBaseWork: number
  displayMediumWork: number
  displayExpensiveWork: number
  connectorBaseWork: number
  connectorTypeCWork: number
  tabletWorkExtra: number
}

export interface AppSettings {
  supplierDiscounts?: Partial<Record<SupplierPart['supplier'], number>>
  company: string
  address: string
  phone: string
  supplierMarkup: number
  storageDays: number
  pricing: PricingSettings
}

export type PaymentMethod = 'Наличными' | 'Безналом'

export interface CashAccount {
  id: string
  name: string
  cashBalance: number
  bankBalance: number
  archived: boolean
}

export interface CashTransaction {
  id: string
  document: string
  at: string
  accountId: string
  amount: number
  method: PaymentMethod
  category: string
  balanceAfter: number
  orderId?: string
  locked?: boolean
  saleId?: string
  employeeId?: string
  employeeName?: string
  recipient?: string
  relatedAccountId?: string
  transferId?: string
  comment?: string
  payrollKey?: string
}

export interface CashState {
  accounts: CashAccount[]
  transactions: CashTransaction[]
}

export interface SaleLine {
  partId: string
  name: string
  code: string
  quantity: number
  price: number
  cost: number
}

export interface Sale {
  id: string
  number: string
  at: string
  customer: string
  accountId: string
  method: PaymentMethod
  lines: SaleLine[]
  total: number
  returnedAt?: string
}

export type Page = 'dashboard' | 'orders' | 'sales' | 'warehouse' | 'customers' | 'suppliers' | 'payroll' | 'finance' | 'settings'
