import {keyboardVariants,findModelCodes} from './model-codes.js';
export {keyboardVariants};

// Supplier search spelling is normalized before making a public GET request.
const alias={айфон:'iphone',айфоне:'iphone',ифон:'iphone',iphon:'iphone',iphnoe:'iphone',самсунг:'samsung',самсун:'samsung',галакси:'galaxy',сяоми:'xiaomi',ксяоми:'xiaomi',ксиаоми:'xiaomi',редми:'redmi',поко:'poco',хуавей:'huawei',хуавэй:'huawei',хонор:'honor',онор:'honor',реалми:'realme',реалме:'realme',текно:'tecno',инфиникс:'infinix',виво:'vivo',оппо:'oppo',пиксель:'pixel',гугл:'google',промакс:'pro max',про:'pro',макс:'max',мини:'mini',плюс:'plus',ультра:'ultra',лайт:'lite',display:'дисплей',battery:'аккумулятор',connector:'разъем',housing:'корпус',glass:'стекло'};
Object.assign(alias,{samunsung:'samsung',xiaoimi:'xiaomi',xiomi:'xiaomi',realmi:'realme',ult:'ultra',ulta:'ultra',ultr:'ultra'});
// These spellings are for device input and search only. Never apply them to
// login names, credentials, document identifiers or accounting keys.
Object.assign(alias,{
  самсунк:'samsung',samsug:'samsung',гэлэкси:'galaxy',
  плейстейшен:'playstation',плейстейшн:'playstation',пс:'ps',дуалсенс:'dualsense',геймпад:'геймпад',
  эпл:'apple',эппл:'apple',аппл:'apple',эйпл:'apple',айпад:'ipad',айпэд:'ipad',макбук:'macbook',вотч:'watch',
  сиаоми:'xiaomi',сяйоми:'xiaomi',шаоми:'xiaomi',
  асер:'acer',эйсер:'acer',асус:'asus',азус:'asus',блэкберри:'blackberry',блэквью:'blackview',блеквью:'blackview',
  дуги:'doogee',додж:'doogee',эйчпи:'hp',леново:'lenovo',маршал:'marchel',мси:'msi',нокиа:'nokia',ванплас:'oneplus',
  ванплюс:'oneplus',уанплас:'oneplus',сони:'sony',супра:'supra',тсл:'tcl',иксбокс:'xbox',зте:'zte',зтэ:'zte',
  yandex:'яндекс',пиксел:'pixel',техно:'tecno',айфоун:'iphone',
  infnix:'infinix',хувей:'huawei',риалми:'realme',рилми:'realme',
  ноут:'note',ноте:'note',фолд:'fold',флип:'flip',прайм:'prime',
});
const brands=['iphone','samsung','xiaomi','redmi','poco','huawei','honor','realme','tecno','infinix','vivo','oppo','pixel','google','apple','galaxy'];
const extraBrands=['acer','asus','blackberry','blackview','doogee','hp','lenovo','marchel','msi','nokia','oneplus','sony','supra','tcl','xbox','яндекс','zte'];
const makers=new Set([...brands,...extraBrands]);
// Build exact lookup tables once, including mistyped keyboard layouts. Prefix
// completion is only for suggesting/searching, never for rewriting a saved value.
const spelling=new Map(),prefixes=new Map();
for(const name of [...makers,...Object.values(alias),'ipad','macbook','watch','fold','flip','note','prime','fe','air']){
  spelling.set(name,name);
}
for(const [word,name] of Object.entries(alias))spelling.set(word,name);
for(const [word,name] of [...spelling]){
  for(const key of keyboardVariants(word)){
    if(!spelling.has(key))spelling.set(key,name);
    if(!makers.has(name))continue;
    for(let i=3;i<key.length;i++){
      const prefix=key.slice(0,i);
      if(!prefixes.has(prefix))prefixes.set(prefix,name);
      else if(prefixes.get(prefix)!==name)prefixes.set(prefix,null);
    }
  }
}

export function exactDeviceBrand(value){
  const key=spelling.get(String(value??'').trim().toLowerCase());
  return makers.has(key)?key:'';
}

export function deviceBrandMatches(value){
  const key=String(value??'').trim().toLowerCase();
  if(!key)return [];
  const exact=exactDeviceBrand(key);
  if(exact)return [exact];
  const result=new Set();
  for(const [word,name] of spelling){
    if(makers.has(name)&&word.startsWith(key))result.add(name);
  }
  return [...result];
}

// Suggestions may tolerate a typo in a known spelling without broadening the
// exact aliases used to identify devices or search suppliers.
export function brandSpellings(){
  const native=Object.entries(alias).filter(([word,name])=>makers.has(name)&&/[а-я]/i.test(word));
  return [...makers].map(name=>[name,name]).concat(native);
}
export function transliterateDeviceWord(value){
  return [...value].map(c=>translit[c]??c).join('');
}
export {oneEdit};

const searchWords=/[\p{L}]+/gu;
function deviceWords(value,complete){
  return value.replace(searchWords,word=>spelling.get(word)||(complete&&prefixes.get(word))||word);
}

// Search-only vocabulary. Keep it out of supplier queries, hardware code
// recognition and persisted fields. A compact family+generation also keeps
// sales autocomplete from treating a generation as a separate SKU fragment.
const gameWord=/(?<![\p{L}\p{N}])(?:(?:sony|сони)[\s-]+)?(ps|пс|play[\s-]*station|плей[\s-]*стейш(?:е|э)?н|плойка|dual[\s-]*shock|дуал[\s-]*шок|dual[\s-]*sense|дуал[\s-]*с[еэ]нс|(?:ds|дс)(?=[\s-]*[2-5](?!\d))|x[\s-]*box|икс[\s-]*бокс|х[\s-]*бокс)(?!\p{L})/gu;
export function gamingSearch(value){
  let found=false;
  const text=String(value??'').toLowerCase().replace(gameWord,(_,family)=>{
    found=true;
    const name=family.replace(/[\s-]/g,'');
    if(/^(?:xbox|иксбокс|хбокс)$/.test(name))return 'xbox';
    if(/^(?:dualshock|дуалшок)$/.test(name))return 'dualshock';
    if(/^(?:dualsense|дуалс[еэ]нс)$/.test(name))return 'dualsense';
    if(name==='ds'||name==='дс')return 'ds';
    return 'playstation';
  });
  if(!found)return '';
  return text.replace(/\bds[\s-]*([2-5])(?!\d)/g,(_,n)=>n==='5'?'dualsense':'dualshock'+n)
    .replace(/\bplaystation[\s-]+(?:pro|про)[\s-]*(\d+)/g,'playstation$1pro')
    .replace(/\b(playstation|dualshock)[\s-]*(\d+)/g,'$1$2')
    .replace(/\b(playstation\d+)[\s-]*(pro|про|slim|слим)(?!\p{L})/gu,(_,model,version)=>model+(/^(?:pro|про)$/.test(version)?'pro':'slim'))
    .replace(/\bdualsense[\s-]+(?:edge|эдж)(?!\p{L})/gu,'dualsenseedge')
    .replace(/\bxbox[\s-]*(series|сери[еэ]с|one|ван)(?:[\s-]*(x|х|икс|s|с|эс))?(?!\p{L})/gu,
      (_,series,suffix)=>'xbox'+(/^(?:one|ван)$/.test(series)?'one':'series')+(!suffix?'':/^(?:x|х|икс)$/.test(suffix)?'x':'s'));
}

export function deviceSearchVariants(value,{games}={}){
  const layouts=keyboardVariants(value);
  const consoles=layouts.map(gamingSearch).filter(Boolean);
  // In "иксбокс сериес икс" the last word means X, not the beginning of
  // another manufacturer. Only exact spellings apply to gaming queries.
  const variants=new Set([...layouts,...layouts.map(text=>deviceWords(text,!consoles.length)),...consoles]);
  for(const game of consoles)games?.add(game);
  return [...variants];
}

const translit={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const tokens=s=>s.replace(/([\p{L}])([0-9])/gu,'$1 $2').replace(/([0-9])([\p{L}])/gu,'$1 $2').match(/[\p{L}\p{N}]+/gu)||[];
const samsungPlus=value=>value.replace(/(\b[samf]\s*\d{1,3}[a-z]?)\+/gi,'$1 plus').replace(/(\b[samf]\s*\d{1,3}[a-z]?)\s+\+\s*$/gi,'$1 plus');
const samsungCodes={g780:'s20 fe',g781:'s20 fe',g980:'s20',g981:'s20',g985:'s20 plus',g986:'s20 plus',g988:'s20 ultra',s931:'s25',s936:'s25 plus',s937:'s25 edge',s938:'s25 ultra',s731:'s25 fe'};

export function samsungModelNames(input){
  const value=samsungPlus(String(input||'').normalize('NFKC').toLowerCase()).replace(/\bfan\s+edition\b/g,'fe');
  if(!/\b(?:samsung|galaxy)\b/.test(value))return [];
  const names=new Set();
  for(const match of value.matchAll(/\b([samf]\s*\d{1,3}[a-z]?)(?![a-z0-9])(?:[\s-]+(ultra|plus|fe|lite|edge)\b)?/g)){
    const family=match[1].replace(/\s/g,'');
    if(Object.hasOwn(samsungCodes,family))continue;
    names.add(family+(match[2]?' '+match[2]:''));
  }
  for(const [code] of value.matchAll(/\b(?:[gs]\d{3})[a-z0-9]*(?![a-z0-9])/g)){
    const known=samsungCodes[code.slice(0,4)];
    if(known&&![...names].some(name=>name.split(' ')[0]===known.split(' ')[0]))names.add(known);
  }
  return [...names];
}

export function matchesSamsungVariant(device,model,name){
  if(/\btab\b/i.test(device)!==/\btab\b/i.test(String(model)+' '+String(name))&&/\b(?:galaxy|samsung)\b/i.test(device))return false;
  const [requested]=samsungModelNames(device);
  if(!requested)return null;
  const version=/\b[45]g\b/i.exec(device)?.[0].toLowerCase();
  if(version){
    const versions=String(model+' '+name).toLowerCase().match(/\b[45]g\b/g);
    if(versions&&!versions.includes(version))return false;
  }
  const fromName=samsungModelNames(name),fromModel=samsungModelNames(model);
  const family=requested.split(' ')[0],namedVariants=fromName.filter(value=>value.split(' ')[0]===family);
  const candidates=namedVariants.length?namedVariants:fromModel.length?fromModel:fromName;
  return candidates.length?candidates.includes(requested):null;
}
function oneEdit(a,b){if(Math.abs(a.length-b.length)>1)return false;if(a===b)return true;for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i]===b[i])continue;return a.slice(i+1)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));}return true;}
export function normalizeDeviceBrandWord(word){
  const name=Object.hasOwn(alias,word)?alias[word]:word;
  // Phone is part of real names such as Asus ROG Phone and Nothing Phone.
  // A one-letter correction here would misroute parts searches to iPhone.
  if(name==='phone'||brands.includes(name))return name;
  if(name.length<4)return word;
  const matches=brands.filter(brand=>oneEdit(name,brand));
  return matches.length===1?matches[0]:word;
}
function normalizeWords(value){
  const words=tokens(value).map(normalizeDeviceBrandWord);
  const samsung=words.includes('samsung')||words.includes('galaxy');
  return words.map((word,i)=>{
    const code=/^\d+$/.test(words[i+1]);
    if(code&&samsung&&word==='с')return 's';
    if(code&&['ы','ь','я'].includes(word))return keyboardVariants(word)[1];
    if(code&&word==='ф'&&samsung)return 'a';
    return spelling.get(word)||({а:'a',с:'c',м:'m',ф:'f',х:'x',р:'p'})[word]||word;
  });
}
export function normalizeSupplierQuery(input){
  if(typeof input!=='string'||input.length>120)throw new Error('Введите модель или артикул длиной до 120 символов.');
  // The form retains the hardware code in parentheses for the receipt. A
  // supplier search uses the retail model, keeping 4G/5G and other variants.
  const source=input.replace(/(\S)\s+\((?=[a-z0-9._-]*\d)(?=[a-z0-9._-]*[a-z])[a-z0-9._-]{3,24}(?:\/dsn?)?\)$/i,'$1');
  const raw=samsungPlus(source.normalize('NFKC').trim().toLowerCase().replace(/ё/g,'е'));
  // Choose the most recognisable layout before repairing individual words.
  // Otherwise the F/A and S/C keys in model numbers can be misinterpreted.
  const latin=transliterateDeviceWord(raw);
  const variants=[...new Set([...keyboardVariants(raw),latin])];
  const rank=v=>tokens(v).reduce((score,word)=>score+(makers.has(normalizeDeviceBrandWord(word))?4:0),0);
  const bestLayout=variants.map(text=>({text,score:rank(text)})).reduce((a,b)=>b.score>a.score?b:a).text;
  const best=normalizeWords(bestLayout);
  const text=best.join(' ').replace(/\b([45]) g\b/g,'$1g').replace(/\b([asmfzxp]) (\d+)\b/g,'$1$2').replace(/\b([samf]\d{1,3}) ([a-z])\b/g,'$1$2').replace(/\bapple (?=\d)/g,'iphone ').trim();
  if(text.length<2)throw new Error('Укажите модель или артикул минимум из двух символов.');
  return text;
}


// Extract the device identity; colour, storage and requested work are local filters.
export function canonicalDevice(input){
  if(typeof input==='string'&&input.length<=24&&/^(?:sm|см|ыь)[\s-]*[a-zа-я]\d/i.test(input)){
    const match=findModelCodes(input);
    if(match.exact&&match.items.length===1)input=match.items[0].label;
  }
  const value=normalizeSupplierQuery(input).replace(/\bpro\s*max\b/g,'pro max').replace(/\bpromax\b/g,'pro max').replace(/\bfan\s+edition\b/g,'fe');
  const iphone=/\b(?:apple\s+)?iphone\s+(\d{1,2}|se)(?:\s+(pro\s+max|pro|plus|mini|air|e))?(?![a-z0-9])/i.exec(value);
  if(iphone)return 'iphone '+iphone[1]+(iphone[2]?' '+iphone[2]:'');
  const samsung=/\b(?:samsung\s+)?(?:galaxy\s+)?([samfz]\d{1,3}[a-z]?)(?:\s+(ultra|plus|fe|lite|edge))?(?:\s+([45]g))?\b/i.exec(value);
  // A known maker outranks an ambiguous short code such as Lenovo Tab M10 or OPPO A54.
  const otherMaker=value.split(' ').some(word=>makers.has(word)&&word!=='samsung'&&word!=='galaxy');
  if(samsung&&!otherMaker&&!/\btab\b/.test(value))return 'samsung '+samsung[1]+(samsung[2]?' '+samsung[2]:'')+(samsung[3]?' '+samsung[3]:'');
  const pixel=/\b(?:google\s+)?pixel\s+(\d{1,2}[a-z]?)(?:\s+(pro(?:\s+(?:xl|fold))?|xl|fold))?\b/i.exec(value);
  if(pixel)return 'pixel '+pixel[1]+(pixel[2]?' '+pixel[2]:'');
  return value.replace(/\b(?:дисплей|экран|аккумулятор|акб|батарея|замена|ремонт|крышка|корпус|разъем|для|ориг|original|soft|hard|oled|incell|черный|черная|зеленый|зеленая|green|black|white)\b/giu,' ').replace(/\b\d+\s*(?:gb|tb|гб|тб)\b/giu,' ').replace(/\s+/g,' ').trim();
}
export function sameDevice(a,b){try{return canonicalDevice(a)===canonicalDevice(b);}catch{return false;}}
