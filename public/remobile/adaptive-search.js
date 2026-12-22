// Model-aware matching: aliases, keyboard layout and bounded spelling mistakes.
import {normalizeDeviceBrandWord,deviceSearchVariants,keyboardVariants,gamingSearch} from './device-model.js';
import {norm} from './shared.js';

// Keep each model together even if the order number, amount or SKU happens
// to contain the missing digit. A family query may still find all its models.
const gameIds=/(?<![\p{L}\p{N}])(?:playstation|dualshock|dualsense|xbox)[\da-z]*/gu;
function supportsGames(query,target){
  const requested=query.match(gameIds),found=target.match(gameIds);
  return requested&&found&&requested.every(key=>found.some(id=>id.startsWith(key)&&
    !(/\d$/.test(key)&&/\d/.test(id[key.length]))));
}
const gameWords=value=>value.replace(/\bxbox(series|one)([xs]?)/g,'xbox $1 $2').replace(/\bdualsenseedge/g,'dualsense edge');

// Compile query variants once per list, without rewriting stored names, document IDs or phones.
export function searchText(query,{devices=false}={}){
  const games=new Set();
  const words=[...new Set((devices?deviceSearchVariants(query,{games}):keyboardVariants(query)).map(norm).filter(Boolean))];
  if(games.size){
    const queries=[...games].map(q=>[q,norm(q)]);
    // GC4 can be a literal SKU even though the same keys also type «пс4».
    const literal=gamingSearch(query)?'':norm(query);
    return text=>{
      if(literal&&norm(text).includes(literal))return true;
      const target=gamingSearch(text),flat=norm(target);
      return queries.some(([q,key])=>flat.includes(key)&&supportsGames(q,target));
    };
  }
  return text=>{
    if(!words.length)return true;
    const target=norm(text);
    return words.some(word=>target.includes(word));
  };
}
const aliases={айфон:'iphone',айфоне:'iphone',ифон:'iphone',iphon:'iphone',iphnoe:'iphone',самсунг:'samsung',самсун:'samsung',галакси:'galaxy',сяоми:'xiaomi',ксяоми:'xiaomi',ксиаоми:'xiaomi',сяйоми:'xiaomi',редми:'redmi',поко:'poco',хуавей:'huawei',хуавэй:'huawei',хонор:'honor',онор:'honor',реалми:'realme',реалме:'realme',текно:'tecno',инфиникс:'infinix',виво:'vivo',оппо:'oppo',пиксель:'pixel',гугл:'google',про:'pro',макс:'max',мини:'mini',плюс:'plus',ультра:'ultra',лайт:'lite',дисплей:'display',дисплея:'display',экран:'display',экрана:'display',аккумулятор:'battery',аккумулятора:'battery',батарея:'battery',батареи:'battery',акб:'battery',разъем:'connector',разъема:'connector',корпус:'housing',корпуса:'housing',стекло:'glass',стекла:'glass'};
const translit={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const words=value=>String(value||'').toLowerCase().replace(/ё/g,'е').replace(/samsung\s*galaxy/gu,'samsung ').replace(/iphone\s*se/gu,'iphone se ').replace(/pro\s*max/gu,'pro max').replace(/([a-zа-я])([0-9])/g,'$1 $2').replace(/([0-9])([a-zа-я])/g,'$1 $2').match(/[\p{L}\p{N}]+/gu)||[];
const normalized=value=>{
  let tokens=words(value).map(t=>normalizeDeviceBrandWord(aliases[t]||t));
  const colors={оранжевый:'orange',оранжевая:'orange',натуральный:'natural',натуральная:'natural',прозрачный:'transparent',прозрачная:'transparent',зеленый:'green',зеленая:'green',зеленое:'green',черный:'black',черная:'black',черное:'black',белый:'white',белая:'white',белое:'white',синий:'blue',синяя:'blue',голубой:'blue',красный:'red',красная:'red',фиолетовый:'purple',фиолетовая:'purple',серый:'gray',серая:'gray',grey:'gray',желтый:'yellow',желтая:'yellow',розовый:'pink',розовая:'pink',золотой:'gold',золотая:'gold',серебристый:'silver',серебристая:'silver'};
  tokens=tokens.map(t=>colors[t]||t);
  // The export often stores "Apple 14 Plus" while stock names use "iPhone 14 Plus".
  // Galaxy and Google are redundant only alongside their named model families.
  if(tokens.includes('apple'))tokens=tokens.map(t=>t==='apple'?'iphone':t);
  if(tokens.includes('samsung'))tokens=tokens.filter(t=>t!=='galaxy');
  if(tokens.includes('pixel'))tokens=tokens.filter(t=>t!=='google');
  return [...new Set(tokens)];
};
function distance(a,b){if(Math.abs(a.length-b.length)>1)return 2;let previous=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));previous=next;}return previous[b.length];}
function scoreTokens(q,t){let score=0;for(const token of q){if(t.includes(token)){score+=10;continue;}if(/^\d+$/.test(token))return 0;const near=t.find(word=>!/^\d+$/.test(word)&&token.length>=4&&word.length>=4&&distance(token,word)<=1);if(!near)return 0;score+=5;}return score;}
function iphoneVariants(value){
  const source=String(value).toLowerCase().replace(/[\p{L}]+/gu,normalizeDeviceBrandWord).replace(/apple|айфоне|айфон|ифон/gu,'iphone').replace(/про/gu,'pro').replace(/макс/gu,'max').replace(/мини/gu,'mini').replace(/плюс/gu,'plus').replace(/pro\s*max/gu,'pro max');
  const result=[];let inherited=false;
  for(const segment of source.split(/[/|,;]/u)){
    const pattern=/(?:iphone\s*)(\d{1,2}|se)(?!\d)\s*((?:(?:pro|max|mini|plus|air|e)\b\s*)*)/u;
    const match=segment.match(pattern)||(inherited?segment.match(/^\s*(\d{1,2}|se)(?!\d)\s*((?:(?:pro|max|mini|plus|air|e)\b\s*)*)/u):null);
    if(match){result.push(match[1]+':'+match[2].replace(/\s+/gu,''));inherited=true;}else inherited=false;
  }
  return result;
}
export function adaptiveScore(query,text,{protectModel=false}={}){
  const raw=String(query||'').trim().toLowerCase();if(!raw)return 1;
  const games=new Set(),variants=new Set(deviceSearchVariants(raw,{games}));
  let candidate=text;
  if(games.size&&!gamingSearch(raw)&&norm(text).includes(norm(raw))){
    variants.clear();variants.add(raw);
  }else if(games.size){
    const gameText=gamingSearch(text);
    if(!gameText)return 0;
    candidate=gameWords(gameText);
    variants.clear();
    for(const game of games){
      if(supportsGames(game,gameText))variants.add(gameWords(game));
    }
    if(!variants.size)return 0;
  }else variants.add([...raw].map(c=>translit[c]??c).join(''));
  const target=normalized(candidate);
  let best=0;for(const v of variants){const q=normalized(v);if(!q.length)continue;
    if(protectModel&&q.includes('iphone')){const requested=iphoneVariants(v),supported=iphoneVariants(text);if(requested.length&&supported.length&&!requested.some(model=>supported.includes(model)))continue;const suffixes=['pro','max','mini','plus'];if(!requested.length||!supported.length){const querySuffix=suffixes.filter(x=>q.includes(x)).join('|');const targetSuffix=suffixes.filter(x=>target.includes(x)).join('|');if(querySuffix!==targetSuffix)continue;}}
    const qVersion=q.find((x,i)=>['4','5'].includes(x)&&q[i+1]==='g');const tVersion=target.find((x,i)=>['4','5'].includes(x)&&target[i+1]==='g');if(qVersion&&tVersion&&qVersion!==tVersion)continue;
    best=Math.max(best,scoreTokens(q,target));
  }return best;
}
export const adaptiveMatch=(query,text,options)=>adaptiveScore(query,text,options)>0;
