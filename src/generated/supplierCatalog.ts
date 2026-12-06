import type { SupplierPart } from '../types'

// Публичные цены, проверенные 07.12.2026. Персональные цены после авторизации сюда не входят.
export const supplierCatalog: SupplierPart[] = [
  {
    id: 'liberty-0L-00058470', supplier: 'Liberty', sku: '0L-00058470',
    name: 'LCD дисплей для Apple iPhone 13 (черный) матрица ZY In-Cell LTPS FHD',
    category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'],
    price: 1710, retailPrice: 2100, stock: 7, availability: 'В наличии 7 шт. · Липецк',
    priceType: 'Оптовая цена', quality: 'ZY In-Cell LTPS FHD', updatedAt: '2026-12-07',
    url: 'https://liberti.ru/lcd_displey_dlya_apple_iphone_13_originalnaya_matritsa_zy_in_cell_ltps_fud_chernyy.html',
  },
  {
    id: 'smart48-31621', supplier: 'Smart48', sku: 'LCDIPH148',
    name: 'Дисплей для iPhone 13 + тачскрин в рамке (черный) (Incell COF LTPS FHD) ZY Премиум',
    category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'],
    price: 2400, stock: 1, availability: 'Есть в наличии',
    priceType: 'Публичная цена', quality: 'ZY Премиум · Incell COF LTPS FHD', updatedAt: '2026-12-07',
    url: 'https://smart-48.ru/index.php?route=product/product&product_id=31621',
  },
  {
    id: 'liberty-0L-00064352', supplier: 'Liberty', sku: '0L-00064352',
    name: 'LCD дисплей для Apple iPhone 13 (черный) матрица ZY OLED',
    category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'],
    price: 2790, retailPrice: 3400, stock: 5, availability: 'В наличии 5 шт. · Липецк',
    priceType: 'Оптовая цена', quality: 'ZY OLED', updatedAt: '2026-12-07',
    url: 'https://liberti.ru/lcd_displey_dlya_apple_iphone_13_originalnaya_matritsa_zy_oled_chernyy.html',
  },
  {
    id: 'liberty-0L-00070134', supplier: 'Liberty', sku: '0L-00070134',
    name: 'LCD дисплей для Apple iPhone 13 (черный) матрица DD SOFT OLED (с площадкой под микросхему)',
    category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'],
    price: 3690, retailPrice: 4300, stock: 3, availability: 'В наличии 3 шт. · Липецк',
    priceType: 'Оптовая цена', quality: 'DD SOFT OLED', updatedAt: '2026-12-07',
    url: 'https://liberti.ru/lcd_displey_dlya_apple_iphone_13_chernyy_matritsa_dd_soft_oled_120hz.html',
  },
  {
    id: 'smart48-21748', supplier: 'Smart48', sku: 'LCDIPH030',
    name: 'Дисплей для iPhone 13 + тачскрин в рамке (черный) 100% ориг, завод',
    category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'],
    price: 5650, stock: 1, availability: 'Есть в наличии',
    priceType: 'Публичная цена', quality: '100% ориг., завод', updatedAt: '2026-12-07',
    url: 'https://smart-48.ru/index.php?route=product/product&product_id=21748',
  },
  {
    id: 'liberty-0L-00068037', supplier: 'Liberty', sku: '0L-00068037',
    name: 'LCD дисплей для Apple iPhone 13 (черный) с тачскрином original (change glass) без ошибки',
    category: 'Дисплеи', deviceTypes: ['Смартфон'], models: ['iPhone 13'],
    price: 7830, retailPrice: 8900, stock: 3, availability: 'В наличии 3 шт. · Липецк',
    priceType: 'Оптовая цена', quality: 'Original · change glass · без ошибки', updatedAt: '2026-12-07',
    url: 'https://liberti.ru/lcd_displey_dlya_apple_iphone_13_s_tachskrinom_chernyy_original_change_glass_bez_oshibki.html',
  },
]
