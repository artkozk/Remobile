// Curated intake names, independent of order history and the phone code index.
// Keep a family alias (PS) separate from a model alias (PS4). The same maker
// may appear under several types without implying a particular device.
export const serviceBrands=[];
export const serviceDevices=[];

function add(type,brand,aliases,models){
  serviceBrands.push({type,brand,aliases});
  for(const [model,...aliases] of models)serviceDevices.push({type,brand,model,aliases});
}

const sony=['сони','ps','пс','playstation','плейстейшн','плейстейшен','плейстейшэн','плойка'];
const xbox=['иксбокс','хбокс','microsoft xbox','майкрософт иксбокс'];
const nintendo=['нинтендо'];

// Put frequently received versions first in short lists. Keep the generation
// explicit even in reversed spellings like "PS Pro 4".
function playStation(n,version='',ru=''){
  const suffix=version?' '+version:'',local=ru?' '+ru:'';
  return [
    'PlayStation '+n+suffix,'ps'+n+suffix,'пс'+n+local,
    'плейстейшн '+n+local,'плейстейшен '+n+local,'плойка '+n+local,
    ...(version?['ps'+n+local,'пс'+n+suffix,'ps'+suffix+' '+n,'пс'+local+' '+n]:[]),
  ];
}

add('Игровая приставка','Sony',sony,[
  playStation(4),[...playStation(4,'Slim','слим'),'PlayStaytion 4 slim Sony'],playStation(4,'Pro','про'),
  playStation(5),playStation(5,'Slim','слим'),playStation(5,'Pro','про'),
  playStation(3),playStation(3,'Slim','слим'),playStation(3,'Super Slim','супер слим'),
  playStation(2),playStation(2,'Slim','слим'),playStation(1),
  ['PlayStation One','PS one','пс ван'],
  ['PlayStation Portable','psp','псп','плейстейшн портабл'],
  ['PlayStation Vita','ps vita','пс вита','плейстейшн вита'],
]);

add('Геймпад','Sony',sony,[
  ['DualShock 4','ds4','дс4','дуалшок 4','дуалшок пс4','геймпад ps4','геймпад пс4','джойстик ps4','джойстик пс4','ps4 controller','ps4 геймпад','пс4 геймпад'],
  ['DualSense','ds5','дс5','дуалсенс','дуалсэнс','геймпад ps5','gamepad ps5','геймпад пс5','джойстик ps5','джойстик пс5','ps5 controller','ps5 геймпад','пс5 геймпад'],
  ['DualSense Edge','дуалсенс эдж','дуалсэнс эдж','дуалсенс edge','ds5 edge'],
  ['DualShock 3','ds3','дс3','дуалшок 3','геймпад ps3','геймпад пс3','ps3 controller'],
  ['DualShock 2','ds2','дс2','дуалшок 2','геймпад ps2','геймпад пс2','ps2 controller'],
]);

add('Игровая приставка','Xbox',xbox,[
  ['Series S','иксбокс сериес с','иксбокс сериес эс','сериес с','сериес эс','xss'],
  ['Series X','иксбокс сериес х','иксбокс сериес икс','сериес х','сериес икс','xsx'],
  ['One','иксбокс ван','xbox ван'],
  ['One S','иксбокс ван с','иксбокс ван эс','ван эс'],
  ['One X','иксбокс ван х','иксбокс ван икс','ван икс'],
  ['360','иксбокс 360'],
]);
add('Геймпад','Xbox',xbox,[
  ['Wireless Controller','геймпад xbox','геймпад иксбокс','джойстик xbox','xbox controller','xbox геймпад'],
  ['Elite Wireless Controller Series 2','xbox elite 2','elite series 2','элит 2','иксбокс элит 2'],
  ['360 Controller','геймпад xbox 360','геймпад иксбокс 360','джойстик xbox 360'],
  ['One Controller','геймпад xbox one','геймпад иксбокс ван','джойстик xbox one'],
]);

add('Игровая приставка','Nintendo',nintendo,[
  ['Switch','свитч','нинтендо свитч'],
  ['Switch Lite','свитч лайт','нинтендо свитч лайт'],
  ['Switch OLED','свитч олед','свитч oled','нинтендо свитч олед'],
  ['Switch 2','свитч 2','нинтендо свитч 2'],
]);
add('Геймпад','Nintendo',nintendo,[
  ['Joy-Con','джойкон','джойконы','switch joy-con','джойкон свитч'],
  ['Joy-Con 2','джойкон 2','джойконы 2','switch 2 joy-con'],
  ['Switch Pro Controller','свитч про контроллер','геймпад свитч про'],
  ['Switch 2 Pro Controller','свитч 2 про контроллер','геймпад свитч 2 про'],
]);
add('Игровая приставка','Valve',['валв','вальв','steam','стим'],[
  ['Steam Deck','стим дек','стим дэк'],
  ['Steam Deck OLED','стим дек олед','стим дэк олед'],
]);

const apple=['эпл','эппл','аппл'];
add('Ноутбук','Apple',apple,[
  ['MacBook Air','макбук эйр','макбук эир','макбук аир'],
  ['MacBook Pro','макбук про'],
]);
add('Ноутбук','Lenovo',['леново'],[
  ['IdeaPad 3','идеапад 3','идеапад три'],
  ['ThinkPad T480','тинкпад т480','тинкпад t480'],
  ['Legion 5','легион 5'],
]);
add('Ноутбук','Asus',['асус','азус'],[
  ['Vivobook 15','вивобук 15'],
  ['Zenbook 14','зенбук 14'],
]);
add('Ноутбук','Acer',['асер','эйсер'],[['Aspire 5','аспайр 5','эспайр 5']]);
add('Ноутбук','HP',['эйчпи','хп'],[['ProBook 430 G4','пробук 430 g4','пробук 430 г4']]);
add('Ноутбук','MSI',['мси','эмэсай'],[['GF63 Thin','гф63 тин','гф63 thin']]);
add('Ноутбук','Huawei',['хуавей','хуавэй'],[['MateBook D 15','мейтбук д15','мейтбук d15']]);

add('Планшет','Apple',apple,[
  ['iPad','айпад','айпэд'],
  ['iPad Air','айпад эйр','айпад эир','айпад аир'],
  ['iPad Air 2','айпад эйр 2','айпад эир 2'],
  ['iPad mini','айпад мини','айпэд мини'],
  ['iPad Pro','айпад про','айпэд про'],
]);
add('Планшет','Samsung',['самсунг','самсун'],[
  ['Galaxy Tab A8','галакси таб а8','самсунг таб а8'],
  ['Galaxy Tab A9','tab a9','галакси таб а9','таб а9'],
  ['Galaxy Tab S6 Lite','tab s6 lite','галакси таб с6 лайт','таб с6 лайт'],
  ['Galaxy Tab S9','tab s9','галакси таб с9','таб с9'],
]);
add('Планшет','Lenovo',['леново'],[
  ['Tab M10','таб м10'],
  ['Tab P11','таб п11','таб р11'],
  ['Tab P11 Plus','таб п11 плюс','таб р11 плюс'],
  ['Tab P11 Pro','таб п11 про','таб р11 про'],
]);
add('Планшет','Huawei',['хуавей','хуавэй'],[
  ['MatePad 11','мейтпад 11','мейтпэд 11'],
  ['MatePad SE 11','мейтпад се 11','мейтпад se 11'],
]);
add('Планшет','Honor',['хонор','онор'],[['Pad X9','пад х9','пэд х9']]);
add('Планшет','Xiaomi',['сяоми','ксяоми','ксиаоми'],[['Pad 6','сяоми пад 6','сяоми пэд 6']]);
add('Планшет','Redmi',['редми'],[['Pad Pro','редми пад про','редми пэд про']]);

add('Колонка','JBL',['джибиэль','джибл','жбл'],[
  ['Charge 4','чардж 4'],
  ['Charge 5','чардж 5'],
  ['Flip 5','флип 5'],
  ['Flip 6','флип 6'],
  ['Go 3','джибиэль го 3','жбл го 3'],
  ['Xtreme 3','экстрим 3'],
]);
add('Колонка','Яндекс',['yandex','алиса'],[
  ['Станция Мини','алиса мини','station mini'],
  ['Станция Мини 3','алиса мини 3','station mini 3'],
  ['Станция Лайт','алиса лайт','station lite'],
  ['Станция Лайт 2','алиса лайт 2','station lite 2'],
  ['Станция Макс','алиса макс','station max'],
  ['Станция 2','станция второго поколения','yandex station 2'],
]);

add('Другое','Apple',apple,[
  ['AirPods','эйрподс','аирподс'],
  ['AirPods Pro','эйрподс про','аирподс про'],
  ['Apple Watch SE','эпл вотч се','вотч se'],
  ['Apple Watch Ultra 2','эпл вотч ультра 2','вотч ультра 2'],
]);
