import {keyboardVariants,oneEdit} from './device-model.js';

// The only text a caller can insert is the label. Synonyms, abbreviations and
// device names are lookup keys, never diagnoses, repair jobs or order data.
function words(value){
  return value.toLowerCase().replace(/ё/g,'е')
    .replace(/wi[\s-]*fi/g,'wifi').replace(/вай[\s-]*фай/g,'вайфай')
    .replace(/blue[\s-]*tooth/g,'bluetooth').replace(/type[\s-]*c/g,'typec')
    .replace(/(^|\s)н[/. ]?(вкл|в|з|р)(?=\s|\.|$)/g,(_,gap,key)=>gap+({вкл:'не вкл',в:'не вкл',з:'не зар',р:'не раб'})[key])
    .match(/[\p{L}\d]+/gu)||[];
}
function symptom(label,aliases=''){
  return {label,terms:words(label),aliases:words(aliases)};
}

const power=symptom('Не включается','невкл невключается не запускается стартует реагирует питание нет реакции мертвый');
const charge=symptom('Не заряжается','незаряжается нет зарядки зарядка не идет берет ток питание');
const battery=symptom('Быстро разряжается','акб батарея аккумулятор батарейка садится не держит заряд хватает разряд');
const socket=symptom('Отходит кабель в разъёме зарядки','гнездо шатается разболтан порт зарядка под углом штекер usb type-c lightning');
const heat=symptom('Сильно греется','перегрев перегревается нагревается горячий');
const shutdown=symptom('Сам выключается','самопроизвольно отключается гаснет вырубается');
const reboot=symptom('Сам перезагружается','самопроизвольно перезагрузка по кругу циклическая ребут bootloop');
const frozen=symptom('Зависает','виснет медленно работает тормозит тупит лагает зависания');
const start=symptom('Зависает на заставке','застрял висит на логотипе яблоке не загружается загрузка');
const wet=symptom('Попала жидкость','вода воды намок залили залит залитие влага утопленник утопили после воды');
const dropped=symptom('Перестал работать после падения','уронили упал удар падение');
const body=symptom('Трещина на корпусе','поврежден сломан разбит корпус крышка');
const button=symptom('Не работает кнопка питания','не включения нажимается power вкл');
const broken=symptom('Разбит экран','треснул разбил трещина дисплей матрица стекло стекла разбито display');
const dark=symptom('Нет изображения','черный экран дисплей погас не работает горит показывает картинка изображение подсветка');
const lines=symptom('Полосы на экране','полосит полоски дисплей матрица');
const flicker=symptom('Мерцает экран','мигает моргает дисплей изображение');
const touch=symptom('Не работает сенсор','тачскрин тач touch сенсорный экран не реагирует на касания');
const sound=symptom('Нет звука','динамик динамики звук пропал не работает играет слышно аудио');
const crackle=symptom('Хрипит динамик','шипит дребезжит трещит хрип шум искажения звука');
const mic=symptom('Не работает микрофон','микро микрофона не слышат меня собеседник слышит голос плохо слышно');
const bluetooth=symptom('Не подключается по Bluetooth','блютуз блютус блютуф бт bt не видит сопряжение');
const wifi=symptom('Не подключается к Wi-Fi','вайфай беспроводная сеть интернет не видит ловит');
const usb=symptom('Не работает порт USB','юсб разъем не видит флешку type-c');
const hdmi=symptom('Нет изображения по HDMI','хдми ашдими нет сигнала телевизор монитор не работает выход порт разъем картинка картинки');
const fan=symptom('Шумит вентилятор','кулер громко гудит шум охлаждение');
const common=[power,heat,shutdown,reboot,frozen,wet,dropped,button,body];
const portable=[power,charge,battery,heat,shutdown,reboot,frozen,wet,dropped,socket,button,body];
const screens=[broken,dark,lines,flicker];
const audio=[sound,crackle,mic,bluetooth];
const mobileTop=[broken,power,charge,battery,touch,dark,heat];
const mobile=[
  symptom('Не работает камера','фото фронталка основная задняя передняя не снимает'),
  symptom('Разбито заднее стекло','разбита крышка задняя панель трещина'),
  symptom('Экран сам реагирует на касания','фантомные нажатия сенсор тач нажимается сам'),
  symptom('Не работает сканер отпечатка','отпечаток пальца touch id тач айди'),
  symptom('Не работает Face ID','фейс айди фейсид faceid распознавание лица'),
  symptom('Не видит SIM-карту','сим симка симку симкарта simcard esim'),
  symptom('Нет сети','связь сигнал пропадает не ловит сеть сотовая мобильная'),
  symptom('Не срабатывает кнопка громкости','не работает клавиша звука'),
  ...screens,...audio,wifi,start,usb,
];

const drift='дрейф дрейфует дрифтит уводит увод тянет ведет сам двигается уезжает уплывает самопроизвольное движение в сторону влево вправо вверх вниз аналог грибок джойстик стик стики стиков stick drift';
const trigger='триггер тригер курки курок не нажимается срабатывает провалился trigger';
const gamepad=[
  symptom('Дрифт левого стика',drift+' левый лев ls left'),
  symptom('Дрифт правого стика',drift+' правый прав rs right'),
  symptom('Не работает левый стик','левого стика аналог грибок джойстик не реагирует ls left stick'),
  symptom('Не работает правый стик','правого стика аналог грибок джойстик не реагирует rs right stick'),
  symptom('Не работает левый курок',trigger+' левого l2 л2 lt лт zl'),
  symptom('Не работает правый курок',trigger+' правого r2 р2 rt рт zr'),
  symptom('Не работает кнопка','не срабатывают кнопки нажимается клавиша крест круг квадрат треугольник'),
  symptom('Залипают кнопки','залипает кнопка заедает западает'),
  bluetooth,charge,power,battery,
  symptom('Кнопки нажимаются сами','самопроизвольные нажатия кнопок кнопка сама срабатывает'),
  symptom('Не нажимается левый стик','не работает нажатие левого стика клик l3 л3'),
  symptom('Не нажимается правый стик','не работает нажатие правого стика клик r3 р3'),
  symptom('Залипает левый стик','залипают стики заедает западает грибок аналог ls'),
  symptom('Залипает правый стик','залипают стики заедает западает грибок аналог rs'),
  symptom('Залипает левый курок','заедает западает триггер l2 л2 lt лт zl'),
  symptom('Залипает правый курок','заедает западает триггер r2 р2 rt рт zr'),
  symptom('Не работает левый бампер','кнопка не нажимается шифт l1 л1 lb лб'),
  symptom('Не работает правый бампер','кнопка не нажимается шифт r1 р1 rb рб'),
  symptom('Не работает крестовина','стрелки dpad d-pad'),
  symptom('Нет вибрации','вибро не работает вибрация вибрирует отдача'),
  symptom('Не работает сенсорная панель','тачпад touchpad'),
  symptom('Теряет связь с приставкой','отключается пропадает соединение консоль bluetooth блютуз'),
  symptom('Не подключается по кабелю','не видит провод usb type-c'),
  mic,
];
const consoleFaults=[
  power,hdmi,
  symptom('Не читает диски','диск дисковод привод не видит распознает игру blu-ray'),
  heat,fan,shutdown,
  symptom('Не подключается геймпад','не видит работает джойстик контроллер dualsense dualshock'),
  symptom('Не запускаются игры','игра не загружается вылетает ошибка'),
  symptom('Не принимает диск','не вставляется дисковод привод'),
  symptom('Не отдаёт диск','застрял не извлекает выдает выходит дисковод привод'),
  start,wifi,sound,bluetooth,usb,dark,
];
const computer=[
  power,dark,heat,fan,
  symptom('Не загружается система','windows виндовс винда ос запуск загрузка'),
  symptom('Не видит накопитель','диск жесткий ssd hdd ссд'),
  frozen,shutdown,reboot,
  symptom('Появляется синий экран','ошибка bsod вылетает'),
  usb,wifi,hdmi,bluetooth,sound,start,
];
const wirelessAudio=[
  bluetooth,charge,power,sound,crackle,battery,
  symptom('Тихий звук','плохо слышно громкость играет тихо'),
  symptom('Прерывается звук','заикается пропадает музыка'),
  symptom('Не работают кнопки','кнопка громкости не нажимается'),
  socket,mic,
];

const profiles=[
  [/гейм[\s-]*пад|джо[ий]стик|контроллер|controller|game[\s-]*pad|joystick|dual\s*(?:sense|shock)|joy[\s-]*con|дуалсенс|дуалшок|джойкон/,gamepad],
  [/приставк|консол|console|playstation|xbox|nintendo|steam deck|\bps\s?[1-5]\b/,consoleFaults],
  [/планшет|tablet|ipad|айпад/,[
    ...mobileTop,symptom('Не работает стилус','перо карандаш pencil s pen не видит'),...mobile,
  ]],
  [/смартфон|телефон|iphone|айфон|smartphone|\bphone\b/,[
    ...mobileTop,symptom('Плохо слышно собеседника','разговорный динамик тихо не слышу при звонке'),mic,
    sound,socket,wet,...mobile,
  ]],
  [/ноут|нетбук|laptop|notebook|macbook|макбук/,[
    power,charge,broken,dark,battery,heat,fan,
    symptom('Не работает клавиатура','клавиша клавиши кнопки клава не печатает'),
    symptom('Не работает тачпад','сенсорная панель touchpad'),
    symptom('Не закрывается крышка','петли петля сломана шарнир'),
    wet,...computer,...screens,mic,socket,
  ]],
  [/компьютер|системн.*блок|системник|моноблок|(?:^|\s)пк(?:\s|$)|\bpc\b|desktop|imac/,computer,common],
  [/наушник|гарнитур|headphone|earbud|airpods|tws/,[
    symptom('Не работает один наушник','левый правый нет звука играет одно ухо'),
    symptom('Не заряжается кейс','футляр зарядный чехол'),...wirelessAudio,
  ]],
  [/колонк|акустик|speaker|саундбар/,[...wirelessAudio,symptom('Не реагирует на голос','не слышит команды алиса'),wifi]],
  [/часы|watch|браслет/,[power,charge,broken,battery,touch,bluetooth,dark,wet,...screens,mic,sound]],
  [/телевизор|монитор|(?:^|\s)тв(?:\s|$)|\btv\b|monitor/,[power,dark,hdmi,sound,...screens,shutdown,reboot,wifi,usb,button],common],
].map(([pattern,rows,base=portable])=>[pattern,[...new Set([...rows,...base])]]);

// In an imported order the original type can be missing or unfamiliar.
// Offer generic defaults first, but still find a specific symptom on request.
const all=[...new Set([...portable,...profiles.flatMap(([,rows])=>rows)])];

function score(row,query,typos){
  if(row.terms.length===query.length&&query.every((word,i)=>row.terms[i]===word))return Infinity;
  let total=0;
  for(const word of query){
    if(row.terms.some(term=>term.startsWith(word)))total+=5;
    else if(row.aliases.includes(word))total+=4;
    else if(row.aliases.some(term=>term.startsWith(word)))total+=3;
    else if(typos&&word.length>=5&&row.terms.concat(row.aliases).some(term=>oneEdit(word,term)))total+=1;
    else return 0;
  }
  return total;
}

export function faultSuggestions(type,query='',limit=12){
  const count=Math.floor(Number(limit));
  if(!(count>0))return [];
  const kind=String(type??'').trim().toLowerCase();
  const rows=profiles.find(([pattern])=>pattern.test(kind))?.[1];
  const text=String(query??'').trim();
  if(!text)return (rows||portable).slice(0,count).map(row=>row.label);
  if(!/[\p{L}\d]/u.test(text))return [];
  const variants=keyboardVariants(text).map(words).filter(tokens=>tokens.length);
  for(const typos of [false,true]){
    for(const tokens of variants){
      const matches=(rows||all).map(row=>({row,rank:score(row,tokens,typos)})).filter(item=>item.rank);
      if(matches.length)return matches.sort((a,b)=>b.rank-a.rank).slice(0,count).map(item=>item.row.label);
    }
  }
  return [];
}
