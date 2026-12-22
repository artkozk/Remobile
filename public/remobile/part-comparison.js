import {partService} from './shared.js';
import {partGrade} from './pricing.js';
import {e} from './ui-utils.js';

// Describe what the supplier actually wrote. No price, SKU, model or inferred
// level of quality is an input to the summary. Pricing keeps its own rules.
const normalized=value=>String(value??'').toLowerCase().replace(/ё/g,'е');
const colors=new Map();
for(const words of [
  'чёрный черная черное black','белый белая белое white','синий синяя синее blue','голубой голубая голубое',
  'красный красная красное red','зелёный зеленая зеленое green','серый серая серое gray grey',
  'золотой золотая золотое gold','жёлтый желтая желтое yellow','фиолетовый фиолетовая фиолетовое purple',
  'розовый розовая розовое pink','серебристый серебристая серебристое silver',
]){
  const names=words.split(' ');
  for(const name of names)colors.set(normalized(name),names[0]);
}
function partColor(part){
  const value=String(part.color||'').trim();
  if(value&&!/^(?:unknown|none|не указан[оа]?|-)$/iu.test(value))return colors.get(normalized(value))||value;
  const tokens=normalized(part.name).split(/[^\p{L}\d]+/u);
  const hits=new Set(tokens.map(token=>colors.get(token)).filter(Boolean));
  return hits.size===1?[...hits][0]:'';
}
const matrices=[
  [/\bsoft[\s-]*oled\b/u,'Soft OLED'],[/\bhard[\s-]*oled\b/u,'Hard OLED'],
  [/\bsuper[\s-]*amoled\b/u,'Super AMOLED'],[/\bamoled\b/u,'AMOLED'],[/\boled\b/u,'OLED'],
  [/\bin[\s-]*cell\b|ин[сц]елл/u,'InCell'],[/\bips\b/u,'IPS'],[/\btft\b/u,'TFT'],[/\blcd\b/u,'LCD'],
];
const grades={softoled:'Soft OLED',hardoled:'Hard OLED',oled:'OLED',incell:'InCell',lcd:'LCD / TFT'};
function screenFeatures(part,text){
  // "LCD Дисплей" is also used as a category heading on OLED products.
  const label=text.replace(/^lcd\s+дисплей/u,'дисплей');
  const matrix=matrices.find(([pattern])=>pattern.test(label))?.[1]||(Object.hasOwn(grades,part.grade)?grades[part.grade]:'');
  const mark=/\bxje\b/u.test(label)?'XJE':'';
  const resolution=label.match(/\b(?:fhd|hd)\s*\+/u)?.[0].replace(/\s/g,'').toUpperCase();
  const full=/\bfull[\s-]*size\b/u.test(label)?'Full Size':'';
  const frame=part.frame==='without'||/без\s+рамк|without\s+frame/u.test(label)?'без рамки':
    part.frame==='with'||/(?:^|[^\p{L}])[св]\s+рамк|with\s+frame/u.test(label)?'с рамкой':'';
  const touch=/без\s+(?:тачскрина|сенсора)/u.test(label)?'без сенсора':
    /(?:с\s+|\+\s*)(?:тачскрин|сенсор)/u.test(label)?'с сенсором':
    /в\s+сборе/u.test(label)?'в сборе':'';
  return [[matrix,mark,resolution,full].filter(Boolean).join(' '),frame,touch];
}
const markings={servicepack:'Service Pack',original:'оригинал',reglass:'переклейка',ref:'восстановленный',copy:'копия'};
const offerText=part=>normalized([part.name,part.quality].filter(Boolean).join(' ')).trim();
// Use a single conservative interpretation for the label, priority and
// original filters. This does not change labour tariffs or certify a part.
export function partMarking(part,text=offerText(part)){
  const grade=normalized(part.grade).trim();
  if(/(?:^|[^\p{L}])(?:не|non|not|no|без|как|под|для|аналог|замена)[\s-]*(?:ориг|orig|genuine|service[\s-]*pack|сервисн\p{L}*\s*пак|100\s*%\s*or)|(?:original|orig)\s+quality\b|качество\s+ориг/u.test(text))return '';
  if(grade==='copy'||/\b(?:copy|replica|aftermarket)\b|копи[яию]|реплик[аи]|аналог(?!\p{L})/u.test(text))return 'copy';
  if(/перекле/u.test(text))return 'reglass';
  if(grade==='ref'||/\bref(?:urb(?:ished)?)?\b|восстановлен|заменено стекло|\bchange\s+glass\b/u.test(text))return 'ref';
  if(grade==='servicepack'||/\bservice[\s-]*pack\b|сервисн.{0,10}пак|\bor\s+sp\b/u.test(text))return 'servicepack';
  if(grade==='original'||/(?:^|[^\p{L}])(?:ориг(?:инал(?:ьн(?:ый|ая|ое|ые|ого|ой|ых))?)?|orig(?:inal)?|genuine)(?!\p{L})|\b100\s*%\s*or\b/u.test(text))return 'original';
  return '';
}
export function partGroup(part){
  const type=partMarking(part);
  return type==='original'||type==='servicepack'?0:1;
}
export function matchesGrade(part,grade){
  const type=partMarking(part);
  if(grade==='original'||grade==='servicepack')return type===grade;
  if((grade==='copy'&&type==='copy')||(grade==='ref'&&(type==='reglass'||type==='ref')))return true;
  return partGrade(part)===grade;
}
// Availability and compatibility are resolved by the caller. Original parts
// come first within a repair type, own stock breaks ties before price.
export function compareParts(a,b){
  return a.group-b.group||Number(b.source==='stock')-Number(a.source==='stock')||
    (a.service==='display'?b.price-a.price:a.price-b.price);
}
// A late supplier response must not put a different part under a pointer
// or move a row already reached by keyboard or scrolling.
export function readingOffers(list){
  return list.matches(':hover,:focus-within,:active')||list.closest('.quotes-scroll')?.scrollTop>0||
    list.getBoundingClientRect().top<0;
}
export function partSummary(part){
  const text=offerText(part);
  const service=partService(part);
  const features=service==='display'?screenFeatures(part,text):[];
  if(service==='battery'){
    const capacity=text.match(/(?:^|\D)(\d{3,5})\s*(?:mah|ма[·⋅* ]?ч)/u)?.[1];
    if(capacity)features.push(capacity+' мА·ч');
  }
  const label=markings[partMarking(part,text)];
  features.push(partColor(part),label?'по прайсу «'+label+'»':'');
  return features.filter(Boolean).join(' · ');
}

export function partReference(part,source){
  const {sku,productCode}=part;
  return [source,sku&&sku!==productCode&&'Арт. '+sku,productCode&&'Код '+productCode].filter(Boolean).join(' · ');
}

export function partLabel(part,summary=partSummary(part)){
  const name='<span class="part-original">'+e(part.name)+'</span>';
  if(summary)return '<strong class="part-features">'+e(summary)+'</strong>'+name;
  return name+(partService(part)==='display'?'<span class="part-clarify">Уточните характеристики по артикулу</span>':'');
}

export function comparisonNote(rows){
  const seen=new Set();
  for(const {part,summary} of rows){
    if(!summary||partService(part)!=='display')continue;
    if(seen.has(summary))return '<p class="part-match-note">Краткие описания дисплеев совпадают. Сверьте полные названия и артикулы.</p>';
    seen.add(summary);
  }
  return '';
}
