// Supplier search spelling is normalized before making a public GET request.
const alias={айфон:'iphone',айфоне:'iphone',ифон:'iphone',iphon:'iphone',iphnoe:'iphone',самсунг:'samsung',самсун:'samsung',галакси:'galaxy',сяоми:'xiaomi',ксяоми:'xiaomi',ксиаоми:'xiaomi',редми:'redmi',поко:'poco',хуавей:'huawei',хуавэй:'huawei',хонор:'honor',онор:'honor',реалми:'realme',реалме:'realme',текно:'tecno',инфиникс:'infinix',виво:'vivo',оппо:'oppo',пиксель:'pixel',гугл:'google',промакс:'pro max',про:'pro',макс:'max',мини:'mini',плюс:'plus',ультра:'ultra',лайт:'lite',display:'дисплей',battery:'аккумулятор',connector:'разъем',housing:'корпус',glass:'стекло'};
Object.assign(alias,{samunsung:'samsung',xiaoimi:'xiaomi',xiomi:'xiaomi',realmi:'realme',ult:'ultra',ulta:'ultra',ultr:'ultra'});
const brands=['iphone','samsung','xiaomi','redmi','poco','huawei','honor','realme','tecno','infinix','vivo','oppo','pixel','google','apple','galaxy'];
const ru='йцукенгшщзхъфывапролджэячсмитьбю',en='qwertyuiop[]asdfghjkl;\'zxcvbnm,.';
const translit={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const tokens=s=>s.replace(/([\p{L}])([0-9])/gu,'$1 $2').replace(/([0-9])([\p{L}])/gu,'$1 $2').match(/[\p{L}\p{N}]+/gu)||[];
function oneEdit(a,b){if(Math.abs(a.length-b.length)>1)return false;if(a===b)return true;for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i]===b[i])continue;return a.slice(i+1)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));}return true;}
export function normalizeDeviceBrandWord(word){
  const name=alias[word]||word;
  if(brands.includes(name))return name;
  if(name.length<4)return word;
  const matches=brands.filter(brand=>oneEdit(name,brand));
  return matches.length===1?matches[0]:word;
}
function normalizeWords(value){return tokens(value).map(t=>normalizeDeviceBrandWord(t)).map(t=>alias[t]||({а:'a',с:'c',м:'m',ф:'f',х:'x',р:'p'})[t]||t);}
export function normalizeSupplierQuery(input){
  if(typeof input!=='string'||input.length>120)throw new Error('Введите модель или артикул длиной до 120 символов.');
  const raw=input.normalize('NFKC').trim().toLowerCase().replace(/ё/g,'е');
  const layout=[...raw].map(c=>ru.includes(c)?en[ru.indexOf(c)]:c).join('');
  const reverseLayout=[...raw].map(c=>en.includes(c)?ru[en.indexOf(c)]:c).join('');
  const latin=[...raw].map(c=>translit[c]??c).join('');
  const variants=[raw,layout,reverseLayout,latin].map(normalizeWords);
  const rank=v=>v.filter(w=>brands.includes(w)).length;
  const best=variants.reduce((a,b)=>rank(b)>rank(a)?b:a);
  const text=best.join(' ').replace(/\b([asmfzxp]) (\d+)\b/g,'$1$2').replace(/\b([45]) g\b/g,'$1g').replace(/\bapple (?=\d)/g,'iphone ').trim();
  if(text.length<2)throw new Error('Укажите модель или артикул минимум из двух символов.');
  return text;
}


// Extract the device identity; colour, storage and requested work are local filters.
export function canonicalDevice(input){
  const value=normalizeSupplierQuery(input).replace(/\bpro\s*max\b/g,'pro max').replace(/\bpromax\b/g,'pro max');
  const iphone=/\b(?:apple\s+)?iphone\s+(\d{1,2}|se)(?:\s+(pro\s+max|pro|plus|mini|air|e))?(?![a-z0-9])/i.exec(value);
  if(iphone)return 'iphone '+iphone[1]+(iphone[2]?' '+iphone[2]:'');
  const samsung=/\b(?:samsung\s+)?(?:galaxy\s+)?([samfz]\d{1,3}[a-z]?)(?:\s+(ultra|plus|fe|lite))?(?:\s+([45]g))?\b/i.exec(value);
  if(samsung)return 'samsung '+samsung[1]+(samsung[2]?' '+samsung[2]:'')+(samsung[3]?' '+samsung[3]:'');
  const pixel=/\b(?:google\s+)?pixel\s+(\d{1,2}[a-z]?)(?:\s+(pro(?:\s+(?:xl|fold))?|xl|fold))?\b/i.exec(value);
  if(pixel)return 'pixel '+pixel[1]+(pixel[2]?' '+pixel[2]:'');
  return value.replace(/\b(?:дисплей|экран|аккумулятор|акб|батарея|замена|ремонт|крышка|корпус|разъем|для|ориг|original|soft|hard|oled|incell|черный|черная|зеленый|зеленая|green|black|white)\b/giu,' ').replace(/\b\d+\s*(?:gb|tb|гб|тб)\b/giu,' ').replace(/\s+/g,' ').trim();
}
export function sameDevice(a,b){try{return canonicalDevice(a)===canonicalDevice(b);}catch{return false;}}
