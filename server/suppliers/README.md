# Public supplier integration

Only read-only public GET searches are implemented. No account cookies, credentials, cart writes, checkout submissions, or payments are used.

**Изменение 18 декабря 2026 года.** Этот абзац описывает исходный публичный режим. В серверной версии добавлен отдельный режим кабинета Smart48. Поиск остаётся операцией чтения. Единственный POST к Smart48 используется для входа. Заказы, корзина магазина, уведомления, оформление и оплата не автоматизированы. Путь пользователя и порядок настройки описаны ниже.

`GET /api/suppliers?q=<model>&supplier=all|smart48|liberti&component=<serviceId>&detail=<optional text>` returns the normalized model, public offers, a capture time, per-provider errors, and pagination metadata. Display searches add the Russian word for display before pagination. `searchQuery` records the actual supplier query; each offer carries that value in `query` for later server verification.

English and Russian colour tokens in `detail` are retained as `detailQuery` but omitted from the supplier query, so a `green` filter does not hide a product named «зелёный». The client compares these synonyms against the returned names. Other detail text contributes to `detailSearchQuery`. Component IDs and iPhone/Samsung explicit model variants are checked; a broad result cannot silently substitute a different component, Pro/Mini/A52s/Ultra, or an explicitly incompatible 4G/5G version. Supplier quality descriptions remain claims in product names, not a guarantee of authenticity.

Interactive previews check one page with a 4.5-second timeout per page. The nightly refresh checks up to three pages per query and allows 12 seconds per page. The full search checks up to 20 pages on demand. Requests are limited to 3 MB. The memory cache coalesces simultaneous requests and the SQLite snapshots keep results available across restarts. `completeSearch` refers to the pages for one query.

Smart-48 uses its observed OpenCart search route `https://smart-48.ru/index.php?route=product/search&search=...`, including `page` for pagination. Price is the public displayed price. Availability text is preserved; colored quantity markers are **not** interpreted as an exact stock count. Exact stock remains null.

Liberti uses `https://liberti.ru/search/?q=...` with the `PAGEN_2` parameter and the site's public Lipetsk location preference. When the response confirms Lipetsk, the parser uses its labelled wholesale price and retains regional stock. If the selection is unavailable, it uses the labelled retail price and omits the Lipetsk designation. Smart-48 publishes retail prices to visitors.

The server's `remobile-supplier-refresh.timer` runs at 03:00 Moscow time. It prioritizes active order models and recently searched models, up to 24 model and repair-type pairs per run. Cached previews show the time of their last check. A live check is available from the repair price screen, and adding a supplier offer to procurement requires revalidation.

Supplier identifiers, source URLs, and server-parsed prices are bound together in the quote. `resolvePublicOffer({query,supplierId,offerId})` resolves only a current server search/cache result that explicitly says it is in stock. When adding a part, the workspace must call this resolver and materialize its returned offer. Never persist a client-supplied price as a verified supplier quote.

`orderSupported` is false. A draft consolidated procurement basket can be assembled; the interface must not mark a supplier order sent merely because a draft was saved or exported. Account integration requires a verified supported session/price source, the selected warehouse/city, an agreed order-submit mechanism with idempotency, a provider order ID, and mapped confirmation/rejection statuses. Manager review, stock reservation, and shipment are separate events.

Official references used in research:

- Smart-48 public pricing and discounts: https://smart-48.ru/ceny-i-skidki
- Smart-48 delivery/payment: https://smart-48.ru/dostavka-i-oplata
- Liberti purchasing procedure: https://liberti.ru/about/kak-kupit/
- Liberti price list request: https://liberti.ru/about/zapros-prays-lista/
- Liberti Lipetsk branch: https://liberti.ru/kontakty/lipetsk/

The Smart-48 pure HTML parser was adapted from the existing local repair-desk implementation. The donor checkout is unchanged. Fixtures in tests are synthetic public-format examples and contain no customer records.

## Кабинет Smart48 в серверной версии

1. Адрес поставщика проверен по [контактам Smart Mobile](https://smart-48.ru/kontakty) и фактической форме [входа](https://smart-48.ru/login). В проекте этот поставщик имеет ключ `smart48`. Используется только домен с дефисом. Приложение обращается к HTML магазина. Это зависит от разметки сайта и не предполагает наличие документированного API.
2. Если в службе отсутствуют обе переменные `REMOBILE_SMART48_EMAIL` и `REMOBILE_SMART48_PASSWORD`, действует прежняя публичная витрина. Для кабинета передайте обе через закрытый файл окружения systemd с владельцем root и режимом 0600. Одинаковое подключение требуется у приложения и фонового обновления. В стандартных unit-файлах путь `/etc/remobile/smart48.env`. Пользователь службы получает значения от systemd. Не кладите файл в каталог сайта или репозиторий. При замене перезапустите приложение, фоновое задание прочитает файл при следующем запуске.
3. При первой проверке сервер запрашивает страницу входа, проверяет адрес, форму и сессионную cookie. Затем отправляет поля входа только на фиксированный HTTPS-адрес. Переход после POST проверяется вручную. В каталоге допускаются только два пути поиска на том же источнике. Данные входа, HTML и cookie не выдаются интерфейсу. Одновременные запросы ожидают один вход. На общих серверах доступ к окружению процесса должен быть ограничен.
4. У гостя в HTML есть скрытое сообщение о выходе и ссылка на историю. Поэтому для подтверждения проверяется ссылка на личный кабинет и отсутствие ссылки входа. При пропаже признака сервер отклоняет выдачу, удаляет сессию из памяти и откладывает повторную попытку на пять минут. После неудачного входа проверьте настройки службы. Подмена цен кабинета розничными ценами могла бы изменить расчёт сметы.
5. Снимки SQLite содержат внутреннюю метку источника цены. Для кабинета она учитывает учётную запись. Публичный снимок или снимок другого кабинета не подходит. Идентификаторы предложений кабинета отличаются от публичных. Цена, время проверки и источник указаны в подборе. Снимки доступны до 26 часов, живая выдача в памяти до 30 секунд. Кнопка «Обновить цены» запрашивает свежие данные. При добавлении детали и проверке закупки сервер заново сверяет цену и наличие.
6. В заказе выберите «Выбрать запчасть» или используйте раздел «Прайсы». Укажите модель, вид ремонта и при необходимости качество, рамку, цвет или код. На приёмке свои остатки и предложения поставщиков разделены. Цены ремонта учитывают работу, имеющиеся позиции и применимую доставку. Итог округляется вверх до 500 ₽. Предложение поставщика формирует ожидание и черновик закупки. Остаток увеличивает только фактическое поступление.
7. Поле `supplierProductId` берётся из идентификатора карточки, `productCode` из «код», а отдельный артикул считывается из `product_sku` при его наличии. Если магазин выдаёт только код, он сохраняется в совместимом поле `sku` и показывается как код. Числа в скрытых маркерах не считаются штуками. Значение `null` означает отсутствие точной цифры. «В пути», «Под заказ», отсутствие и непонятный статус не разрешают добавление как доступной детали.
8. Проверка 18 декабря сопоставила один и тот же товар по идентификатору и коду в публичной и авторизованной выдаче. Цена изменилась, точного остатка не было. Оба запроса вернули по 29 строк до фильтрации вариантов модели. С ВМ проверен подбор для iPhone 11, пять предложений после фильтра совместимости. Это контроль конкретного запроса на момент запуска. Полный каталог магазина не копируется.
9. Для регрессии запустите `node scripts/test-smart48-account.mjs` и `node scripts/test-supplier-snapshots.mjs`. Тесты используют синтетическую разметку и проверяют потерю сессии, изменение цены, наличие, область разрешённых адресов, единый вход и срок действия снимков. Не передавайте настройки действующего кабинета при запуске тестов.

## Как владелец видит подтверждение Smart48

Ранее в «Подключениях» выбор текста зависел от наличия настройки кабинета в процессе. С 18 декабря 2026 года состояние определяется результатом проверки цены. Даже если заполнены обе переменные службы, до первого успешного ответа интерфейс не сообщает о подтверждённых ценах.

1. В рабочей базе откройте «Настройки» и найдите строку Smart48 в «Подключениях». Она показывает результат последней проверки, тип цены и время последнего успешного обновления в Москве. Эти данные доступны владельцу. Для каждой цены отдельного товара в подборе по-прежнему действуют её собственные время и источник.
2. Открытие настроек читает только локальную SQLite. Нажмите «Проверить Smart48», если после настройки или смены пароля нужна новая проверка. Сервер ищет iPhone 11 на одной странице каталога Smart48 без данных клиентов, заказов, IMEI и произвольных URL. Запрос не меняет корзину и не отправляет заказ. Поставщик может потребовать вход, для этого используется штатный клиент из пункта 3 предыдущего раздела.
3. «Цены подтверждены» означает, что при последней успешной проверке сервер прочитал хотя бы одну положительную цену у текущего источника. У цены кабинета дополнительно проверены признаки авторизованной страницы. Розничная цена подтверждает только публичную витрину. Один результат не гарантирует наличие нужной детали и полноту каталога. Наличие и цена конкретной запчасти проверяются при подборе и добавлении.
4. «Проверок пока не было» означает, что для этого источника нет записи. Если заполнена только часть настройки, появится «Настройка кабинета не завершена». «Вход не подтверждён» требует проверки доступа к кабинету. «Каталог недоступен» означает ошибку получения или разбора страницы. «Цены не подтверждены» возможно и при пустой контрольной выдаче. «Сведения устарели» появляется через 26 часов с последнего успеха. Время последнего успешного получения остаётся видимым и при последующей ошибке. Проверка не гарантирует, что сессия продолжает действовать после указанного времени.
5. Проверки вручную объединяются при одновременных запросах. В течение следующих 30 секунд приложение возвращает сохранённый результат и предлагает подождать. После ошибки авторизации действует также пауза клиента поставщика. Исправив настройки, перезапустите службу, чтобы она перечитала окружение, и проверьте снова.

### Обновление статуса из службы

Скрипт `scripts/check-smart48.mjs` запускается без аргументов с тем же пользователем, каталогом, базой и источником настроек, что и таймер обновления. Он не использует логин или пароль CRM. Путь `REMOBILE_DB` должен указывать на уже существующую базу. Перед первым запуском проверьте резервную копию и применение миграций, поскольку штатное открытие базы может установить отсутствующие миграции.

Пример для путей из `deploy/remobile-supplier-refresh.service` после установки релиза с поддержкой статуса

```bash
systemd-run --wait --pipe --collect \
  --property=User=remobile --property=Group=remobile \
  --property=WorkingDirectory=/opt/remobile/current \
  --property=EnvironmentFile=/etc/remobile/smart48.env \
  --setenv=REMOBILE_DB=/var/lib/remobile/remobile.sqlite \
  /usr/bin/node scripts/check-smart48.mjs
```

Для публичного режима пропустите строку с файлом кабинета. Скрипт возвращает код 0 при успешной проверке, 1 при неподтверждённой цене или ошибке выполнения, 2 при ошибке выбора базы или лишних аргументах. Для подтверждённого кабинета ожидаются `status=verified` и `channel=account`. Сверьте `lastSuccessAt` и время обновления строки после повторного открытия «Настроек». Даты в JSON передаются в UTC. Запускать скрипт многократно подряд не нужно. Каждый запуск создаёт новый процесс и новую сессию поставщика. Командная строка не должна содержать данные входа.

### Хранение и проверка прав

Миграция `drizzle/0005_supplier_status.sql` добавляет отдельную таблицу `remobile_smart48_status`. Ключ привязан к области снимков публичной витрины или конкретного кабинета. Отдельно записываются итог последней проверки, время проверки и время последнего успешного получения цены. Метаданные сохраняются при перезапуске, не содержат саму цену, модель, текст ошибки, HTML или cookie и не попадают в JSON-выгрузку CRM. Ротация пароля того же кабинета не стирает историю, поэтому после неё необходима новая проверка. Для предыдущих релизов свежесть подключения нельзя вывести из факта настройки, после обновления дождитесь живого поиска или выполните контрольную проверку.

Статус обновляют контрольная проверка, поиск на сервере и таймер актуализации снимков. Чтение снимка и выдача из памяти не продлевают срок подтверждения. Обычный поиск без совместимых позиций не означает сбой поставщика. Если более старый запрос завершается позднее, он не перезаписывает результат новой проверки. Автоматический фоновый поиск формируется по реальным моделям и может отсутствовать в пустой базе.

Владелец читает `GET /api/suppliers/smart48/status` и запускает проверку `POST` на тот же адрес с JSON `{}`. Параметры запроса и содержимое полей не принимаются. Сотрудник без входа получает 401, любой другой вошедший пользователь, включая администратора, получает 403. В ответе только `status`, `channel`, `checkedAt` и `lastSuccessAt`. При ограничении частоты дополнительно есть `retrySeconds`. Внутренний ключ области не передаётся.

Регрессия в изолированной среде выполняется командами `node scripts/test-smart48-status.mjs` и `node scripts/test-staff-ui.mjs`. Первая использует синтетический сетевой транспорт и SQLite в памяти. Вторая использует тестовый Chromium по `BROWSER_PATH`, проверяет отображение статуса владельцу и время в Москве при ширине экрана 1366, 390 и 320 пикселей. Кнопка в тесте перехватывается и не обращается в магазин.

### Потеря связи и защита сведений о входе

1. Если во время входа произошёл сетевой сбой, HTTP 429 или 5xx, сервер помечает каталог как временно недоступный и делает паузу в 30 секунд. Раньше каждый такой случай показывался как неподтверждённый вход. Сообщение могло привести к ненужной замене исправного пароля. Проверенная ранее цена остаётся в истории с исходным временем. При отсутствии сети существующий снимок подходящего источника можно просматривать в пределах срока хранения. Перед добавлением запчасти всё равно проводится живая проверка.
2. При переходе с поиска на страницу входа, HTTP 401 или 403 и потере признаков личного кабинета локальная сессия поставщика сбрасывается. Раньше при некоторых перенаправлениях старые cookie могли использоваться снова. После сброса есть пятиминутная пауза. Обращения во время ожидания не продлевают её и не подменяют время проверки новой отметкой. Следующая попытка по истечении интервала заново проходит вход.
3. После неподтверждённого входа процесс не использует цены из памяти до восстановления доступа. Снимки не выдаются при неполной настройке кабинета и последней зарегистрированной ошибке входа. Повреждённая или датированная будущим запись кэша пропускается. При недоступной цене добавление запчасти требует повторной проверки. Переход на другую витрину без согласования не выполняется.
4. Владелец получает технический результат проверки на выделенном маршруте. Обычный поиск нужен и приёмщику, и мастеру, и администратору. Для подтверждённого предложения они видят рабочую закупочную цену в копейках, название её источника, наличие и время проверки товара. При отсутствии точного числа `stock` остаётся `null`. При ошибке вместо причин входа, внутренних сроков ожидания и метаданных кабинета возвращается общее сообщение о невозможности проверить предложения. Преобразование ответа не меняет общий кэш или результаты владельца.
5. Проверки `node scripts/test-smart48-account.mjs`, `node scripts/test-smart48-status.mjs` и `node scripts/test-supplier-snapshots.mjs` используют синтетические данные. Они воспроизводят потерю связи, HTTP 503, переход к форме входа, 401 и 403, повторное подключение, отказ от устаревшей цены, доступ трёх ролей к обычной выдаче и закрытый статус владельца. Тестовые сеансы не используют действующий кабинет.
