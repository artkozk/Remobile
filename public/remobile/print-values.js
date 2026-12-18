const code128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
export function code128Bars(value) {
    if (!/^[ -~]{1,32}$/.test(value))
        return null;
    const codes = Array.from(value, character => character.charCodeAt(0) - 32);
    const checksum = codes.reduce((sum, code, index) => sum + code * (index + 1), 104) % 103;
    const bars = [];
    let x = 10;
    for (const code of [104, ...codes, checksum, 106]) {
        Array.from(code128[code], Number).forEach((width, index) => {
            if (index % 2 === 0)
                bars.push({ x, width });
            x += width;
        });
    }
    return { width: x + 10, bars };
}
const numberFormat = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const printAmount = (amount) => numberFormat.format(amount);
export const validCustomerId = value => typeof value === 'string' && /^[1-9]\d{7}$/.test(value);
export function cabinetAddress(origin) {
    try {
        const url = new URL(origin);
        if (url.protocol === 'https:' && (origin === url.origin || origin === url.origin + '/'))
            return url.origin + '/cabinet/';
    } catch { /* Missing or malformed portal configuration. */ }
    return '';
}
const dates = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Moscow' });
export const printDate = (value) => value && Number.isFinite(Date.parse(value)) ? dates.format(new Date(value)) : '';
const small = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const hundreds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
const scales = [['рубль', 'рубля', 'рублей'], ['тысяча', 'тысячи', 'тысяч'], ['миллион', 'миллиона', 'миллионов'], ['миллиард', 'миллиарда', 'миллиардов'], ['триллион', 'триллиона', 'триллионов']];
function form(value, words) {
    if (value % 100 >= 11 && value % 100 <= 14)
        return words[2];
    if (value % 10 === 1)
        return words[0];
    return value % 10 >= 2 && value % 10 <= 4 ? words[1] : words[2];
}
export function amountInWords(amount) {
    const cents = Math.round(Math.abs(amount) * 100);
    const rubles = Math.floor(cents / 100);
    const words = [form(rubles, scales[0])];
    for (let value = rubles, level = 0; value > 0 && scales[level]; value = Math.floor(value / 1000), level++) {
        const group = value % 1000;
        if (!group)
            continue;
        const twoDigits = group % 100;
        const units = twoDigits < 20 ? twoDigits : twoDigits % 10;
        const single = level === 1 && units === 1 ? 'одна' : level === 1 && units === 2 ? 'две' : small[units];
        words.unshift(hundreds[Math.floor(group / 100)], twoDigits >= 20 ? tens[Math.floor(twoDigits / 10)] : '', single, level ? form(group, scales[level]) : '');
    }
    if (!rubles)
        words.unshift('ноль');
    if (amount < 0)
        words.unshift('минус');
    const kopecks = cents % 100;
    const text = [...words, String(kopecks).padStart(2, '0'), form(kopecks, ['копейка', 'копейки', 'копеек'])].filter(Boolean).join(' ');
    return text.charAt(0).toLocaleUpperCase('ru-RU') + text.slice(1);
}
