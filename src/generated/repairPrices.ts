// Сформировано scripts/analyze_pricing.py по 3295 позициям работ в выданных и готовых заказах.
// Последняя дата наблюдения: 2026-12-04; актуальный период: 180 дней. Цена относится только к работе.
import type { RepairRule } from '../types'

export const inferredRepairRules: RepairRule[] = [
  {
    "id": "price-f41623776ffa",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 3450.0,
    "minPrice": 1700.0,
    "maxPrice": 3500.0,
    "medianPrice": 2150.0,
    "sampleCount": 30,
    "recentCount": 3,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 2 150 ₽, за последние 180 дней — 3 450 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-93383242cfc0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XR"
    ],
    "fixedPrice": 3850.0,
    "minPrice": 1250.0,
    "maxPrice": 3850.0,
    "medianPrice": 2050.0,
    "sampleCount": 19,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 050 ₽, за последние 180 дней — 3 850 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-bc2b136af1eb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2000.0,
    "maxPrice": 2900.0,
    "medianPrice": 2150.0,
    "sampleCount": 15,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 125 ₽, за последние 180 дней — 2 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-52490918a459",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 100.0,
    "maxPrice": 2600.0,
    "medianPrice": 2100.0,
    "sampleCount": 12,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4f9ba0e34cbd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A50"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1000.0,
    "maxPrice": 2500.0,
    "medianPrice": 2075.0,
    "sampleCount": 10,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 200 ₽, за последние 180 дней — 1 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e7231100839c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 2050.0,
    "maxPrice": 8200.0,
    "medianPrice": 2825.0,
    "sampleCount": 8,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 650 ₽, за последние 180 дней — 4 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-841e9b0db2de",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 2200.0,
    "maxPrice": 6340.0,
    "medianPrice": 3000.0,
    "sampleCount": 7,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4b7789647594",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone X"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2100.0,
    "maxPrice": 3800.0,
    "medianPrice": 2400.0,
    "sampleCount": 7,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7d95292030c2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro"
    ],
    "fixedPrice": 3475.0,
    "minPrice": 2000.0,
    "maxPrice": 5550.0,
    "medianPrice": 3200.0,
    "sampleCount": 6,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-cdf010851ef6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A52"
    ],
    "fixedPrice": 4200.0,
    "minPrice": 1450.0,
    "maxPrice": 4200.0,
    "medianPrice": 2125.0,
    "sampleCount": 6,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 050 ₽, за последние 180 дней — 4 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-690930427d25",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro Max"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 500.0,
    "maxPrice": 3150.0,
    "medianPrice": 2100.0,
    "sampleCount": 5,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Влияет состав заказа: отдельно — 1 300 ₽, вместе с другими работами — 2 600 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4742b09dce64",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 15 Pro Max"
    ],
    "fixedPrice": 4250.0,
    "minPrice": 3700.0,
    "maxPrice": 5000.0,
    "medianPrice": 4250.0,
    "sampleCount": 5,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 250 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9a723c490c82",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 Ultra"
    ],
    "fixedPrice": 5225.0,
    "minPrice": 3100.0,
    "maxPrice": 7000.0,
    "medianPrice": 4400.0,
    "sampleCount": 5,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 4 400 ₽, за последние 180 дней — 5 225 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2c262cb4d44a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10S"
    ],
    "fixedPrice": 4900.0,
    "minPrice": 2000.0,
    "maxPrice": 6500.0,
    "medianPrice": 3000.0,
    "sampleCount": 5,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 050 ₽, за последние 180 дней — 4 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e85bfa37c6f6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1700.0,
    "maxPrice": 4000.0,
    "medianPrice": 1900.0,
    "sampleCount": 4,
    "recentCount": 4,
    "confidence": "medium",
    "reason": "Влияет состав заказа: отдельно — 2 850 ₽, вместе с другими работами — 1 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-00e5c6f2f3dd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 8 Plus"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1700.0,
    "maxPrice": 2300.0,
    "medianPrice": 1825.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-62d40428a5b3",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 50 lite"
    ],
    "fixedPrice": 2510.0,
    "minPrice": 1800.0,
    "maxPrice": 2510.0,
    "medianPrice": 2450.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1085427cbd88",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 8x"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 3500.0,
    "medianPrice": 2500.0,
    "sampleCount": 4,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1fddb6725743",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "honor 9x"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 1900.0,
    "maxPrice": 2150.0,
    "medianPrice": 2050.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d6f361ca921f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S22 Ultra"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2000.0,
    "maxPrice": 6600.0,
    "medianPrice": 2200.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-254b3e5c19af",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno spark 20c"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2050.0,
    "maxPrice": 2900.0,
    "medianPrice": 2200.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e6551c46821b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10C"
    ],
    "fixedPrice": 2240.0,
    "minPrice": 2000.0,
    "maxPrice": 2700.0,
    "medianPrice": 2240.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Влияет состав заказа: отдельно — 2 525 ₽, вместе с другими работами — 2 065 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4eabcf187d15",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 13C"
    ],
    "fixedPrice": 2725.0,
    "minPrice": 2150.0,
    "maxPrice": 2800.0,
    "medianPrice": 2475.0,
    "sampleCount": 4,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 225 ₽, за последние 180 дней — 2 725 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7a932859e4e6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11 pro"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 1950.0,
    "maxPrice": 2650.0,
    "medianPrice": 2050.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a755bccba101",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11 Pro Max"
    ],
    "fixedPrice": 2930.0,
    "minPrice": 2300.0,
    "maxPrice": 2930.0,
    "medianPrice": 2500.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 400 ₽, за последние 180 дней — 2 930 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-df5a854b25c4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 mini"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2400.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9335d702e653",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 6200.0,
    "minPrice": 2050.0,
    "maxPrice": 6200.0,
    "medianPrice": 3500.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 775 ₽, за последние 180 дней — 6 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-38a736ac89e5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 2560.0,
    "minPrice": 2100.0,
    "maxPrice": 5650.0,
    "medianPrice": 2560.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-26158816beed",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 10 Lite"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2100.0,
    "maxPrice": 2600.0,
    "medianPrice": 2450.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e4ca0d9e5bc6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infinix hot 30i"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2000.0,
    "maxPrice": 2350.0,
    "medianPrice": 2100.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c463083cc400",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A05"
    ],
    "fixedPrice": 3950.0,
    "minPrice": 1150.0,
    "maxPrice": 5250.0,
    "medianPrice": 2650.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 150 ₽, за последние 180 дней — 3 950 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8a232f71008d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A055"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2800.0,
    "medianPrice": 2000.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e7c140de6bce",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A12"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 1900.0,
    "maxPrice": 2750.0,
    "medianPrice": 2050.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 975 ₽, за последние 180 дней — 2 750 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-048275597033",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A127"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 1200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2100.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9bdf65389844",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A135"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2000.0,
    "maxPrice": 2250.0,
    "medianPrice": 2200.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1c0c17c7d9b6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A155"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 1850.0,
    "maxPrice": 2100.0,
    "medianPrice": 2000.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d2501b24f6a5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A21s"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 1850.0,
    "maxPrice": 2300.0,
    "medianPrice": 2100.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d9f8f3ca9621",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A25"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1800.0,
    "maxPrice": 2500.0,
    "medianPrice": 1900.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-19fea803bbbe",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A55"
    ],
    "fixedPrice": 3200.0,
    "minPrice": 3000.0,
    "maxPrice": 3300.0,
    "medianPrice": 3200.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-333e3f1d378e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung m31"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2300.0,
    "maxPrice": 3650.0,
    "medianPrice": 2450.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0b2f9a480adf",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24 Ultra"
    ],
    "fixedPrice": 2650.0,
    "minPrice": 2000.0,
    "maxPrice": 6000.0,
    "medianPrice": 3300.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 6 000 ₽, за последние 180 дней — 2 650 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d043d5ff9d20",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Pova 5"
    ],
    "fixedPrice": 2690.0,
    "minPrice": 2600.0,
    "maxPrice": 2780.0,
    "medianPrice": 2750.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-57fcec1c4d10",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 20 Pro"
    ],
    "fixedPrice": 2680.0,
    "minPrice": 2100.0,
    "maxPrice": 2680.0,
    "medianPrice": 2300.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 200 ₽, за последние 180 дней — 2 680 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-feac0d6994af",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 30c"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2300.0,
    "maxPrice": 2800.0,
    "medianPrice": 2450.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 375 ₽, за последние 180 дней — 2 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-dece0352684e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 8C"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2100.0,
    "maxPrice": 2500.0,
    "medianPrice": 2200.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f23e37aa34c7",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco C65"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2800.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-50b799492d86",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M5"
    ],
    "fixedPrice": 3300.0,
    "minPrice": 2300.0,
    "maxPrice": 3600.0,
    "medianPrice": 3000.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 300 ₽, за последние 180 дней — 3 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-06ae021e009c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi redmi 12"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2350.0,
    "medianPrice": 2050.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-ee4e4a92521f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 pro max"
    ],
    "fixedPrice": 2650.0,
    "minPrice": 2400.0,
    "maxPrice": 2900.0,
    "medianPrice": 2650.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 650 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-428ce2d8f396",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3500.0,
    "medianPrice": 3250.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 3 500 ₽, за последние 180 дней — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-809abebfbd8a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 6s"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1550.0,
    "maxPrice": 2050.0,
    "medianPrice": 1800.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f4982f08ceec",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 8"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1800.0,
    "maxPrice": 1900.0,
    "medianPrice": 1850.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6ea1d68c7b4b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Asus Zenfone Max Pro M1"
    ],
    "fixedPrice": 2325.0,
    "minPrice": 2050.0,
    "maxPrice": 2600.0,
    "medianPrice": 2325.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-44ac3ff1eea5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "BlackView BL8800 Pro"
    ],
    "fixedPrice": 1875.0,
    "minPrice": 1500.0,
    "maxPrice": 2250.0,
    "medianPrice": 1875.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3a33732e1639",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 20"
    ],
    "fixedPrice": 2175.0,
    "minPrice": 2000.0,
    "maxPrice": 2350.0,
    "medianPrice": 2175.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f0d7a4f1b51f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 200"
    ],
    "fixedPrice": 2775.0,
    "minPrice": 2750.0,
    "maxPrice": 2800.0,
    "medianPrice": 2775.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 775 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e0278877f8bb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 50"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 3300.0,
    "medianPrice": 3100.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 3 300 ₽, за последние 180 дней — 2 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-de78626368c3",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X7b"
    ],
    "fixedPrice": 2125.0,
    "minPrice": 2000.0,
    "maxPrice": 2250.0,
    "medianPrice": 2125.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-736eea4a4af6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor x8"
    ],
    "fixedPrice": 2830.0,
    "minPrice": 2350.0,
    "maxPrice": 2830.0,
    "medianPrice": 2590.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 350 ₽, за последние 180 дней — 2 830 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9605de05901a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Huawei MatePad 11.5"
    ],
    "fixedPrice": 3950.0,
    "minPrice": 3900.0,
    "maxPrice": 4000.0,
    "medianPrice": 3950.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 950 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d4b5e64cf2b0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P30 Lite"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1700.0,
    "maxPrice": 2000.0,
    "medianPrice": 1850.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1ec24355680f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y6p"
    ],
    "fixedPrice": 1620.0,
    "minPrice": 1240.0,
    "maxPrice": 2000.0,
    "medianPrice": 1620.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 620 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e7fe89e7dd50",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 40 Pro"
    ],
    "fixedPrice": 2625.0,
    "minPrice": 2600.0,
    "maxPrice": 2650.0,
    "medianPrice": 2625.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e9789152fb7c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 50"
    ],
    "fixedPrice": 2125.0,
    "minPrice": 1800.0,
    "maxPrice": 2450.0,
    "medianPrice": 2125.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f49776124486",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note 30"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2150.0,
    "maxPrice": 2600.0,
    "medianPrice": 2375.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 150 ₽, за последние 180 дней — 2 600 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e2d7007f3f78",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note 30i"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 2150.0,
    "maxPrice": 4000.0,
    "medianPrice": 3075.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 150 ₽, за последние 180 дней — 4 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-993dde0be210",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Планшет",
      "Смартфон"
    ],
    "modelPatterns": [
      "Lenovo tab p11 Plus"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2000.0,
    "maxPrice": 2100.0,
    "medianPrice": 2050.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-72e0e7f45381",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      "One Plus Nord CE 3 Lite 5G"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 1900.0,
    "maxPrice": 3800.0,
    "medianPrice": 2850.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0f3e4e730574",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco M5"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2000.0,
    "maxPrice": 2300.0,
    "medianPrice": 2150.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f015398d9483",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 9 pro 5g"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2580.0,
    "maxPrice": 2700.0,
    "medianPrice": 2640.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 640 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-ed1e6025043f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C53"
    ],
    "fixedPrice": 2390.0,
    "minPrice": 2050.0,
    "maxPrice": 2730.0,
    "medianPrice": 2390.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f1d9735a9b94",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C55"
    ],
    "fixedPrice": 1875.0,
    "minPrice": 1250.0,
    "maxPrice": 2500.0,
    "medianPrice": 1875.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2a58bfe2fabd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C63"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2150.0,
    "maxPrice": 2250.0,
    "medianPrice": 2200.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b33ba09444d0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 10C"
    ],
    "fixedPrice": 2160.0,
    "minPrice": 2020.0,
    "maxPrice": 2300.0,
    "medianPrice": 2160.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-13dcbdca6f52",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 12"
    ],
    "fixedPrice": 1925.0,
    "minPrice": 1700.0,
    "maxPrice": 2150.0,
    "medianPrice": 1925.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a6eccbd376f6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 12 4G"
    ],
    "fixedPrice": 4800.0,
    "minPrice": 2100.0,
    "maxPrice": 4800.0,
    "medianPrice": 3450.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 100 ₽, за последние 180 дней — 4 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a88c4ad6e253",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi note 8 pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 1900.0,
    "maxPrice": 2100.0,
    "medianPrice": 2000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b295af89cc5c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a145"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2000.0,
    "maxPrice": 2300.0,
    "medianPrice": 2150.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a77648a6146c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A16"
    ],
    "fixedPrice": 3300.0,
    "minPrice": 2750.0,
    "maxPrice": 3850.0,
    "medianPrice": 3300.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 300 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-816b6023746a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A35"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 1000.0,
    "maxPrice": 3000.0,
    "medianPrice": 2000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a7d3cf0db9c2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a505"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 1600.0,
    "maxPrice": 2500.0,
    "medianPrice": 2050.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8319e72a2c73",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А50"
    ],
    "fixedPrice": 2325.0,
    "minPrice": 2000.0,
    "maxPrice": 2650.0,
    "medianPrice": 2325.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-53dd9b0378f2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S20 FE"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2050.0,
    "maxPrice": 3150.0,
    "medianPrice": 2600.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-60347059d8a1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Phantom V Fold"
    ],
    "fixedPrice": 13500.0,
    "minPrice": 11000.0,
    "maxPrice": 16000.0,
    "medianPrice": 13500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 13 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5fff297654b8",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno pop"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b2f084b16350",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Pova 7 5G"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7c12febdcb1b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno spark 10 pro"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2150.0,
    "maxPrice": 2650.0,
    "medianPrice": 2400.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1383bef0df87",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 20"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 1500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8f1b8831def5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13 lite"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2100.0,
    "maxPrice": 2800.0,
    "medianPrice": 2450.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7dc7949e530e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 9T"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2000.0,
    "maxPrice": 2200.0,
    "medianPrice": 2100.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4e401cfaad8e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2200.0,
    "maxPrice": 2700.0,
    "medianPrice": 2450.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-be09d71f59fe",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 12C"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2800.0,
    "maxPrice": 2900.0,
    "medianPrice": 2850.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9b5a132429aa",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 9A"
    ],
    "fixedPrice": 2275.0,
    "minPrice": 2000.0,
    "maxPrice": 2550.0,
    "medianPrice": 2275.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-595c9a2a6f33",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 9C"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2000.0,
    "maxPrice": 2300.0,
    "medianPrice": 2150.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-fcd8cef43ceb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 11"
    ],
    "fixedPrice": 3800.0,
    "minPrice": 3500.0,
    "maxPrice": 4100.0,
    "medianPrice": 3800.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2be098dae1d5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 12 pro"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c133503c70eb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6d21700a0db0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Plus"
    ],
    "fixedPrice": 3700.0,
    "minPrice": 3700.0,
    "maxPrice": 3700.0,
    "medianPrice": 3700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-17ea04efb917",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-57e7ab88bca6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro"
    ],
    "fixedPrice": 6700.0,
    "minPrice": 6700.0,
    "maxPrice": 6700.0,
    "medianPrice": 6700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 6 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-791125ebb830",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro Мax"
    ],
    "fixedPrice": 4100.0,
    "minPrice": 4100.0,
    "maxPrice": 4100.0,
    "medianPrice": 4100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 100 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-519b49df44a5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 7"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e03053e585e8",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 7 Plus"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-daa532fb0431",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone iPjone 12"
    ],
    "fixedPrice": 7000.0,
    "minPrice": 7000.0,
    "maxPrice": 7000.0,
    "medianPrice": 7000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 7 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-50924e21bce5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone SE 2020"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e3d2532b520b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XS"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9fdfddfcbe00",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Blackview 8800"
    ],
    "fixedPrice": 3340.0,
    "minPrice": 3340.0,
    "maxPrice": 3340.0,
    "medianPrice": 3340.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 340 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-46773e97b366",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Blackview BV9100"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-11aa42714abd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Cubot King Kong 7"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-31ca00610912",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 10i"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1e8cf1aac487",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "honor 10x lite"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2450.0,
    "maxPrice": 2450.0,
    "medianPrice": 2450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-710bb73e8316",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 20 lite"
    ],
    "fixedPrice": 1120.0,
    "minPrice": 1120.0,
    "maxPrice": 1120.0,
    "medianPrice": 1120.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 120 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-898f0f805c2c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 20 Pro"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e07a25d321d8",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 30"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 4500.0,
    "maxPrice": 4500.0,
    "medianPrice": 4500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-72e46d9b005a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 90"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-41e93459beec",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 90 Lite 5G"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-970ea7b57eae",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 9A"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-950c65eb1a82",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 9X Premium."
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5a4fab55e161",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor Magic 7pro"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b5cfa145d621",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Honor Pad X9 11.5"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-05a2644f73f1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor x6b"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0146853833d8",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "honor x6c"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2750.0,
    "maxPrice": 2750.0,
    "medianPrice": 2750.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-94475beec229",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X7"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e3efb6992907",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X7A"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2400.0,
    "maxPrice": 2400.0,
    "medianPrice": 2400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-374c6b6bc60a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X7d"
    ],
    "fixedPrice": 2650.0,
    "minPrice": 2650.0,
    "maxPrice": 2650.0,
    "medianPrice": 2650.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 650 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-437c51c39d5b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8A"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3698ce6a6713",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8d"
    ],
    "fixedPrice": 4400.0,
    "minPrice": 4400.0,
    "maxPrice": 4400.0,
    "medianPrice": 4400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d4c972789cf9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor x9b"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-048ff5f8edd0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor x9d"
    ],
    "fixedPrice": 6000.0,
    "minPrice": 6000.0,
    "maxPrice": 6000.0,
    "medianPrice": 6000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 6 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0e9481694a28",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d562416c21a5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor 10 lite"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-501e085f0948",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei honor 20 lite"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f00069d79ed0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor X7c"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5578d6b0feca",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor X9"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-90efc66400e5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Huawei MatePad 4"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-60b9b237b208",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei MatePad C5e"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9252ec3e7993",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei MatePad SE 11"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5b4e34ab9cb9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova 10"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 250 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-fac4bcf8364c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova 11i"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c705d8aa1d0c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova 13"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b6b0842680b1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova 2"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c95a42a9352c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova Y61"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e307b220f487",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova Y70"
    ],
    "fixedPrice": 3050.0,
    "minPrice": 3050.0,
    "maxPrice": 3050.0,
    "medianPrice": 3050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 050 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a8360e554bfe",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova y72"
    ],
    "fixedPrice": 1310.0,
    "minPrice": 1310.0,
    "maxPrice": 1310.0,
    "medianPrice": 1310.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 310 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3c16a533e741",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova Y73"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7a900934d13c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P Smart 2021"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2450.0,
    "maxPrice": 2450.0,
    "medianPrice": 2450.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-25dbc17e25fe",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y61"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-012d0a30d31d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y6a"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-cbe1e5afca8e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y72"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2084b868427a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infinix 11s"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-00407f91f9c9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix GT 20 Pro"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7277fd2e2114",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix gt 30 pro"
    ],
    "fixedPrice": 4700.0,
    "minPrice": 4700.0,
    "maxPrice": 4700.0,
    "medianPrice": 4700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8fcd51f37908",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix hot 12 play nfc"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-94e5da8b71a1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 30"
    ],
    "fixedPrice": 3600.0,
    "minPrice": 3600.0,
    "maxPrice": 3600.0,
    "medianPrice": 3600.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 600 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2798fc5402b9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 30 Play"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2400.0,
    "maxPrice": 2400.0,
    "medianPrice": 2400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6d796e812ece",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infinix note 40 pro"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f9f5bdc0ddb9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note T30"
    ],
    "fixedPrice": 1780.0,
    "minPrice": 1780.0,
    "maxPrice": 1780.0,
    "medianPrice": 1780.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d3d77b558170",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Smart 8"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-eb7d390caea1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Zero 30"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1c8af4d82b6e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "infnix gt 20 pro"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-94571adb9e90",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infnix note 30i"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-ab5993ac274f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphon 15 pro max"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6639093470ab",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 11 pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-fe62fe503e00",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Iphone 12 mini"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2400.0,
    "maxPrice": 2400.0,
    "medianPrice": 2400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-870e7ecbdca8",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Note 12 4G Redmi"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-87cec37992df",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "One Plus 15"
    ],
    "fixedPrice": 4800.0,
    "minPrice": 4800.0,
    "maxPrice": 4800.0,
    "medianPrice": 4800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8141bfebb873",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "One Plus Nord CE 3 Lite 5G дисплей"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-358f5eb4bf32",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "OnePlus Nord CE 3 Lite 5G"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-52e09a2e982f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "OPPO A52"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f6ee13ac5f44",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Oppo A96"
    ],
    "fixedPrice": 2550.0,
    "minPrice": 2550.0,
    "maxPrice": 2550.0,
    "medianPrice": 2550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7d14e861b032",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco c65"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8b07707923d3",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco F5"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-429840535144",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco F6 Pro"
    ],
    "fixedPrice": 3700.0,
    "minPrice": 3700.0,
    "maxPrice": 3700.0,
    "medianPrice": 3700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a00afc5defe7",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco M4 Pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c8fc862e425f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "poco m4 pro 4g"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-53824f2f7812",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco x3 pro"
    ],
    "fixedPrice": 2170.0,
    "minPrice": 2170.0,
    "maxPrice": 2170.0,
    "medianPrice": 2170.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3f1d93ad8482",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco X7"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2c28b24cf19c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 10"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0aebdc7fdc5c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 10 4G"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c0a99062e2cd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 12"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0b36b81adcb6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 14 5G"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b1bd84d37576",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 51"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-bbf1f47566ff",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 7i"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-198ef0f5668e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 8"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e8ad8a3de33d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 9"
    ],
    "fixedPrice": 4400.0,
    "minPrice": 4400.0,
    "maxPrice": 4400.0,
    "medianPrice": 4400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a154b16966f9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 9 5g"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4ceddda738b9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C21"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-84a699e59d4c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme c35"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1900.0,
    "maxPrice": 1900.0,
    "medianPrice": 1900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c37f48bf6a90",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C71"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3c3743855ca4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C75"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2450.0,
    "maxPrice": 2450.0,
    "medianPrice": 2450.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2ddac217ce20",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme Narzo 50i Prime"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-01078e280478",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme Note 60"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-705dc8b19ff4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme P3"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b6ab1a20ed11",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme с3"
    ],
    "fixedPrice": 2020.0,
    "minPrice": 2020.0,
    "maxPrice": 2020.0,
    "medianPrice": 2020.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e2fccf216743",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С53"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 250 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8cee7b169d0f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С55"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1b8631d4d1ef",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С65"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-97af71d45e85",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С75"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-30c6e523fdc5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realmi 14 5g"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3304f8012a2a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Realmi C61"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4b070aaf7abe",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 13"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2f68cf8d6f03",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "redmi 9a"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-744259f656fe",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 9T"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0cdeb7e45ff6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi A3 Pro"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3c916dd75a45",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi gt neo 2"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a2bb87c963fb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 12"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c3478f420bb5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi note 12 pro"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-10aae357c162",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 13 Pro 5G Plus"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0832d17ee9b6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A04"
    ],
    "fixedPrice": 2350.0,
    "minPrice": 2350.0,
    "maxPrice": 2350.0,
    "medianPrice": 2350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5518ea562bc3",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A05s"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-76b8d5839b1a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A06"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a2486281982f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a105"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-ff516095ac24",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a125"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5b4098873cb9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A13"
    ],
    "fixedPrice": 2520.0,
    "minPrice": 2520.0,
    "maxPrice": 2520.0,
    "medianPrice": 2520.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f417f6019312",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A137"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2150.0,
    "maxPrice": 2150.0,
    "medianPrice": 2150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-afbd122eb797",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A14"
    ],
    "fixedPrice": 2350.0,
    "minPrice": 2350.0,
    "maxPrice": 2350.0,
    "medianPrice": 2350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1bdf44f9550d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A15"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f94fee3b5694",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a165"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-60b786ec1f10",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A20"
    ],
    "fixedPrice": 1600.0,
    "minPrice": 1600.0,
    "maxPrice": 1600.0,
    "medianPrice": 1600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 600 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-02d24d3811d0",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A23"
    ],
    "fixedPrice": 2350.0,
    "minPrice": 2350.0,
    "maxPrice": 2350.0,
    "medianPrice": 2350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-394f3bdf2d9b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A256E"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1900.0,
    "maxPrice": 1900.0,
    "medianPrice": 1900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-acc844658a35",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A307"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c5aa9e5654d9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A30s"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1850.0,
    "maxPrice": 1850.0,
    "medianPrice": 1850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7f4a1d15b5eb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a315"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2f9b0d9a8d35",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a325"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c80cf002b7ac",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A34"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f4a2cc1c461d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A346E"
    ],
    "fixedPrice": 4140.0,
    "minPrice": 4140.0,
    "maxPrice": 4140.0,
    "medianPrice": 4140.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 140 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-69a20d464f9a",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A356"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6787110d3a40",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a515"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-15baa8ddc4a2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A54"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a29f8f8ade4b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a73"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b56fbeff24cd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy J5 Prime"
    ],
    "fixedPrice": 2470.0,
    "minPrice": 2470.0,
    "maxPrice": 2470.0,
    "medianPrice": 2470.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-91fe959b54d7",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy Tab S9 FE"
    ],
    "fixedPrice": 4200.0,
    "minPrice": 4200.0,
    "maxPrice": 4200.0,
    "medianPrice": 4200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2e4dba636fd6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy Z Fold 7"
    ],
    "fixedPrice": 6000.0,
    "minPrice": 6000.0,
    "maxPrice": 6000.0,
    "medianPrice": 6000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 6 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-058d62aca26c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А15"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6b671f9249f4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А55"
    ],
    "fixedPrice": 3600.0,
    "minPrice": 3600.0,
    "maxPrice": 3600.0,
    "medianPrice": 3600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 600 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c0b263d37b7d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M115"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-05311e2e4332",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M12"
    ],
    "fixedPrice": 2550.0,
    "minPrice": 2550.0,
    "maxPrice": 2550.0,
    "medianPrice": 2550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-595f8d35dbb5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M127"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c95b1f4415a1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung m21"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-512e3f0c92ef",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung m317"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0cbce653944f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Samsung P610"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5f5a8db26502",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S22"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4d0da12a9cf3",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung s23"
    ],
    "fixedPrice": 3100.0,
    "minPrice": 3100.0,
    "maxPrice": 3100.0,
    "medianPrice": 3100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 100 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-205156d5e0e2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 FE"
    ],
    "fixedPrice": 3950.0,
    "minPrice": 3950.0,
    "maxPrice": 3950.0,
    "medianPrice": 3950.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 950 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8b8f29763cb1",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 Plus"
    ],
    "fixedPrice": 10000.0,
    "minPrice": 10000.0,
    "maxPrice": 10000.0,
    "medianPrice": 10000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 10 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8667b52ed36e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 4500.0,
    "maxPrice": 4500.0,
    "medianPrice": 4500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a9675844ba99",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24 FE"
    ],
    "fixedPrice": 5500.0,
    "minPrice": 5500.0,
    "maxPrice": 5500.0,
    "medianPrice": 5500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8b150fd268a9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S32"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-74d2f696263e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung T610"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6e610597e12e",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung М12"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a36ea8546ad8",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "TCL 20L"
    ],
    "fixedPrice": 2250.0,
    "minPrice": 2250.0,
    "maxPrice": 2250.0,
    "medianPrice": 2250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-bc4745f8948d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno 20с"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6e8bd9028fe4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Camon 40 pro 5g"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-38ed20832190",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno go 2024"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1f97237b5eee",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Go Spark 1"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-ea97d19750ab",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno hot 30i"
    ],
    "fixedPrice": 2250.0,
    "minPrice": 2250.0,
    "maxPrice": 2250.0,
    "medianPrice": 2250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b83f257318c6",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno pova"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-dab875080a31",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Pova 4"
    ],
    "fixedPrice": 2420.0,
    "minPrice": 2420.0,
    "maxPrice": 2420.0,
    "medianPrice": 2420.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6106debd2f80",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno pova 6"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-57a0cb21d2ad",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno pova 6 neo"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6dd1fce8ac9b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno POVA 7 Neo"
    ],
    "fixedPrice": 2680.0,
    "minPrice": 2680.0,
    "maxPrice": 2680.0,
    "medianPrice": 2680.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 680 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-78a1ee8989a7",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark"
    ],
    "fixedPrice": 2520.0,
    "minPrice": 2520.0,
    "maxPrice": 2520.0,
    "medianPrice": 2520.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b015a939f056",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 10"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2a763f5dced4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 2023"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2400.0,
    "maxPrice": 2400.0,
    "medianPrice": 2400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1f54d8892b9f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 40C"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-45e9481492be",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 5"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2150.0,
    "maxPrice": 2150.0,
    "medianPrice": 2150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4823e7f1481f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 5 Air"
    ],
    "fixedPrice": 1650.0,
    "minPrice": 1650.0,
    "maxPrice": 1650.0,
    "medianPrice": 1650.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 650 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-aa1666709622",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark pova 4"
    ],
    "fixedPrice": 2440.0,
    "minPrice": 2440.0,
    "maxPrice": 2440.0,
    "medianPrice": 2440.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e8019e0eae90",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Vivo 17"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f67a76a6ae02",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "VIVO iQOO Z9 Turbo+"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-107d1173b786",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Vivo V30e"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-daeced61321c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 11T pro"
    ],
    "fixedPrice": 4300.0,
    "minPrice": 4300.0,
    "maxPrice": 4300.0,
    "medianPrice": 4300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 300 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-50660709acb4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 12T Pro."
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-170fa025a57c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13T"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-44377421fce2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 10T Pro"
    ],
    "fixedPrice": 3150.0,
    "minPrice": 3150.0,
    "maxPrice": 3150.0,
    "medianPrice": 3150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 150 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-24627c9da919",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi A2 Lite"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2750.0,
    "maxPrice": 2750.0,
    "medianPrice": 2750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c80d4be6c981",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-61b71b4bdefd",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco C61"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 250 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-8af711782f89",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco C71"
    ],
    "fixedPrice": 2620.0,
    "minPrice": 2620.0,
    "maxPrice": 2620.0,
    "medianPrice": 2620.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-65d0447592de",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M6"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d6534db1c618",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M6 Pro"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-44340d5809d5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X3 Pro"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-1a691644b084",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X5 Pro"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-eb9ae1fcfe9c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco x6 Pro"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e07f946dab19",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X6 Pro 5G"
    ],
    "fixedPrice": 6000.0,
    "minPrice": 6000.0,
    "maxPrice": 6000.0,
    "medianPrice": 6000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 6 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c219af9ea0c2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X7"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-89e5558ae3e2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi readmi 12 pro plus"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2450.0,
    "maxPrice": 2450.0,
    "medianPrice": 2450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e89be17189d2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Realme 9 5G"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e7877260f1bc",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Realme GT Master Edition"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-fd28af88a1cc",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10 4G"
    ],
    "fixedPrice": 2350.0,
    "minPrice": 2350.0,
    "maxPrice": 2350.0,
    "medianPrice": 2350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-25b6592a752f",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 7A"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e7820d6a84cb",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 8T"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-951c229ffa45",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 9"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-24a40fdcc050",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi redmi 9t"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-68aec899e141",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi A3"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-ed06b5eb1e15",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi A5"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-75971f1b9f01",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 11 pro"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-b85e765c8dc4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 11 Pro+ 5G"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-5ee4abca2f6c",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 11s"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7867860d3ba5",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi redmi note 12"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-db8c1aad8483",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 4G"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-607bb3497a69",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 Pro Plus"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-9865ce6ae256",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 12s"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-03c4480c3582",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 13"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 700 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7764c0d75949",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13 4G"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-c3570881ab02",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 5"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-a7d3f966533d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 7"
    ],
    "fixedPrice": 2550.0,
    "minPrice": 2550.0,
    "maxPrice": 2550.0,
    "medianPrice": 2550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f3b0b07948e9",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi ntoe 12"
    ],
    "fixedPrice": 1950.0,
    "minPrice": 1950.0,
    "maxPrice": 1950.0,
    "medianPrice": 1950.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-12c8f4cabb1d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Pad Pro"
    ],
    "fixedPrice": 3660.0,
    "minPrice": 3660.0,
    "maxPrice": 3660.0,
    "medianPrice": 3660.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 660 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-57a448c073a4",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi x4 gt"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-74e914233de2",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "xiomi c65"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-bed6f74a7e28",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "ZTE a51"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2750.0,
    "maxPrice": 2750.0,
    "medianPrice": 2750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-d393f5ab793d",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "ZTE v2020 smart"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-73bcd898923b",
    "issue": "Замена дисплейного модуля",
    "workName": "Замена дисплейного модуля",
    "aliases": [
      "Замена дисплея",
      "Замена экрана"
    ],
    "deviceTypes": [
      "Другое",
      "Игровая приставка",
      "Магнитола",
      "Планшет",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3000.0,
    "minPrice": 100.0,
    "maxPrice": 16000.0,
    "medianPrice": 2200.0,
    "sampleCount": 805,
    "recentCount": 139,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 2 150 ₽, за последние 180 дней — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0adb39678c4d",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 500.0,
    "maxPrice": 3250.0,
    "medianPrice": 1500.0,
    "sampleCount": 10,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-974f02542355",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 700.0,
    "minPrice": 300.0,
    "maxPrice": 3000.0,
    "medianPrice": 600.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 500 ₽, за последние 180 дней — 700 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9435648d321d",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro Max"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 1500.0,
    "maxPrice": 2500.0,
    "medianPrice": 1500.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 500 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-597bc9ee7364",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 4"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 4000.0,
    "medianPrice": 1000.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-970896672133",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1000.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 500 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8d89dda85a12",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 12"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1500.0,
    "maxPrice": 2000.0,
    "medianPrice": 1750.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 750 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6cd88597c365",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 3000.0,
    "maxPrice": 4500.0,
    "medianPrice": 3750.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 3 000 ₽, за последние 180 дней — 4 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dac09c439d66",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 12 pro max"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 1500.0,
    "maxPrice": 3400.0,
    "medianPrice": 2450.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 450 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a72cc3cb7ec6",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1000.0,
    "maxPrice": 2500.0,
    "medianPrice": 1750.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 750 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5c2aa7faf272",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S21"
    ],
    "fixedPrice": 1575.0,
    "minPrice": 1000.0,
    "maxPrice": 2150.0,
    "medianPrice": 1575.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 575 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1d542ef05481",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Z Fold 5"
    ],
    "fixedPrice": 5250.0,
    "minPrice": 1500.0,
    "maxPrice": 9000.0,
    "medianPrice": 5250.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 250 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e150ff31fdb0",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony Ps5"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7eda1efb8331",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox series s"
    ],
    "fixedPrice": 1175.0,
    "minPrice": 1150.0,
    "maxPrice": 1200.0,
    "medianPrice": 1175.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-af9458fde7bd",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Acer N19C1"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1eb055d3076e",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPad Air"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7a29f3970706",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 (A2635)"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5aa0d94cb1e3",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 mini"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-be242ea3f519",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 13 pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c4c6a7da176a",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-833834f66e7f",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro Max"
    ],
    "fixedPrice": 5000.0,
    "minPrice": 5000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-767d97f5fba3",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0288a61c3c55",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 7"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-625e9a7c171a",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone SE"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0e4ef6684f37",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XR"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-652d083807be",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone xs"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-baafe8963420",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "BlackView BL9000 Pro"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-008b619b0a00",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Blackview BV7200"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-901b92f78ac3",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "BV9300 Blackview"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0d83d25dc55e",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 10"
    ],
    "fixedPrice": 800.0,
    "minPrice": 800.0,
    "maxPrice": 800.0,
    "medianPrice": 800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 800 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c986eab8f1fd",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Honor Hanter V700"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1850.0,
    "maxPrice": 1850.0,
    "medianPrice": 1850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 850 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f4fdae1b9435",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor Play"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9370d1a9de6b",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8b"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-86fa95267ad3",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "HP 15s-fq0056ur"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e6adfe22ce9e",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei AGS-L09"
    ],
    "fixedPrice": 1550.0,
    "minPrice": 1550.0,
    "maxPrice": 1550.0,
    "medianPrice": 1550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-92788f1c1b95",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor 7x"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c92be09f2985",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor x5"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6b7ae242e7c9",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "huawei nova 5t"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b708dc48fb77",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova Y70"
    ],
    "fixedPrice": 2280.0,
    "minPrice": 2280.0,
    "maxPrice": 2280.0,
    "medianPrice": 2280.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 280 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8453b0a3ffa9",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P Smart (2021)"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3444384747e0",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P30 Lite"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8ec8dd1f712b",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 40 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d93584f57118",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphon 6s"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0eb78341e6ed",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "PlayStaytion 4 slim Sony"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2be84e9cd8e4",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 10"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cd2f3ba4a8d4",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 13 5G"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-be242917bfeb",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 7"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2e0da6a038c2",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "redmi"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7619cf114fa7",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 9T"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2228a3f0296b",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 10s"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-270dec803171",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 7"
    ],
    "fixedPrice": 900.0,
    "minPrice": 900.0,
    "maxPrice": 900.0,
    "medianPrice": 900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 900 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0a582eb70fa8",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung flip 3"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7df3c0158070",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A055"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ca21da725a00",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a06"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c4c0d79f7c96",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A127"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8c45c36fb8e8",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A31"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-99f563db92c7",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A35"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e0e2f46d02d0",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A41"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e2f1f07af82b",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7a2a65da3c8c",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A52"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-469409710981",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A546E"
    ],
    "fixedPrice": 1250.0,
    "minPrice": 1250.0,
    "maxPrice": 1250.0,
    "medianPrice": 1250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1014e74c67de",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A70"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6fc7753b2f0f",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy S10e"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3e2e899daa30",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А55"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-31eda4baa7e1",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M11"
    ],
    "fixedPrice": 1600.0,
    "minPrice": 1600.0,
    "maxPrice": 1600.0,
    "medianPrice": 1600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 600 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f8af8fc5cbf4",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M32"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6253f213a3c7",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung note 9"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 300 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e43d8402f1c4",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung s20 fe"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-75b1a778d587",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S22 Ultra"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ad3a68c6175c",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung s23"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fb077b0bcf75",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24 Plus"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fccbedf65ff2",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24 ultra"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-812eeacbd858",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S25"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-88e4378c8a25",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Телевизор"
    ],
    "modelPatterns": [
      "Samsung ue55nu7170u"
    ],
    "fixedPrice": 4100.0,
    "minPrice": 4100.0,
    "maxPrice": 4100.0,
    "medianPrice": 4100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 100 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6f03ae17a3f7",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung М55"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-331afa0d5b16",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "samunsung s21"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ad67d8540800",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 4 Slim"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-61d2cbfe5911",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation One"
    ],
    "fixedPrice": 700.0,
    "minPrice": 700.0,
    "maxPrice": 700.0,
    "medianPrice": 700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 700 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2b59db834f45",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Sony Pulse Elite"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-80f6edc6702d",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Sony xperia"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c7dbd259fb14",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Spark Tecno"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cf05601fc382",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Camon 18P"
    ],
    "fixedPrice": 1050.0,
    "minPrice": 1050.0,
    "maxPrice": 1050.0,
    "medianPrice": 1050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ad563b293905",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c0fa4948b5cf",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox 360"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4be14bf27092",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox one"
    ],
    "fixedPrice": 600.0,
    "minPrice": 600.0,
    "maxPrice": 600.0,
    "medianPrice": 600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 600 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-89ae7803ac4d",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox one S Xbox"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-641105efb532",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "XBox S"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 200 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c5144094373b",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "XBox Serias X"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 700 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-069a3fc7e6ad",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 9T"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-746780a03d1f",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 2 10"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5076c8d9ed07",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 9A"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c23d6a0f34b7",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 11 Pro Plus 5G"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-95933b8e577a",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 12 4g"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5053d7c8df1a",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 12 Pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0bb15c32fd51",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c91f8ac24050",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 14"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-54a1c72ebe0f",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "Колонка"
    ],
    "modelPatterns": [
      "Алиса"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4dfa5a00afa6",
    "issue": "Ремонт",
    "workName": "Ремонт",
    "aliases": [],
    "deviceTypes": [
      "GPS Навигатор",
      "Брелок",
      "Видео карта",
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Колонка",
      "Коммутатор",
      "Моноблок",
      "Наушники",
      "Ноутбук",
      "Планшет",
      "Плата",
      "Смартфон",
      "Телевизор",
      "Фара"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 50.0,
    "maxPrice": 9000.0,
    "medianPrice": 1300.0,
    "sampleCount": 405,
    "recentCount": 77,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 125 ₽, за последние 180 дней — 1 500 ₽.",
    "enabled": false,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d5efecdedc29",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 3700.0,
    "minPrice": 2040.0,
    "maxPrice": 3750.0,
    "medianPrice": 3500.0,
    "sampleCount": 20,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-5db72577268e",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 1200.0,
    "maxPrice": 3450.0,
    "medianPrice": 2700.0,
    "sampleCount": 18,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-dc1a7908957b",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 4700.0,
    "minPrice": 2550.0,
    "maxPrice": 4700.0,
    "medianPrice": 3150.0,
    "sampleCount": 13,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 3 150 ₽, за последние 180 дней — 4 700 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-477f0a918afb",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 4040.0,
    "minPrice": 3300.0,
    "maxPrice": 4400.0,
    "medianPrice": 4200.0,
    "sampleCount": 8,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-9d121aa85c94",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 3375.0,
    "minPrice": 1750.0,
    "maxPrice": 4150.0,
    "medianPrice": 2900.0,
    "sampleCount": 7,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 900 ₽, за последние 180 дней — 3 375 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-555de43b9b6d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro Max"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 1000.0,
    "maxPrice": 3900.0,
    "medianPrice": 2150.0,
    "sampleCount": 6,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Влияет состав заказа: отдельно — 3 500 ₽, вместе с другими работами — 1 575 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-d315c4ffde5a",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 3550.0,
    "medianPrice": 2850.0,
    "sampleCount": 6,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 950 ₽, за последние 180 дней — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-3a5272ef575d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro Max"
    ],
    "fixedPrice": 3850.0,
    "minPrice": 3400.0,
    "maxPrice": 5000.0,
    "medianPrice": 3850.0,
    "sampleCount": 6,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 850 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-2e445c098082",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A50"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 600.0,
    "maxPrice": 1500.0,
    "medianPrice": 1350.0,
    "sampleCount": 6,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 250 ₽, за последние 180 дней — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-45130635b16b",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11 pro"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 1500.0,
    "maxPrice": 2600.0,
    "medianPrice": 2200.0,
    "sampleCount": 5,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-4503360b4050",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 4275.0,
    "minPrice": 3000.0,
    "maxPrice": 5000.0,
    "medianPrice": 3550.0,
    "sampleCount": 5,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 3 250 ₽, за последние 180 дней — 4 275 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-ded526c2aa65",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 7"
    ],
    "fixedPrice": 1950.0,
    "minPrice": 1000.0,
    "maxPrice": 1950.0,
    "medianPrice": 1200.0,
    "sampleCount": 5,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 150 ₽, за последние 180 дней — 1 950 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-c49e0220331c",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone X"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 1200.0,
    "maxPrice": 2800.0,
    "medianPrice": 2300.0,
    "sampleCount": 5,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-23f013393325",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 mini"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 2700.0,
    "maxPrice": 3650.0,
    "medianPrice": 3400.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-2bbc3b15b9f8",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2600.0,
    "maxPrice": 4600.0,
    "medianPrice": 3475.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 4 050 ₽, за последние 180 дней — 2 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0094c80601c3",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 8"
    ],
    "fixedPrice": 925.0,
    "minPrice": 500.0,
    "maxPrice": 1300.0,
    "medianPrice": 925.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 925 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-43e0c4672555",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X3 Pro"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 1500.0,
    "maxPrice": 2250.0,
    "medianPrice": 1925.0,
    "sampleCount": 4,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 750 ₽, за последние 180 дней — 2 050 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-692f5c081116",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 mini"
    ],
    "fixedPrice": 3330.0,
    "minPrice": 2250.0,
    "maxPrice": 3900.0,
    "medianPrice": 3330.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 330 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-5ecb678566cd",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XR"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1700.0,
    "maxPrice": 2400.0,
    "medianPrice": 1900.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0c7a01b886e1",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Poco x3 pro"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1100.0,
    "maxPrice": 1900.0,
    "medianPrice": 1300.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-291a44d3d0d6",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S21"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1200.0,
    "maxPrice": 1550.0,
    "medianPrice": 1500.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-829d5e990ce3",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 350.0,
    "maxPrice": 3000.0,
    "medianPrice": 2400.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 375 ₽, за последние 180 дней — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-a0d7572ad448",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 11 pro max"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2600.0,
    "maxPrice": 3100.0,
    "medianPrice": 2850.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-f90e2775cba9",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 6"
    ],
    "fixedPrice": 825.0,
    "minPrice": 750.0,
    "maxPrice": 900.0,
    "medianPrice": 825.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 825 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-86e71bd0c3e9",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone se 2020"
    ],
    "fixedPrice": 1225.0,
    "minPrice": 1200.0,
    "maxPrice": 1250.0,
    "medianPrice": 1225.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 225 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-611be299cc2c",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 1900.0,
    "maxPrice": 2500.0,
    "medianPrice": 2200.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 900 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bb0467339d2a",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Huawei AGS-L09"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1000.0,
    "maxPrice": 2500.0,
    "medianPrice": 1750.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-3abafa7be95b",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P30 lite"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1500.0,
    "maxPrice": 2000.0,
    "medianPrice": 1750.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-09774cdc976c",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "POCO F3"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-52c0a48f107d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0d21cdf856c4",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S22"
    ],
    "fixedPrice": 2975.0,
    "minPrice": 2500.0,
    "maxPrice": 3450.0,
    "medianPrice": 2975.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 975 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-69b56a391ff9",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 11 Lite 5G"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 1980.0,
    "maxPrice": 2500.0,
    "medianPrice": 2240.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 980 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-079042e72134",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10 Pro 4G"
    ],
    "fixedPrice": 3200.0,
    "minPrice": 2300.0,
    "maxPrice": 3200.0,
    "medianPrice": 2750.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 300 ₽, за последние 180 дней — 3 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-f98948fa43cb",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 12 Pro"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1500.0,
    "maxPrice": 2200.0,
    "medianPrice": 1850.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-960374abb856",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi redmi note 9"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1300.0,
    "maxPrice": 1500.0,
    "medianPrice": 1400.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-b65cb0da70fe",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12Pro"
    ],
    "fixedPrice": 3200.0,
    "minPrice": 3200.0,
    "maxPrice": 3200.0,
    "medianPrice": 3200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-a5cba076b2c1",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 5250.0,
    "minPrice": 5250.0,
    "maxPrice": 5250.0,
    "medianPrice": 5250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 250 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-d25c262401b6",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 15 pro"
    ],
    "fixedPrice": 3600.0,
    "minPrice": 3600.0,
    "maxPrice": 3600.0,
    "medianPrice": 3600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 600 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-88e628ac8222",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 6S"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-a65e2bdc1378",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 8 Plus"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-fc59f5368b9a",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Apple iPhone Air 2"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 600 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-57ceb8adc23f",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone Air Pods 1"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-5f4867e51b78",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Apple iPhone Mackbook"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-20a30ce8aec6",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone MakBook Pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-faa4ef21b75d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone SE"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-d0cb698d8e92",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone se 2"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-03199f7d66d3",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone XS"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1850.0,
    "maxPrice": 1850.0,
    "medianPrice": 1850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bcecedd80a7c",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XS Max"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2750.0,
    "maxPrice": 2750.0,
    "medianPrice": 2750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bdd5b7848559",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Watch 5"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2400.0,
    "maxPrice": 2400.0,
    "medianPrice": 2400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-5bda32c8b26c",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Watch 6 44mm"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-7f583af79b35",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Asus K712EA"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1900.0,
    "maxPrice": 1900.0,
    "medianPrice": 1900.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-b663d235df05",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Asus XA Ultra"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-143177898a63",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "BlackBerry BV8800"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-481b2da1f9eb",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "BlackView BL8800 Pro"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2150.0,
    "maxPrice": 2150.0,
    "medianPrice": 2150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-98086e251144",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Doogee S59"
    ],
    "fixedPrice": 1050.0,
    "minPrice": 1050.0,
    "maxPrice": 1050.0,
    "medianPrice": 1050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 050 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-52d474a1cecb",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 50 Lite"
    ],
    "fixedPrice": 1600.0,
    "minPrice": 1600.0,
    "maxPrice": 1600.0,
    "medianPrice": 1600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-df69e6589eb7",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 7C"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-abebecfbd909",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 7X"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-312995d90987",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "honor 8a"
    ],
    "fixedPrice": 900.0,
    "minPrice": 900.0,
    "maxPrice": 900.0,
    "medianPrice": 900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 900 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-ecef88cfa5c1",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 8x"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-b10058772929",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "honor 90"
    ],
    "fixedPrice": 550.0,
    "minPrice": 550.0,
    "maxPrice": 550.0,
    "medianPrice": 550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 550 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-6defe907aee0",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 9X"
    ],
    "fixedPrice": 1550.0,
    "minPrice": 1550.0,
    "maxPrice": 1550.0,
    "medianPrice": 1550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-68942399f2f3",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor Huawei P30 Lite."
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-a7e6600ed872",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor Play"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-31139e254ed7",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova 2"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-f1fd5389b2f2",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P20 Lite"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-8e1803fb71c7",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei POCO X3 NFS"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-e04dfb4f9945",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y7 2019"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-828151d001ed",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphon 11 pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-e3ae1bfdd2af",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphon 13"
    ],
    "fixedPrice": 4300.0,
    "minPrice": 4300.0,
    "maxPrice": 4300.0,
    "medianPrice": 4300.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-21ca0bd2df26",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 13"
    ],
    "fixedPrice": 3600.0,
    "minPrice": 3600.0,
    "maxPrice": 3600.0,
    "medianPrice": 3600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 600 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-64113953e803",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 13 pro"
    ],
    "fixedPrice": 3300.0,
    "minPrice": 3300.0,
    "maxPrice": 3300.0,
    "medianPrice": 3300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0774034b60cf",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "IPhone 13 Pro Max"
    ],
    "fixedPrice": 3300.0,
    "minPrice": 3300.0,
    "maxPrice": 3300.0,
    "medianPrice": 3300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-9ab891044134",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 14"
    ],
    "fixedPrice": 4100.0,
    "minPrice": 4100.0,
    "maxPrice": 4100.0,
    "medianPrice": 4100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 100 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-e8cee785914d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 6s"
    ],
    "fixedPrice": 1050.0,
    "minPrice": 1050.0,
    "maxPrice": 1050.0,
    "medianPrice": 1050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 050 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-9f338061455e",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 7 plus"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bd6c3313c84d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Lenovo Tab M10"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-cc6f75e7ef31",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "MSI ms-17c6"
    ],
    "fixedPrice": 1250.0,
    "minPrice": 1250.0,
    "maxPrice": 1250.0,
    "medianPrice": 1250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 250 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0781b7fcfb4e",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Narzo 50A"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 250 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-e1ce2fb41c93",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "pixel 7"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-08d14ba4b30d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "poco m4 pro 4g"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-238c7bb6a16b",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C51"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-08e74d574bdf",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme note 50"
    ],
    "fixedPrice": 1530.0,
    "minPrice": 1530.0,
    "maxPrice": 1530.0,
    "medianPrice": 1530.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-2fe914d7888d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С33"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-878f86de660d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 9T"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-1bc8ab315290",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 10S"
    ],
    "fixedPrice": 1450.0,
    "minPrice": 1450.0,
    "maxPrice": 1450.0,
    "medianPrice": 1450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0190ce4e7448",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "redmi note 9"
    ],
    "fixedPrice": 1050.0,
    "minPrice": 1050.0,
    "maxPrice": 1050.0,
    "medianPrice": 1050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 050 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-1309e799caaa",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi А6"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-f233d8bb138a",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "S21 FE Samsung"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-960d5bf98157",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A035F"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-f81de9a0fef0",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A05"
    ],
    "fixedPrice": 1520.0,
    "minPrice": 1520.0,
    "maxPrice": 1520.0,
    "medianPrice": 1520.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-653285f662dc",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A22"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bb75d031078a",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A40"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-b25cc7b7fa2f",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a505"
    ],
    "fixedPrice": 2400.0,
    "minPrice": 2400.0,
    "maxPrice": 2400.0,
    "medianPrice": 2400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-e0f11eda80e5",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A70"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-703d51acdd2d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy Note 9"
    ],
    "fixedPrice": 1540.0,
    "minPrice": 1540.0,
    "maxPrice": 1540.0,
    "medianPrice": 1540.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-4be7101b07d4",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А50"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-89813e85a09d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А51"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-8cdee3303f33",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S10e"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-a5c979a81e5f",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S20 FE"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-80dccbe32335",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S21 FE"
    ],
    "fixedPrice": 1600.0,
    "minPrice": 1600.0,
    "maxPrice": 1600.0,
    "medianPrice": 1600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-cafce9579f8d",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung s21 ultra"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-4c0f51cd2077",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23"
    ],
    "fixedPrice": 3450.0,
    "minPrice": 3450.0,
    "maxPrice": 3450.0,
    "medianPrice": 3450.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 450 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-f8d26771aacc",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 FE"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-d556df8db3ff",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 Plus"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 4500.0,
    "maxPrice": 4500.0,
    "medianPrice": 4500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 500 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-db2e362fc232",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 Ultra"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bd08996be04e",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S8"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0049e1cee565",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-90c5d01fb021",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 10 Pro"
    ],
    "fixedPrice": 2100.0,
    "minPrice": 2100.0,
    "maxPrice": 2100.0,
    "medianPrice": 2100.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-78ef47f72fb2",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark Go 2023"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-4461782a17dd",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "VIVO V17 neo"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-29b20f121e8e",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaoimi mi 11 lite"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-1b38c0d5d565",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 11 Lite"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-5222e22d2024",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 11 Lite 5G NE"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-929d526cab65",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 11T Pro"
    ],
    "fixedPrice": 1250.0,
    "minPrice": 1250.0,
    "maxPrice": 1250.0,
    "medianPrice": 1250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 250 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-d5b3b92a1080",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13 lite"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-18882a1a93f6",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 10T Pro"
    ],
    "fixedPrice": 1550.0,
    "minPrice": 1550.0,
    "maxPrice": 1550.0,
    "medianPrice": 1550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-21c9c1761e70",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1750.0,
    "maxPrice": 1750.0,
    "medianPrice": 1750.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-25aea942bb09",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi poco c40"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-996a7fb659f1",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO F3"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 300 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-b66bec8cff71",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi poco f4 gt"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1900.0,
    "maxPrice": 1900.0,
    "medianPrice": 1900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0389d53338ff",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi poco m3"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-ac4c20f9aaf1",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi poco m4 pro 4g"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-8602fdcdbf4f",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco X6 Pro 5G"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-8f95496c223e",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10C"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2450.0,
    "maxPrice": 2450.0,
    "medianPrice": 2450.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 450 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-2f5167fb0418",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 12C"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-73014355ffc4",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi 5 plus"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-65630f0873f1",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 10 pro"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-78578f56b552",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10S"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-4290f4a1752b",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 4G."
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-6ea42575f0b0",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 7"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-33e1e44c2d90",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 8"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1900.0,
    "maxPrice": 1900.0,
    "medianPrice": 1900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-a59b6febb566",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 8 Pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bb60b92d6bd0",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Remi note 13"
    ],
    "fixedPrice": 2450.0,
    "minPrice": 2450.0,
    "maxPrice": 2450.0,
    "medianPrice": 2450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 450 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-bc51610f38a2",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi x3 pro"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-cee2e96af408",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "ZTE Blade V10 Vita"
    ],
    "fixedPrice": 1450.0,
    "minPrice": 1450.0,
    "maxPrice": 1450.0,
    "medianPrice": 1450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-c05252d107fe",
    "issue": "Замена аккумулятора",
    "workName": "Замена аккумулятора",
    "aliases": [
      "Замена АКБ",
      "Замена батареи"
    ],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Ноутбук",
      "Планшет",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 350.0,
    "maxPrice": 5300.0,
    "medianPrice": 1800.0,
    "sampleCount": 387,
    "recentCount": 55,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 700 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-4c3b20a6b822",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 4200.0,
    "medianPrice": 1400.0,
    "sampleCount": 8,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-d8af6e8170b5",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Sony PlayStation 4"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 900.0,
    "maxPrice": 1400.0,
    "medianPrice": 1000.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 400 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-fd3eec25e8ae",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox series x"
    ],
    "fixedPrice": 1425.0,
    "minPrice": 1400.0,
    "maxPrice": 1450.0,
    "medianPrice": 1425.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-d4212e4be823",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "gamepad ps5"
    ],
    "fixedPrice": 1450.0,
    "minPrice": 1450.0,
    "maxPrice": 1450.0,
    "medianPrice": 1450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-3f0a471ded75",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "ps5"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-5f39321a8109",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Sony Dualshock"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-9b3922442d24",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5 PlayStation 5"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-9a7db85fdca2",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Sony PlayStation 5 геймпад 3 шт."
    ],
    "fixedPrice": 900.0,
    "minPrice": 900.0,
    "maxPrice": 900.0,
    "medianPrice": 900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 900 ₽, по всем моделям — 1 400 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-f6a9ef2e7364",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox one"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-4cb4bd37547d",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox Series S"
    ],
    "fixedPrice": 1450.0,
    "minPrice": 1450.0,
    "maxPrice": 1450.0,
    "medianPrice": 1450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-d8b31f6dd582",
    "issue": "Замена потенциометров",
    "workName": "Замена потенциометров",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1400.0,
    "minPrice": 800.0,
    "maxPrice": 4600.0,
    "medianPrice": 1400.0,
    "sampleCount": 218,
    "recentCount": 29,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 900 ₽ до 1 450 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-8ca719dd478e",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-d5d42ea46bbf",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A50"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 800.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-1df41bcba520",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A52"
    ],
    "fixedPrice": 2250.0,
    "minPrice": 1500.0,
    "maxPrice": 3000.0,
    "medianPrice": 1500.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 500 ₽, за последние 180 дней — 2 250 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-ead9361733fc",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A31"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-3d751a0a92fe",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-15f5a896cdb3",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 4500.0,
    "maxPrice": 4500.0,
    "medianPrice": 4500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-7f8eeb90c392",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 4500.0,
    "maxPrice": 4500.0,
    "medianPrice": 4500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-ad988a7dff06",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 5300.0,
    "minPrice": 5300.0,
    "maxPrice": 5300.0,
    "medianPrice": 5300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 300 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-a22cafe38abe",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 7"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-27296c786253",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Blackview BV9100"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-5f8b0dd41bd3",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Blackview Mega 8"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-6c3eea58e6c9",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Blackview Tab 15"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-e4fb27d9c9c0",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Blackview Tab 16"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-9371aef395d0",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 8x"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-2d3408ab3184",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 9A"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-c2d0306c0cf4",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor Play"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-818fe5a13745",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei BTV-DL09"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-7f8ec453fe29",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor 10 lite"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-6ce94ab8771d",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Huawei Honor Pad X9"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-ef8371ae9d72",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei MatePad 11"
    ],
    "fixedPrice": 1600.0,
    "minPrice": 1600.0,
    "maxPrice": 1600.0,
    "medianPrice": 1600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-adc9844930da",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Mediapad 10 link"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-43702fe74a7d",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova 3"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-10dc04f3a855",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Huawei T3 10"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-258f2fcfcd9f",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y7 2019"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-f2d1a3271bc7",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infinix hot 12i"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-4c9158f94044",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 40"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-fe654bf96bfc",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note 40 Pro"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-86413c2275c1",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Lenovo Leono"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-7396d9a25e48",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 11 pro+"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-f825d4c2daec",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С65"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-0912f4753049",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 13"
    ],
    "fixedPrice": 1370.0,
    "minPrice": 1370.0,
    "maxPrice": 1370.0,
    "medianPrice": 1370.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-8de2760ff443",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 9a"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-489a99a63e80",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A13"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-963a3f8cf842",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A15"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-1a1cee72bb78",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A23"
    ],
    "fixedPrice": 950.0,
    "minPrice": 950.0,
    "maxPrice": 950.0,
    "medianPrice": 950.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 950 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-80cc506abddb",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A26"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-a2fd204f4ea0",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a51"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-0fe6a9c09341",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A70"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-97afdfb834d9",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A71"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-72224b241f37",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А13"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-fc3d2fcfd066",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung J120"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-f42c91a89c1e",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M32"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-61dddb72070e",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung P601"
    ],
    "fixedPrice": 1050.0,
    "minPrice": 1050.0,
    "maxPrice": 1050.0,
    "medianPrice": 1050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 050 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-fb82e7ce4a5c",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S20 FE"
    ],
    "fixedPrice": 2130.0,
    "minPrice": 2130.0,
    "maxPrice": 2130.0,
    "medianPrice": 2130.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 130 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-b626358916ec",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung x205"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-ef93e273d8e2",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 4 Slim"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-84aa74696314",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno go 2022"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-8a552a14a60d",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno go 2024"
    ],
    "fixedPrice": 1190.0,
    "minPrice": 1190.0,
    "maxPrice": 1190.0,
    "medianPrice": 1190.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 190 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-c5e30fce86af",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno pouvoir 4"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-00da3c201e5f",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno pova 6 pro 5g"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 800 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-a02d9fe9c157",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno spark"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-a4267cf1013d",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 10 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-fa7c64395a98",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 8C"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-c033153cf100",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno spark g0 1"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-75a06a161e6f",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno spark go"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-847b61f11ce8",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark Go 2024"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-f6f64f965734",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox Series S"
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2150.0,
    "maxPrice": 2150.0,
    "medianPrice": 2150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 150 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-e58b7e55bc1a",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO C71"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-902319934d37",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M3"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-f255de2491d9",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M4 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-451dabbea7dd",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10C"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-cd3559a0df4d",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 12C (22126RN91Y)"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-0ce14467f498",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi A2+."
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-85aa08517ef3",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 4G"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-9aa3085573d1",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 Pro+"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-26ea0efaafdd",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-d1f6f8afa0f8",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 4"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-5ec4d76220f9",
    "issue": "Замена разъема",
    "workName": "Замена разъема",
    "aliases": [
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Колонка",
      "Наушники",
      "Ноутбук",
      "Планшет",
      "Смартфон",
      "Фонарик"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 600.0,
    "maxPrice": 5300.0,
    "medianPrice": 1500.0,
    "sampleCount": 205,
    "recentCount": 32,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 230 ₽, за последние 180 дней — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-7697120c6235",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 4 Slim"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1000.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1e850f2503a6",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 4"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e2eff96db55f",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox one"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-865acc4ff4d5",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Acer N19C1"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-330caa227569",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Dell Inspiren"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b40636ebdca2",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Honor Hanter V700"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5fb6f025cbd0",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "HP ProBook 430 G4"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-954a8a213109",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "HP Моноблок 24-f-113ur"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-86821c26c92a",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Raider GE78 HX 13V"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-74d08a4a33ce",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 4 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0c4c6922366b",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "XBox S"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e94361de4d07",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "XBox Serias X"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8648d1f66d2b",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox series s"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-380d70b9c43d",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox x"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d59ab4311136",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Ноутбук MSI"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f4d371f1e339",
    "issue": "Чистка и замена термопасты",
    "workName": "Чистка и замена термопасты",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Видео карта",
      "Видеокарта",
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 800.0,
    "maxPrice": 3000.0,
    "medianPrice": 1500.0,
    "sampleCount": 146,
    "recentCount": 23,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 1 000 ₽ до 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2128273960bf",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 500.0,
    "minPrice": 100.0,
    "maxPrice": 500.0,
    "medianPrice": 200.0,
    "sampleCount": 6,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 200 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d0931b999a34",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 100.0,
    "minPrice": 100.0,
    "maxPrice": 600.0,
    "medianPrice": 250.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 300 ₽, за последние 180 дней — 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2acd62721487",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 13C"
    ],
    "fixedPrice": 500.0,
    "minPrice": 200.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 200 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3c14cf75e0ef",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone X"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e04c0317a09f",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      "One Plus Nord CE 3 Lite 5G"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cc2a7349a84c",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C53"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-666ba4e48147",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 20 Pro"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7a16862c855b",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco C65"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dfadba405d50",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10S"
    ],
    "fixedPrice": 500.0,
    "minPrice": 400.0,
    "maxPrice": 500.0,
    "medianPrice": 450.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 400 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-decf27a8eea2",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 11 pro"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4290488fe4fd",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 11 pro max"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4d36b7b1ff1d",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-403e87985597",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b84b1b0efa75",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro Max"
    ],
    "fixedPrice": 270.0,
    "minPrice": 270.0,
    "maxPrice": 270.0,
    "medianPrice": 270.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 270 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c6cdc32fbe73",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 pro max"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0c53e52b77eb",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 pro max"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9d10db3858fe",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro Max"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5be805c0f0a1",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone xr"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-959ccc89f56b",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 10i"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d8097a2449b5",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 90 Lite 5G"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-08d8840af005",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 9X Premium."
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d180cb0286d3",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X7"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-729073c4f08e",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor x8"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-79447b54b226",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova 11i"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-36d17a4ce76c",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova y72"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1f6ca355c2f7",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova Y73"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8ac2a6845bf9",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix hot 40 pro"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-17090c55c58d",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note 30"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2c9b16456e5a",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note 30i"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7f0bf75dee99",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Note T30"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c2b048f83408",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Smart 8"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-11395ee3ccb6",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphon 11 pro"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-913face94011",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 11 pro"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b01b7d093181",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone XR"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-56dc751a127b",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Lenovo tab p11 Plus"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-629999f2dddf",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 10"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a97a42f95001",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 10 4G"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b7b1e414ad31",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme 9 pro 5g"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f629cc55fbeb",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C21"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-598bc96a1c44",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme c33"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e26b7f0b2197",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme c35"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fe0d3bfa345f",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme C71"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-049d693c4ab3",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme Note 60"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7777451529de",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme С65"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0f57e8c07ba5",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 12"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c47629b4cf9e",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A05"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-46478aadde34",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A05s"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-67fdd613da90",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a105"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7084353f9d01",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A127"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-26d49c40bc1d",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a155"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ac12024afb83",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1bb5c5fa157d",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-12a89f2d44a4",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А51"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c90c41267cb4",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M31"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0e98ba1c89dc",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung М12"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3bc7f1bb8d48",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Go Spark 1"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6e21048fd437",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Pova 4"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7c0e5df24007",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Pova 5"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-66211d9d0eec",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4dd2abf13f5a",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 10"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c2e6ff0b87d3",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "tecno spark 10 pro"
    ],
    "fixedPrice": 200.0,
    "minPrice": 200.0,
    "maxPrice": 200.0,
    "medianPrice": 200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 200 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ed2dbac77d65",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 30c"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-457d06994423",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 40C"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-720c2a8080dc",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark pova 4"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-901f8221ac9f",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 12T Pro."
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fc3ce45c4243",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13T"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-92586cbcbb7b",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 11 Lite 5G"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3c6c24ebdb28",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco C61"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0302e3a42169",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Poco M5."
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-52688f29f001",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X6 Pro 5G"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-386abc620b0c",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi redmi 12"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-74488d988b8a",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 12C"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4443c2d7e1b7",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 7A"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ca4e1bb59597",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi A5"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7fc6f28fbf1c",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 11 pro"
    ],
    "fixedPrice": 400.0,
    "minPrice": 400.0,
    "maxPrice": 400.0,
    "medianPrice": 400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 400 ₽, по всем моделям — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ca1177b35ff8",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 Pro Plus"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4721e1a2f128",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 7"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ad03d198582b",
    "issue": "Наклейка защитного стекла",
    "workName": "Наклейка защитного стекла",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Игровая приставка",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 500.0,
    "minPrice": 100.0,
    "maxPrice": 600.0,
    "medianPrice": 500.0,
    "sampleCount": 129,
    "recentCount": 60,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 400 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d21e2b604782",
    "issue": "Установка 3d-аналога с датчиком Hall",
    "workName": "Установка 3d-аналога с датчиком Hall",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2000.0,
    "maxPrice": 3000.0,
    "medianPrice": 2500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-8872882796ae",
    "issue": "Установка 3d-аналога с датчиком Hall",
    "workName": "Установка 3d-аналога с датчиком Hall",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Sony DualSense Edge"
    ],
    "fixedPrice": 4600.0,
    "minPrice": 4600.0,
    "maxPrice": 4600.0,
    "medianPrice": 4600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 600 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-3535e8fa7415",
    "issue": "Установка 3d-аналога с датчиком Hall",
    "workName": "Установка 3d-аналога с датчиком Hall",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Геймпад ps5"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-772a9841ca3b",
    "issue": "Установка 3d-аналога с датчиком Hall",
    "workName": "Установка 3d-аналога с датчиком Hall",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2000.0,
    "minPrice": 1500.0,
    "maxPrice": 5000.0,
    "medianPrice": 2000.0,
    "sampleCount": 99,
    "recentCount": 23,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 2 000 ₽ до 4 600 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-ce0dc7e7c3ff",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 11"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c99757dd841e",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "5"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3cce8a4ac22a",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2bfda4f1a78b",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-74d51f43d697",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro Max"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5261a2146e22",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone SE"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c393de98db2c",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone se 2020"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2e137a025f4d",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone xr"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6bb584cde3c1",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei POCO X3 NFS"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7f10acef8325",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix GT 20 Pro"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-80b4e8de5bf8",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a057"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-bfbcaf102841",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a15"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-571cf1691d08",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A50"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fe2911559c3a",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A55"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5586e48190e8",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung s21"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-946d8b4211d5",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Realme GT Master Edition"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c608e32c17ff",
    "issue": "Чистка от пыли",
    "workName": "Чистка от пыли",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Наушники",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 2000.0,
    "medianPrice": 350.0,
    "sampleCount": 89,
    "recentCount": 27,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 300 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5601e6fdf366",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8f0c1740556d",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 mini"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1fa6879fac6a",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 12 pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f9cc4dcea47c",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "apple iPhone 13"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e9c4e9394ac3",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-04ff8cc15af1",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro max"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-007daadb43e5",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9f619314c747",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 8"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0b2a64cca72d",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "HP Моноблок 24-f-113ur"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2bdd08425385",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova 10"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-da8efd97589e",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme c53"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0b0c342e2395",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ed0ecec05eb2",
    "issue": "Смена ПО",
    "workName": "Смена ПО",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2000.0,
    "minPrice": 500.0,
    "maxPrice": 2500.0,
    "medianPrice": 1000.0,
    "sampleCount": 74,
    "recentCount": 7,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 000 ₽, за последние 180 дней — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7e3f75364e13",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 2000.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 2 000 ₽, за последние 180 дней — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-03d4f3c07b11",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1000.0,
    "maxPrice": 2000.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-29cf6ea01cf2",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ca5796cef0f3",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 14C"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-651a9b606934",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7556eb98b50c",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 17"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-26e271cc7d17",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 5s"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ee062741902c",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 7"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7d2f35713d59",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone se"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6b935942cf6c",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Blackview BV9300"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-bd0cc5b02ebd",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infinix note 30"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-784f4e362ef8",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme c65"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-518c32fd1209",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme Note 50"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f66419e6833b",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A256E"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dc353f6fc4b3",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a315"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cf56197c86c1",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e081e14261e0",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A346"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e9872bd1e7a7",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A50"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f422aad3abb5",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A546E"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-18cb8b35ac73",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy А042"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9a6c1dd31fa3",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M22"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-79585fd3defb",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24 FE"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-14f6b1848d8b",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Spark 40 Pro"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d09b64579725",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Vivo Y36"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4969cd1d5c64",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X3 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-60cce0a2ee9c",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-023e1597614a",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 12 4G"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0183bc4a6926",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 14"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ab9e0132f25e",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi A5"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fb760ee68fd6",
    "issue": "Разблокировка",
    "workName": "Разблокировка",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Планшет",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2500.0,
    "minPrice": 200.0,
    "maxPrice": 2500.0,
    "medianPrice": 1500.0,
    "sampleCount": 71,
    "recentCount": 11,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 000 ₽, за последние 180 дней — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d9771e0dfd66",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 4700.0,
    "minPrice": 3200.0,
    "maxPrice": 4700.0,
    "medianPrice": 4450.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 4 200 ₽, за последние 180 дней — 4 700 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-596fae788dd7",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 14 Pro Max"
    ],
    "fixedPrice": 4525.0,
    "minPrice": 3300.0,
    "maxPrice": 6600.0,
    "medianPrice": 4525.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 525 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2a74a0b76617",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 4700.0,
    "medianPrice": 4350.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 4 525 ₽, за последние 180 дней — 2 600 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f5779bdaf8cd",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro Max"
    ],
    "fixedPrice": 4610.0,
    "minPrice": 4420.0,
    "maxPrice": 4800.0,
    "medianPrice": 4610.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 610 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6941f31a5d9e",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro Max"
    ],
    "fixedPrice": 4850.0,
    "minPrice": 4200.0,
    "maxPrice": 5500.0,
    "medianPrice": 4850.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 850 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-82620a0ed055",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-98dc4b07bdba",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 4050.0,
    "minPrice": 4050.0,
    "maxPrice": 4050.0,
    "medianPrice": 4050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 050 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-07da5e2e03d7",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 pro"
    ],
    "fixedPrice": 5000.0,
    "minPrice": 5000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 000 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-149a9b6e90fd",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 plus"
    ],
    "fixedPrice": 7300.0,
    "minPrice": 7300.0,
    "maxPrice": 7300.0,
    "medianPrice": 7300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 7 300 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-880e02231492",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro Max"
    ],
    "fixedPrice": 5450.0,
    "minPrice": 5450.0,
    "maxPrice": 5450.0,
    "medianPrice": 5450.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 450 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2d6dd9333745",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 17 Pro Max"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0f6a4ca1dfa6",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone xr"
    ],
    "fixedPrice": 1850.0,
    "minPrice": 1850.0,
    "maxPrice": 1850.0,
    "medianPrice": 1850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ddf62f3a7f4d",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 200"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8dc84406f854",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8"
    ],
    "fixedPrice": 1250.0,
    "minPrice": 1250.0,
    "maxPrice": 1250.0,
    "medianPrice": 1250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 250 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f4e11e1dc052",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei honor 20 lite"
    ],
    "fixedPrice": 950.0,
    "minPrice": 950.0,
    "maxPrice": 950.0,
    "medianPrice": 950.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 950 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a491850e656b",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P30 lite"
    ],
    "fixedPrice": 800.0,
    "minPrice": 800.0,
    "maxPrice": 800.0,
    "medianPrice": 800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 800 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-252ceda05fff",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphon 13"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-57a4d81033f6",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 14"
    ],
    "fixedPrice": 4200.0,
    "minPrice": 4200.0,
    "maxPrice": 4200.0,
    "medianPrice": 4200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f786a1a8de6d",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "IPhone 14 Pro"
    ],
    "fixedPrice": 4150.0,
    "minPrice": 4150.0,
    "maxPrice": 4150.0,
    "medianPrice": 4150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 150 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0d58520f1864",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "oneplus 9r"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-36e09b89c336",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ff6474e41f61",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung m32"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a71880c68ad9",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S 23 FE"
    ],
    "fixedPrice": 1050.0,
    "minPrice": 1050.0,
    "maxPrice": 1050.0,
    "medianPrice": 1050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 050 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-eb7d6824a4c5",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S10e"
    ],
    "fixedPrice": 750.0,
    "minPrice": 750.0,
    "maxPrice": 750.0,
    "medianPrice": 750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 750 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ad755cf41d9e",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung М32"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3de1bc3a9ff2",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 11T Pro"
    ],
    "fixedPrice": 650.0,
    "minPrice": 650.0,
    "maxPrice": 650.0,
    "medianPrice": 650.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 650 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3870204d1510",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 12 lite"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d5ae355a2994",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13T"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-bab2b7a702b2",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10 Pro 4G"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 2 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fc2806062763",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi x4 pro"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d060ce63f213",
    "issue": "Замена задней крышки",
    "workName": "Замена задней крышки",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2315.0,
    "minPrice": 350.0,
    "maxPrice": 7300.0,
    "medianPrice": 2200.0,
    "sampleCount": 52,
    "recentCount": 9,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 650 ₽ до 7 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-83d212e165e9",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 3900.0,
    "minPrice": 500.0,
    "maxPrice": 5000.0,
    "medianPrice": 3775.0,
    "sampleCount": 6,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "Влияет состав заказа: отдельно — 4 325 ₽, вместе с другими работами — 2 850 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8f793f6d467e",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 5350.0,
    "minPrice": 4400.0,
    "maxPrice": 6900.0,
    "medianPrice": 5600.0,
    "sampleCount": 6,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 6 200 ₽, за последние 180 дней — 5 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-02ae6d1d656e",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2500.0,
    "maxPrice": 3400.0,
    "medianPrice": 2750.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ebab41ab5262",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 4750.0,
    "minPrice": 4200.0,
    "maxPrice": 4750.0,
    "medianPrice": 4400.0,
    "sampleCount": 4,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d9e9e6a3fa24",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 5400.0,
    "minPrice": 4550.0,
    "maxPrice": 6250.0,
    "medianPrice": 5400.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 400 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d08b551fb8d8",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 13"
    ],
    "fixedPrice": 5000.0,
    "minPrice": 5000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 000 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-00e2ae2adc11",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 6400.0,
    "minPrice": 5700.0,
    "maxPrice": 6400.0,
    "medianPrice": 6050.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 5 700 ₽, за последние 180 дней — 6 400 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b98fb7acfd11",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro Max"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e38c96d21e21",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 13 Pro Max"
    ],
    "fixedPrice": 4700.0,
    "minPrice": 4700.0,
    "maxPrice": 4700.0,
    "medianPrice": 4700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 700 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6a99307f6770",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-12a1d08a6140",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Plus"
    ],
    "fixedPrice": 5700.0,
    "minPrice": 5700.0,
    "maxPrice": 5700.0,
    "medianPrice": 5700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 700 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b75f2fb25504",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Plus"
    ],
    "fixedPrice": 5100.0,
    "minPrice": 5100.0,
    "maxPrice": 5100.0,
    "medianPrice": 5100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 100 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b609327f5a18",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 15 Pro Max"
    ],
    "fixedPrice": 7000.0,
    "minPrice": 7000.0,
    "maxPrice": 7000.0,
    "medianPrice": 7000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 7 000 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-af5872e8bc2e",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XR"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f1af672229cc",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone Xs Max"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d109d6eedf21",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "IPhone 13 Pro Max"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4e53743281f7",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a80"
    ],
    "fixedPrice": 1250.0,
    "minPrice": 1250.0,
    "maxPrice": 1250.0,
    "medianPrice": 1250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 250 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2f751ec395a7",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S20"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d34b465d8cc7",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 FE"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 3 900 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ffe383ea2d9f",
    "issue": "Замена заднего стекла",
    "workName": "Замена заднего стекла",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 5350.0,
    "minPrice": 250.0,
    "maxPrice": 7000.0,
    "medianPrice": 3900.0,
    "sampleCount": 51,
    "recentCount": 13,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 3 625 ₽, за последние 180 дней — 4 400 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a03aa3b94941",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 3650.0,
    "minPrice": 3500.0,
    "maxPrice": 3800.0,
    "medianPrice": 3650.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 650 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-82a5099ecf7d",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 1100.0,
    "maxPrice": 2000.0,
    "medianPrice": 1550.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 100 ₽, за последние 180 дней — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-e37b560be0fe",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10S"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1450.0,
    "maxPrice": 1500.0,
    "medianPrice": 1475.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 475 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-a6a25fb248f2",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 2600.0,
    "minPrice": 2600.0,
    "maxPrice": 2600.0,
    "medianPrice": 2600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 600 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-60a6a22c0803",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-1c406503d33e",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 pro"
    ],
    "fixedPrice": 3300.0,
    "minPrice": 3300.0,
    "maxPrice": 3300.0,
    "medianPrice": 3300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 300 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-aea61deb5ea7",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2750.0,
    "maxPrice": 2750.0,
    "medianPrice": 2750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 750 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-49a3c844bedb",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 3350.0,
    "minPrice": 3350.0,
    "maxPrice": 3350.0,
    "medianPrice": 3350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 350 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-a0a31a960402",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 14"
    ],
    "fixedPrice": 4600.0,
    "minPrice": 4600.0,
    "maxPrice": 4600.0,
    "medianPrice": 4600.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 600 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-9660c17b8b57",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-a80696311214",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro"
    ],
    "fixedPrice": 5500.0,
    "minPrice": 5500.0,
    "maxPrice": 5500.0,
    "medianPrice": 5500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-25d0bcd20793",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro"
    ],
    "fixedPrice": 5500.0,
    "minPrice": 5500.0,
    "maxPrice": 5500.0,
    "medianPrice": 5500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-d1d34cd187c9",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 7"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-372c9cad36e2",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone se"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-f66f24c4b6e8",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "honor x8d"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-50a3792acd28",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova 13"
    ],
    "fixedPrice": 1950.0,
    "minPrice": 1950.0,
    "maxPrice": 1950.0,
    "medianPrice": 1950.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-f2c245693829",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Nova Y73"
    ],
    "fixedPrice": 2830.0,
    "minPrice": 2830.0,
    "maxPrice": 2830.0,
    "medianPrice": 2830.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 830 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-15bdbd03e015",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Hot 40 Pro"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-e60e7d47c859",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix Not 40 Pro"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-16d39aafc70a",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "infinix note 12"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-efe8ab554cdd",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "infnix hot 30 play"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-e66634910083",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone XR"
    ],
    "fixedPrice": 3350.0,
    "minPrice": 3350.0,
    "maxPrice": 3350.0,
    "medianPrice": 3350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 350 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-503f18de29d1",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A05"
    ],
    "fixedPrice": 250.0,
    "minPrice": 250.0,
    "maxPrice": 250.0,
    "medianPrice": 250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 250 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-6a3519d81603",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A15"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-65ceb4b91046",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A25"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-1e55effca9fa",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A36"
    ],
    "fixedPrice": 2300.0,
    "minPrice": 2300.0,
    "maxPrice": 2300.0,
    "medianPrice": 2300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-e222dc10b3f9",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a736"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-fea6c05e7749",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S20 FE"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-6799ca6e5ed1",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S24 Plus"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-47c3e1364edd",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S25 Ultra"
    ],
    "fixedPrice": 2350.0,
    "minPrice": 2350.0,
    "maxPrice": 2350.0,
    "medianPrice": 2350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-153c2087822e",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung t555"
    ],
    "fixedPrice": 750.0,
    "minPrice": 750.0,
    "maxPrice": 750.0,
    "medianPrice": 750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 750 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-04e702cc8c08",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Tecno Pova 6 Pro 5G"
    ],
    "fixedPrice": 1350.0,
    "minPrice": 1350.0,
    "maxPrice": 1350.0,
    "medianPrice": 1350.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 350 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-b33db3932808",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M5s"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-dd6e50ed21c6",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-03d34cf551af",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi REDMI 9A"
    ],
    "fixedPrice": 250.0,
    "minPrice": 250.0,
    "maxPrice": 250.0,
    "medianPrice": 250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 250 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-1b1c9843b540",
    "issue": "Замена нижнего шлейфа",
    "workName": "Замена нижнего шлейфа",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3500.0,
    "minPrice": 250.0,
    "maxPrice": 5500.0,
    "medianPrice": 2000.0,
    "sampleCount": 49,
    "recentCount": 15,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 475 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-4e1d75ce657f",
    "issue": "Замена грибков",
    "workName": "Замена грибков",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox series s"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-789b4a33e947",
    "issue": "Замена грибков",
    "workName": "Замена грибков",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 500.0,
    "minPrice": 100.0,
    "maxPrice": 2500.0,
    "medianPrice": 500.0,
    "sampleCount": 44,
    "recentCount": 17,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 300 ₽, за последние 180 дней — 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dd971ab70077",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A54"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a2624e2b098e",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 12 Pro+"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fa6d34ace08c",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iphone 12"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c86846184498",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 mini"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-38b40562a0f2",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 13"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d7036d5a338e",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 8"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2d3d9daa1e01",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 200"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-88eac658930e",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Honor 10 lite"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a41f5641bad0",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Y6p"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-af678c52b1b1",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi 10c"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f7ab081b872e",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S20 FE"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c91e7f979798",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 12 lite"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-94eef3fe81c0",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Mi 10T Pro"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-76bfb586ab4d",
    "issue": "Наклейка гидрогелевой пленки",
    "workName": "Наклейка гидрогелевой пленки",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 500.0,
    "minPrice": 400.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 37,
    "recentCount": 6,
    "confidence": "high",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a6812d0f1881",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 1000.0,
    "maxPrice": 2000.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 1 000 ₽, за последние 180 дней — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1bf6904196a1",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO X3 Pro"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ed354a112243",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 mini"
    ],
    "fixedPrice": 850.0,
    "minPrice": 850.0,
    "maxPrice": 850.0,
    "medianPrice": 850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 850 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ac54cf2ba294",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-46eec833f999",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-18eafa4de61c",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-660c635fb059",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 pro max"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-59e995432f82",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X9b."
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0a55ae376d94",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei honor x8b"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-015413032fcd",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P20"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fc438fcef935",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "nokia x10"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-86556d4a2b9a",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A35"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b4b9e8493cf5",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S21 FE"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6a768af53919",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 12 Lite"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-56256bfa46e5",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13T"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2ba793e2da4b",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 10"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1750.0,
    "maxPrice": 1750.0,
    "medianPrice": 1750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cdb7b27b15a2",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi redmi note 10 pro"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a45b5cd6a25c",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13 4G"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6d0d26b68be0",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi x3 pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-94f1b6d6ce17",
    "issue": "Перепайка процессора",
    "workName": "Перепайка процессора",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2000.0,
    "minPrice": 850.0,
    "maxPrice": 6000.0,
    "medianPrice": 2000.0,
    "sampleCount": 33,
    "recentCount": 8,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 850 ₽ до 4 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-75eb398e91ac",
    "issue": "Замена жесткого диска",
    "workName": "Замена жесткого диска",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Asus X540L"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1100.0,
    "maxPrice": 1100.0,
    "medianPrice": 1100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 100 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8fec1807ac4b",
    "issue": "Замена жесткого диска",
    "workName": "Замена жесткого диска",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "HP Моноблок 24-f-113ur"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-68280fbf1a6f",
    "issue": "Замена жесткого диска",
    "workName": "Замена жесткого диска",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "xbox one"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 800 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-105dedd474d1",
    "issue": "Замена жесткого диска",
    "workName": "Замена жесткого диска",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Ноутбук"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 500.0,
    "maxPrice": 3600.0,
    "medianPrice": 1500.0,
    "sampleCount": 29,
    "recentCount": 3,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 1 000 ₽ до 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-00c10b29a340",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 400 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-aa04d4e291f6",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 6S"
    ],
    "fixedPrice": 800.0,
    "minPrice": 800.0,
    "maxPrice": 800.0,
    "medianPrice": 800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 800 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2beabaa1c1ea",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Oppo A96"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-edcb6b044c26",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 10"
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 300 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6874973d1c7d",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 10 pro plus"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f504216ded4f",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme c55"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-300030c31070",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme c63"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0070c407b188",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi T9"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b73d02ff8920",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A035"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-25e83ac0db80",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A50"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-906dfe49f78f",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 3"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7ed238a0947e",
    "issue": "Замена кнопки",
    "workName": "Замена кнопки",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Процессор гитарный",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 300.0,
    "maxPrice": 3400.0,
    "medianPrice": 1200.0,
    "sampleCount": 29,
    "recentCount": 7,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 200 ₽, за последние 180 дней — 1 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-40f7bb37c8c1",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 1560.0,
    "minPrice": 1500.0,
    "maxPrice": 2300.0,
    "medianPrice": 1560.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7a3a7d921ca5",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8886f20c2d38",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f78cbfcc2fad",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 5000.0,
    "medianPrice": 3250.0,
    "sampleCount": 2,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 5 000 ₽, за последние 180 дней — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9ca7a4eca1ed",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 3200.0,
    "minPrice": 3200.0,
    "maxPrice": 3200.0,
    "medianPrice": 3200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-062a4ecc0cc3",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro Max"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7a329aac90a7",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone xs"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e18a72cc0cbc",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme c61"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e37e23609b04",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Realme Note 60"
    ],
    "fixedPrice": 700.0,
    "minPrice": 700.0,
    "maxPrice": 700.0,
    "medianPrice": 700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 700 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8e6574deabac",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A125"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-00c55b246c2a",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a15"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-717f2dacec02",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A155"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-46b75bb36052",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a32"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8e76eb434b84",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a52"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-112620fe0d0d",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung M215"
    ],
    "fixedPrice": 800.0,
    "minPrice": 800.0,
    "maxPrice": 800.0,
    "medianPrice": 800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 800 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1614e45b3a26",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 13"
    ],
    "fixedPrice": 1150.0,
    "minPrice": 1150.0,
    "maxPrice": 1150.0,
    "medianPrice": 1150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 150 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dc51e2773a8b",
    "issue": "Замена динамика",
    "workName": "Замена динамика",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Колонка",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 700.0,
    "maxPrice": 5000.0,
    "medianPrice": 1500.0,
    "sampleCount": 28,
    "recentCount": 7,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 700 ₽ до 3 250 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1656d902b278",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Apple IPad"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a9f66a90b426",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-863f8fcdabe1",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 13 pro max"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cf526aaa67e7",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f18434200ee9",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 16 Pro Max"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-cb9434ed81a7",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Watch S11"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1cba24027367",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Watch SE"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d7ac044d82dc",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei P60"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4d9d53b34b2e",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Redmi Note 12"
    ],
    "fixedPrice": 5000.0,
    "minPrice": 5000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a51db530023b",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A31"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-adc21e759861",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 Ultra"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d8cb70a80232",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S8"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-069028bcafce",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Realme gt neo 5"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1e30f3340b9b",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi redmi note 12 4g"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1378c7332ed1",
    "issue": "Переклейка стекла",
    "workName": "Переклейка стекла",
    "aliases": [],
    "deviceTypes": [
      "Планшет",
      "Смартфон",
      "Часы"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2000.0,
    "minPrice": 500.0,
    "maxPrice": 5000.0,
    "medianPrice": 2000.0,
    "sampleCount": 28,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 500 ₽ до 5 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a72b7074321e",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A125"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 800.0,
    "maxPrice": 1500.0,
    "medianPrice": 1200.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9b2a69af3f65",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 2975.0,
    "minPrice": 2950.0,
    "maxPrice": 3000.0,
    "medianPrice": 2975.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 975 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d3312643c13f",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ce491e1507f8",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 14 Pro"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-db3f4c4f2d68",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c2580e91efc7",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor Play"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-13c0bb6e7928",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8c"
    ],
    "fixedPrice": 2200.0,
    "minPrice": 2200.0,
    "maxPrice": 2200.0,
    "medianPrice": 2200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 200 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-bea47317bfd5",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "S21 FE Samsung"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d79cb7c61b41",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung G996B"
    ],
    "fixedPrice": 750.0,
    "minPrice": 750.0,
    "maxPrice": 750.0,
    "medianPrice": 750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 750 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-40cc21d87519",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A51"
    ],
    "fixedPrice": 1650.0,
    "minPrice": 1650.0,
    "maxPrice": 1650.0,
    "medianPrice": 1650.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ce993edd7293",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A52"
    ],
    "fixedPrice": 1650.0,
    "minPrice": 1650.0,
    "maxPrice": 1650.0,
    "medianPrice": 1650.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7d2a390b28f4",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A54"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-97443ce2728c",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redme Note 13 4G"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f0dbf924a5f7",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 10 Pro 4G"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c8c871eb5dcc",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13 4G"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-301f1f4ed97f",
    "issue": "Замена микрофона",
    "workName": "Замена микрофона",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 600.0,
    "maxPrice": 3500.0,
    "medianPrice": 1500.0,
    "sampleCount": 27,
    "recentCount": 5,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 750 ₽ до 3 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-aa2414699a46",
    "issue": "Замена 3d аналога",
    "workName": "Замена 3d аналога",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Sony PlayStation 4"
    ],
    "fixedPrice": 1200.0,
    "minPrice": 1200.0,
    "maxPrice": 1200.0,
    "medianPrice": 1200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-e75bbd59b2a1",
    "issue": "Замена 3d аналога",
    "workName": "Замена 3d аналога",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox Series X"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 700 ₽, по всем моделям — 1 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-c67b9680a4a6",
    "issue": "Замена 3d аналога",
    "workName": "Замена 3d аналога",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Игровая приставка",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1275.0,
    "minPrice": 900.0,
    "maxPrice": 4300.0,
    "medianPrice": 1200.0,
    "sampleCount": 25,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 1 200 ₽ до 1 700 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-55105d67e5d1",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1000.0,
    "maxPrice": 2000.0,
    "medianPrice": 1500.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b4b45e93d3bd",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 2900.0,
    "maxPrice": 3600.0,
    "medianPrice": 3250.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 250 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fd39797aa7ea",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 15 Pro Max"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1500.0,
    "maxPrice": 2000.0,
    "medianPrice": 1750.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e9dee66f6b54",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 13 Pro Max"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-17684d6638b3",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-96de6d233fc1",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone SE"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dbf6ba01ceeb",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XR"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-08bdbf3bfcf2",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "huawei mrd-lx1f"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-08e678b99348",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S21"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1be7690411aa",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S23 FE"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d87e05f2349d",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi m3"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ca9dfaf3438b",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi POCO M7"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8e43fcf82d25",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 12 4g"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b88296913430",
    "issue": "Чистка от влаги",
    "workName": "Чистка от влаги",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2500.0,
    "minPrice": 200.0,
    "maxPrice": 3600.0,
    "medianPrice": 2000.0,
    "sampleCount": 22,
    "recentCount": 5,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 500 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-96d285483d68",
    "issue": "Замена жидкого металла и жидких термопрокладок",
    "workName": "Замена жидкого металла и жидких термопрокладок",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5"
    ],
    "fixedPrice": 5000.0,
    "minPrice": 5000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a2404dde78c2",
    "issue": "Замена жидкого металла и жидких термопрокладок",
    "workName": "Замена жидкого металла и жидких термопрокладок",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5 slim"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 5 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ed7a75f9dd76",
    "issue": "Замена жидкого металла и жидких термопрокладок",
    "workName": "Замена жидкого металла и жидких термопрокладок",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 5000.0,
    "minPrice": 1000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 19,
    "recentCount": 6,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 2 000 ₽ до 5 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-346d689f170a",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro"
    ],
    "fixedPrice": 4250.0,
    "minPrice": 4000.0,
    "maxPrice": 4500.0,
    "medianPrice": 4250.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 250 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-0b1c241e11fa",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 11"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-dbedd4bbc0d5",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 3200.0,
    "minPrice": 3200.0,
    "maxPrice": 3200.0,
    "medianPrice": 3200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 200 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-fabc1b8e2fb7",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 mini"
    ],
    "fixedPrice": 3500.0,
    "minPrice": 3500.0,
    "maxPrice": 3500.0,
    "medianPrice": 3500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 500 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-3c94ecc33dbf",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-73b5911e1dcc",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-5867b7a6c4e8",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone se"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-b31c54a448ec",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Infinix hot 40i"
    ],
    "fixedPrice": 1700.0,
    "minPrice": 1700.0,
    "maxPrice": 1700.0,
    "medianPrice": 1700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-6a29bcf24bf4",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "IPhone 13 Pro Max"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-d43ccbda56b4",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a22"
    ],
    "fixedPrice": 1400.0,
    "minPrice": 1400.0,
    "maxPrice": 1400.0,
    "medianPrice": 1400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 400 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-01ed0e97b605",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung s21 ultra"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-0cc1142ab84d",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13 lite"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-56c67b0eaee6",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 10C"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-4fbcb4debec5",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi Note 13 4G"
    ],
    "fixedPrice": 2800.0,
    "minPrice": 2800.0,
    "maxPrice": 2800.0,
    "medianPrice": 2800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 800 ₽, по всем моделям — 2 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-5b3eff623942",
    "issue": "Замена камеры",
    "workName": "Замена камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3000.0,
    "minPrice": 750.0,
    "maxPrice": 4500.0,
    "medianPrice": 2100.0,
    "sampleCount": 18,
    "recentCount": 8,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 550 ₽, за последние 180 дней — 3 100 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-9339627cb03a",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A55"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1500.0,
    "maxPrice": 2000.0,
    "medianPrice": 1750.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-d4cd6243d0e4",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-8ec48d34b336",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2850.0,
    "maxPrice": 2850.0,
    "medianPrice": 2850.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-8bef13980f9e",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 16 Pro Max"
    ],
    "fixedPrice": 5400.0,
    "minPrice": 5400.0,
    "maxPrice": 5400.0,
    "medianPrice": 5400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 400 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-075048f7efaf",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 8 plus"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-ff60bcd49e86",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone XR"
    ],
    "fixedPrice": 1900.0,
    "minPrice": 1900.0,
    "maxPrice": 1900.0,
    "medianPrice": 1900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 900 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-976545d0a299",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor X8"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-3f7a1feff665",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei Pura 70"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-dae61e5c527c",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a34"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-27b61ac28657",
    "issue": "Замена стекла камеры",
    "workName": "Замена стекла камеры",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2850.0,
    "minPrice": 500.0,
    "maxPrice": 5400.0,
    "medianPrice": 1500.0,
    "sampleCount": 18,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 500 ₽, за последние 180 дней — 2 850 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Камеры"
  },
  {
    "id": "price-908408cb666e",
    "issue": "Восстановление после влаги",
    "workName": "Восстановление после влаги",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13"
    ],
    "fixedPrice": 2850.0,
    "minPrice": 2000.0,
    "maxPrice": 3700.0,
    "medianPrice": 2850.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 850 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5e91d0085b6e",
    "issue": "Восстановление после влаги",
    "workName": "Восстановление после влаги",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Asus E1504F"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-729e6307ee8e",
    "issue": "Восстановление после влаги",
    "workName": "Восстановление после влаги",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Huawei nova y70"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c3b8245aeb50",
    "issue": "Восстановление после влаги",
    "workName": "Восстановление после влаги",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 8"
    ],
    "fixedPrice": 1750.0,
    "minPrice": 1750.0,
    "maxPrice": 1750.0,
    "medianPrice": 1750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-f78f9a174206",
    "issue": "Восстановление после влаги",
    "workName": "Восстановление после влаги",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S21 Ultra"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-158d5ef1ffca",
    "issue": "Восстановление после влаги",
    "workName": "Восстановление после влаги",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3000.0,
    "minPrice": 1000.0,
    "maxPrice": 3700.0,
    "medianPrice": 2000.0,
    "sampleCount": 16,
    "recentCount": 5,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 2 000 ₽, за последние 180 дней — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-14947993fb9d",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 11 Pro"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-f9f66fa3b553",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 mini"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-4cc8610111e4",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme 10"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-32184ea34eaa",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "realme c63"
    ],
    "fixedPrice": 1300.0,
    "minPrice": 1300.0,
    "maxPrice": 1300.0,
    "medianPrice": 1300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 300 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-948131d0998c",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 11 Lite"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e0778dd094b4",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaomi poco m3"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 500 ₽, по всем моделям — 1 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-000cb2892970",
    "issue": "Проклейка дисплейного модуля",
    "workName": "Проклейка дисплейного модуля",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1000.0,
    "minPrice": 500.0,
    "maxPrice": 1300.0,
    "medianPrice": 1000.0,
    "sampleCount": 16,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 500 ₽ до 1 300 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-0566309b9c86",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12"
    ],
    "fixedPrice": 5500.0,
    "minPrice": 3900.0,
    "maxPrice": 5500.0,
    "medianPrice": 4000.0,
    "sampleCount": 3,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена изменилась со временем: раньше медиана 3 950 ₽, за последние 180 дней — 5 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b690dd513116",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 12 Pro"
    ],
    "fixedPrice": 3050.0,
    "minPrice": 2900.0,
    "maxPrice": 3500.0,
    "medianPrice": 3200.0,
    "sampleCount": 3,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 3 500 ₽, за последние 180 дней — 3 050 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4f1662a25c61",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 2550.0,
    "minPrice": 2550.0,
    "maxPrice": 2550.0,
    "medianPrice": 2550.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 550 ₽, по всем моделям — 3 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e0840652f80e",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 13"
    ],
    "fixedPrice": 3800.0,
    "minPrice": 3800.0,
    "maxPrice": 3800.0,
    "medianPrice": 3800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-3b9e9b2a2838",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 mini"
    ],
    "fixedPrice": 3800.0,
    "minPrice": 3800.0,
    "maxPrice": 3800.0,
    "medianPrice": 3800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6b3ed8aa6603",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro"
    ],
    "fixedPrice": 4500.0,
    "minPrice": 4500.0,
    "maxPrice": 4500.0,
    "medianPrice": 4500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-779bcb18233e",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 14"
    ],
    "fixedPrice": 4400.0,
    "minPrice": 4400.0,
    "maxPrice": 4400.0,
    "medianPrice": 4400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-937d85aa939e",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro Max"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 700 ₽, по всем моделям — 3 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-30e692168751",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15"
    ],
    "fixedPrice": 3400.0,
    "minPrice": 3400.0,
    "maxPrice": 3400.0,
    "medianPrice": 3400.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-12c0c8c82468",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple Iphone 15 Pro Max"
    ],
    "fixedPrice": 4700.0,
    "minPrice": 4700.0,
    "maxPrice": 4700.0,
    "medianPrice": 4700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 700 ₽, по всем моделям — 3 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c24ef1c9101b",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone X"
    ],
    "fixedPrice": 1800.0,
    "minPrice": 1800.0,
    "maxPrice": 1800.0,
    "medianPrice": 1800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 800 ₽, по всем моделям — 3 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-61d5980add45",
    "issue": "Замена корпуса",
    "workName": "Замена корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3850.0,
    "minPrice": 1800.0,
    "maxPrice": 5500.0,
    "medianPrice": 3800.0,
    "sampleCount": 15,
    "recentCount": 4,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 1 800 ₽ до 4 700 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-83166cd43547",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 13 Pro Max"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4e8f6e46caac",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "Doogee S59"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-2d5dcd891b7b",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung s24"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-c73a7c4eaedd",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung s24 ultra"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0a9d94bb6deb",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S25 Ultra"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9f9d58b0490c",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi A3"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 2 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-35773c6ed519",
    "issue": "Перенос данных",
    "workName": "Перенос данных",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2500.0,
    "minPrice": 1000.0,
    "maxPrice": 4000.0,
    "medianPrice": 2000.0,
    "sampleCount": 13,
    "recentCount": 3,
    "confidence": "high",
    "reason": "Цена изменилась со временем: раньше медиана 1 750 ₽, за последние 180 дней — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-561c691d4788",
    "issue": "Установка программного обеспечения",
    "workName": "Установка программного обеспечения",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Asus X540L"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-41641be43e64",
    "issue": "Установка программного обеспечения",
    "workName": "Установка программного обеспечения",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Игровая приставка",
      "Ноутбук"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1000.0,
    "maxPrice": 2500.0,
    "medianPrice": 1500.0,
    "sampleCount": 11,
    "recentCount": 4,
    "confidence": "high",
    "reason": "Влияет состав заказа: отдельно — 1 500 ₽, вместе с другими работами — 1 250 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-dc402a3665ca",
    "issue": "Восстановление разъема HDMI",
    "workName": "Восстановление разъема HDMI",
    "aliases": [
      "Замена разъёма",
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      "Sony PlayStation 5 slim"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 4 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-3865b42c9df7",
    "issue": "Восстановление разъема HDMI",
    "workName": "Восстановление разъема HDMI",
    "aliases": [
      "Замена разъёма",
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox Serias S"
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-2ec3f3370986",
    "issue": "Восстановление разъема HDMI",
    "workName": "Восстановление разъема HDMI",
    "aliases": [
      "Замена разъёма",
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 4000.0,
    "minPrice": 2500.0,
    "maxPrice": 5000.0,
    "medianPrice": 4000.0,
    "sampleCount": 10,
    "recentCount": 5,
    "confidence": "high",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 3 000 ₽ до 4 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-4368ab8b0d23",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A145"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-6961ba6bc35b",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A155"
    ],
    "fixedPrice": 2000.0,
    "minPrice": 2000.0,
    "maxPrice": 2000.0,
    "medianPrice": 2000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-a05d35cc46ab",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "samsung Galaxy a315"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 900 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-caf21359353e",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A32"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-843362fb1375",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A40"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9c7f4c7aa672",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A54"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-01307e2d2fe7",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S10e"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8b854bc249e8",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi note 10"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fe0e22d57fe3",
    "issue": "Восстановление коннектора на плате",
    "workName": "Восстановление коннектора на плате",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1000.0,
    "maxPrice": 3000.0,
    "medianPrice": 1500.0,
    "sampleCount": 9,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 1 000 ₽ до 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ff72030a21c4",
    "issue": "Замена клавиатуры",
    "workName": "Замена клавиатуры",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Acer N19C1"
    ],
    "fixedPrice": 2050.0,
    "minPrice": 2050.0,
    "maxPrice": 2050.0,
    "medianPrice": 2050.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 050 ₽, по всем моделям — 2 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-15adf6da829f",
    "issue": "Замена клавиатуры",
    "workName": "Замена клавиатуры",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Asus K712EA"
    ],
    "fixedPrice": 4200.0,
    "minPrice": 4200.0,
    "maxPrice": 4200.0,
    "medianPrice": 4200.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 200 ₽, по всем моделям — 2 800 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1943b49d27be",
    "issue": "Замена клавиатуры",
    "workName": "Замена клавиатуры",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Honor Hanter 700"
    ],
    "fixedPrice": 3250.0,
    "minPrice": 3250.0,
    "maxPrice": 3250.0,
    "medianPrice": 3250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fe02f7027a97",
    "issue": "Замена клавиатуры",
    "workName": "Замена клавиатуры",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "HP 15-ep037ur"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9e8c12a2c4c4",
    "issue": "Замена клавиатуры",
    "workName": "Замена клавиатуры",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Lenovo Legion 5/15IAH7H"
    ],
    "fixedPrice": 3100.0,
    "minPrice": 3100.0,
    "maxPrice": 3100.0,
    "medianPrice": 3100.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4eb74b421a8b",
    "issue": "Замена клавиатуры",
    "workName": "Замена клавиатуры",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Ноутбук"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3725.0,
    "minPrice": 1200.0,
    "maxPrice": 4200.0,
    "medianPrice": 2800.0,
    "sampleCount": 8,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 275 ₽, за последние 180 дней — 3 725 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-4af889cd9672",
    "issue": "Восстановление корпуса",
    "workName": "Восстановление корпуса",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 17 Pro Max"
    ],
    "fixedPrice": 10000.0,
    "minPrice": 10000.0,
    "maxPrice": 10000.0,
    "medianPrice": 10000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 10 000 ₽, по всем моделям — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0ddaa9a3563e",
    "issue": "Восстановление корпуса",
    "workName": "Восстановление корпуса",
    "aliases": [],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Huawei MatePad 11.5"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5ca230f0b3dd",
    "issue": "Восстановление корпуса",
    "workName": "Восстановление корпуса",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "MSI ms-17c6"
    ],
    "fixedPrice": 4250.0,
    "minPrice": 4250.0,
    "maxPrice": 4250.0,
    "medianPrice": 4250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 250 ₽, по всем моделям — 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d59bcc7d35de",
    "issue": "Восстановление корпуса",
    "workName": "Восстановление корпуса",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Ноутбук",
      "Планшет",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2000.0,
    "maxPrice": 10000.0,
    "medianPrice": 2500.0,
    "sampleCount": 7,
    "recentCount": 7,
    "confidence": "medium",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 2 500 ₽ до 10 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-65b0914a0ed8",
    "issue": "Замена материнской платы",
    "workName": "Замена материнской платы",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 3700.0,
    "minPrice": 3700.0,
    "maxPrice": 3700.0,
    "medianPrice": 3700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 700 ₽, по всем моделям — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-e3198b5066e7",
    "issue": "Замена материнской платы",
    "workName": "Замена материнской платы",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "huawei honor 9a"
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 500 ₽, по всем моделям — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-eb91b250d56b",
    "issue": "Замена материнской платы",
    "workName": "Замена материнской платы",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung S22"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-70b9cc2b35f5",
    "issue": "Замена материнской платы",
    "workName": "Замена материнской платы",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Игровая приставка",
      "Ноутбук",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3350.0,
    "minPrice": 800.0,
    "maxPrice": 3700.0,
    "medianPrice": 3000.0,
    "sampleCount": 7,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 2 000 ₽, за последние 180 дней — 3 350 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ac5afab43073",
    "issue": "Восстановление разъема питания",
    "workName": "Восстановление разъема питания",
    "aliases": [
      "Замена разъёма",
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "iphone 13 pro"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 3 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-8678047fd0dd",
    "issue": "Восстановление разъема питания",
    "workName": "Восстановление разъема питания",
    "aliases": [
      "Замена разъёма",
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi 13T"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 1 000 ₽, по всем моделям — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-e1c8cf6d55b4",
    "issue": "Восстановление разъема питания",
    "workName": "Восстановление разъема питания",
    "aliases": [
      "Замена разъёма",
      "Замена разъёма зарядки"
    ],
    "deviceTypes": [
      "Геймпад",
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1000.0,
    "maxPrice": 3000.0,
    "medianPrice": 1500.0,
    "sampleCount": 5,
    "recentCount": 1,
    "confidence": "medium",
    "reason": "Цена изменилась со временем: раньше медиана 1 250 ₽, за последние 180 дней — 1 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Разъёмы"
  },
  {
    "id": "price-c7162a1c9a12",
    "issue": "Замена матрицы",
    "workName": "Замена матрицы",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Apple Macbook Air 13 2020"
    ],
    "fixedPrice": 5800.0,
    "minPrice": 5800.0,
    "maxPrice": 5800.0,
    "medianPrice": 5800.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 800 ₽, по всем моделям — 3 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-680639d5809a",
    "issue": "Замена матрицы",
    "workName": "Замена матрицы",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Игровая приставка",
      "Ноутбук"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3000.0,
    "minPrice": 2050.0,
    "maxPrice": 5800.0,
    "medianPrice": 3000.0,
    "sampleCount": 5,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-8b13f50843fe",
    "issue": "Замена шлейфа с отпечатком",
    "workName": "Замена шлейфа с отпечатком",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      "xiaoimi mi 11 lite"
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1050.0,
    "maxPrice": 1150.0,
    "medianPrice": 1100.0,
    "sampleCount": 2,
    "recentCount": 0,
    "confidence": "low",
    "reason": "После учёта модели остаётся разброс: вероятна индивидуальная корректировка; автоматическую причину по выгрузке установить нельзя.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-490dbfeb7581",
    "issue": "Замена шлейфа с отпечатком",
    "workName": "Замена шлейфа с отпечатком",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy A125"
    ],
    "fixedPrice": 1000.0,
    "minPrice": 1000.0,
    "maxPrice": 1000.0,
    "medianPrice": 1000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-e201280b5ee7",
    "issue": "Замена шлейфа с отпечатком",
    "workName": "Замена шлейфа с отпечатком",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1100.0,
    "minPrice": 1000.0,
    "maxPrice": 1500.0,
    "medianPrice": 1100.0,
    "sampleCount": 4,
    "recentCount": 0,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-32b4ea971320",
    "issue": "Замена DVD привода",
    "workName": "Замена DVD привода",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "XBOX 360"
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2900.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-7fbde09b74b9",
    "issue": "Замена DVD привода",
    "workName": "Замена DVD привода",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      "Xbox One 1540"
    ],
    "fixedPrice": 2750.0,
    "minPrice": 2750.0,
    "maxPrice": 2750.0,
    "medianPrice": 2750.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-60c37084de08",
    "issue": "Замена DVD привода",
    "workName": "Замена DVD привода",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2900.0,
    "minPrice": 2750.0,
    "maxPrice": 2900.0,
    "medianPrice": 2900.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-327ccae7fc42",
    "issue": "Замена стика",
    "workName": "Замена стика",
    "aliases": [
      "Дрейф стика",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 900.0,
    "minPrice": 700.0,
    "maxPrice": 4640.0,
    "medianPrice": 900.0,
    "sampleCount": 3,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "3D-аналоги"
  },
  {
    "id": "price-f4de2eb1c258",
    "issue": "Замена тачскрина",
    "workName": "Замена тачскрина",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone A2197"
    ],
    "fixedPrice": 2250.0,
    "minPrice": 2250.0,
    "maxPrice": 2250.0,
    "medianPrice": 2250.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-7d369056ebe1",
    "issue": "Замена тачскрина",
    "workName": "Замена тачскрина",
    "aliases": [],
    "deviceTypes": [
      "Планшет"
    ],
    "modelPatterns": [
      "Apple iPhone А2696"
    ],
    "fixedPrice": 5200.0,
    "minPrice": 5200.0,
    "maxPrice": 5200.0,
    "medianPrice": 5200.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 200 ₽, по всем моделям — 2 250 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3dd927cc0572",
    "issue": "Замена тачскрина",
    "workName": "Замена тачскрина",
    "aliases": [],
    "deviceTypes": [
      "Планшет",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2250.0,
    "minPrice": 1000.0,
    "maxPrice": 5200.0,
    "medianPrice": 2250.0,
    "sampleCount": 3,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 2 250 ₽ до 5 200 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-e0166a68eb9b",
    "issue": "Чистка и замена жидкого металла",
    "workName": "Чистка и замена жидкого металла",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 5000.0,
    "medianPrice": 4000.0,
    "sampleCount": 3,
    "recentCount": 3,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-9ebde39467ed",
    "issue": "Замена кулера",
    "workName": "Замена кулера",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      "Honor Hanter 700"
    ],
    "fixedPrice": 250.0,
    "minPrice": 250.0,
    "maxPrice": 250.0,
    "medianPrice": 250.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 250 ₽, по всем моделям — 1 375 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b136d44347b3",
    "issue": "Замена кулера",
    "workName": "Замена кулера",
    "aliases": [],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      "HP ProBook 430 G4"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 2 500 ₽, по всем моделям — 1 375 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-d3e005b5a843",
    "issue": "Замена кулера",
    "workName": "Замена кулера",
    "aliases": [],
    "deviceTypes": [
      "Другое",
      "Ноутбук"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1375.0,
    "minPrice": 250.0,
    "maxPrice": 2500.0,
    "medianPrice": 1375.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Основная причина разброса — модель: медианы работы по моделям от 250 ₽ до 2 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-225ae10eb149",
    "issue": "Замена шлейфа кнопок",
    "workName": "Замена шлейфа кнопок",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 15 Pro Max"
    ],
    "fixedPrice": 4800.0,
    "minPrice": 4800.0,
    "maxPrice": 4800.0,
    "medianPrice": 4800.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 4 800 ₽, по всем моделям — 3 400 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-ad4e3467dbce",
    "issue": "Замена шлейфа кнопок",
    "workName": "Замена шлейфа кнопок",
    "aliases": [],
    "deviceTypes": [
      "Геймпад",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3400.0,
    "minPrice": 2000.0,
    "maxPrice": 4800.0,
    "medianPrice": 3400.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Шлейфы"
  },
  {
    "id": "price-fa90eaacde19",
    "issue": "Ремонт материнской платы",
    "workName": "Ремонт материнской платы",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 17 Pro Max"
    ],
    "fixedPrice": 5000.0,
    "minPrice": 5000.0,
    "maxPrice": 5000.0,
    "medianPrice": 5000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 5 000 ₽, по всем моделям — 8 000 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-ab13ecc88ed8",
    "issue": "Ремонт материнской платы",
    "workName": "Ремонт материнской платы",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка",
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 8000.0,
    "minPrice": 5000.0,
    "maxPrice": 11000.0,
    "medianPrice": 8000.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-5d482e152bf6",
    "issue": "Ремонт смартфона",
    "workName": "Ремонт смартфона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 6000.0,
    "minPrice": 6000.0,
    "maxPrice": 6000.0,
    "medianPrice": 6000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Модель влияет на стоимость работы: здесь медиана 6 000 ₽, по всем моделям — 3 500 ₽.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0cae92947482",
    "issue": "Ремонт смартфона",
    "workName": "Ремонт смартфона",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3500.0,
    "minPrice": 1000.0,
    "maxPrice": 6000.0,
    "medianPrice": 3500.0,
    "sampleCount": 2,
    "recentCount": 2,
    "confidence": "medium",
    "reason": "Разброс не объяснён одним признаком в выгрузке; используйте правила конкретных моделей или ручную цену.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-b78e20df4f67",
    "issue": "Восстановление Face id",
    "workName": "Восстановление Face id",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 11"
    ],
    "fixedPrice": 3850.0,
    "minPrice": 3850.0,
    "maxPrice": 3850.0,
    "medianPrice": 3850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-366428fb8048",
    "issue": "Восстановление Face id",
    "workName": "Восстановление Face id",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3850.0,
    "minPrice": 3850.0,
    "maxPrice": 3850.0,
    "medianPrice": 3850.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0bdbcbb43549",
    "issue": "Замена жесткого диска, на SSD.",
    "workName": "Замена жесткого диска, на SSD.",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Apple iPhone 14 Pro"
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-06081a7fa453",
    "issue": "Замена жесткого диска, на SSD.",
    "workName": "Замена жесткого диска, на SSD.",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2700.0,
    "minPrice": 2700.0,
    "maxPrice": 2700.0,
    "medianPrice": 2700.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-fb603f1e3f49",
    "issue": "Замена контроллера питания",
    "workName": "Замена контроллера питания",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Honor 200 Lite"
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-009cd22b910d",
    "issue": "Замена контроллера питания",
    "workName": "Замена контроллера питания",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-603c8cbd0040",
    "issue": "Замена лазерной головки",
    "workName": "Замена лазерной головки",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2150.0,
    "minPrice": 2150.0,
    "maxPrice": 2150.0,
    "medianPrice": 2150.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-54819632d9ae",
    "issue": "Замена межплатной мембраны",
    "workName": "Замена межплатной мембраны",
    "aliases": [],
    "deviceTypes": [
      "Геймпад"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1f1ad1d7d9b5",
    "issue": "Замена подсветки",
    "workName": "Замена подсветки",
    "aliases": [],
    "deviceTypes": [
      "Телевизор"
    ],
    "modelPatterns": [
      "Supra 55LU1210"
    ],
    "fixedPrice": 3700.0,
    "minPrice": 3700.0,
    "maxPrice": 3700.0,
    "medianPrice": 3700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-91a13cab17d8",
    "issue": "Замена подсветки",
    "workName": "Замена подсветки",
    "aliases": [],
    "deviceTypes": [
      "Телевизор"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3700.0,
    "minPrice": 3700.0,
    "maxPrice": 3700.0,
    "medianPrice": 3700.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-0ec1f1fd2e34",
    "issue": "Произведена диагностика и вскрытие устройства. Выявлено, вздутие аккумулятора в следствии заводского брака устройства.",
    "workName": "Произведена диагностика и вскрытие устройства. Выявлено, вздутие аккумулятора в следствии заводского брака устройства.",
    "aliases": [
      "Диагностика устройства",
      "Дрейф стика",
      "Замена АКБ",
      "Замена батареи",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Xiaomi Redmi 13C"
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-756bc29552a9",
    "issue": "Произведена диагностика и вскрытие устройства. Выявлено, вздутие аккумулятора в следствии заводского брака устройства.",
    "workName": "Произведена диагностика и вскрытие устройства. Выявлено, вздутие аккумулятора в следствии заводского брака устройства.",
    "aliases": [
      "Диагностика устройства",
      "Дрейф стика",
      "Замена АКБ",
      "Замена батареи",
      "Замена потенциометров стика"
    ],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 500.0,
    "minPrice": 500.0,
    "maxPrice": 500.0,
    "medianPrice": 500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Аккумуляторы"
  },
  {
    "id": "price-0b68d380ac31",
    "issue": "Ремонт (Переклейка дисплейного модуля)",
    "workName": "Ремонт (Переклейка дисплейного модуля)",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 1500.0,
    "minPrice": 1500.0,
    "maxPrice": 1500.0,
    "medianPrice": 1500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-6d70eae26385",
    "issue": "Ремонт (Переклейка дисплея и задней крышки)",
    "workName": "Ремонт (Переклейка дисплея и задней крышки)",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      "Samsung Galaxy a52"
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-2b5aabe6822f",
    "issue": "Ремонт (Переклейка дисплея и задней крышки)",
    "workName": "Ремонт (Переклейка дисплея и задней крышки)",
    "aliases": [],
    "deviceTypes": [
      "Смартфон"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 2500.0,
    "minPrice": 2500.0,
    "maxPrice": 2500.0,
    "medianPrice": 2500.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20,
    "partCategory": "Дисплеи"
  },
  {
    "id": "price-3b4b51e86156",
    "issue": "Ремонт Bluetooth",
    "workName": "Ремонт Bluetooth",
    "aliases": [],
    "deviceTypes": [
      "Игровая приставка"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 3000.0,
    "minPrice": 3000.0,
    "maxPrice": 3000.0,
    "medianPrice": 3000.0,
    "sampleCount": 1,
    "recentCount": 1,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-efd83b90c132",
    "issue": "Сборка ПК",
    "workName": "Сборка ПК",
    "aliases": [],
    "deviceTypes": [
      "Ноутбук"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 4000.0,
    "minPrice": 4000.0,
    "maxPrice": 4000.0,
    "medianPrice": 4000.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  },
  {
    "id": "price-1399857eac17",
    "issue": "Чистка от пыли (Чистка динамика)",
    "workName": "Чистка от пыли (Чистка динамика)",
    "aliases": [
      "Чистка",
      "Чистка и обслуживание"
    ],
    "deviceTypes": [
      "Другое"
    ],
    "modelPatterns": [
      ""
    ],
    "fixedPrice": 300.0,
    "minPrice": 300.0,
    "maxPrice": 300.0,
    "medianPrice": 300.0,
    "sampleCount": 1,
    "recentCount": 0,
    "confidence": "low",
    "reason": "Цена стабильна во всех подходящих заказах.",
    "enabled": true,
    "warrantyMonths": 1,
    "salaryPercent": 20
  }
]
