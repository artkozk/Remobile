const aliases: Record<string, string> = {
  aple: 'apple iphone айфон', apple: 'apple iphone айфон', iphon: 'apple iphone айфон', iphone: 'apple iphone айфон', айфон: 'apple iphone',
  сяоми: 'xiaomi redmi', ксяоми: 'xiaomi redmi', xiaomi: 'xiaomi redmi сяоми', redmi: 'xiaomi redmi сяоми',
  самсунг: 'samsung', samsug: 'samsung', samsng: 'samsung', infnix: 'infinix', инфиникс: 'infinix',
  пс5: 'sony playstation ps5', ps5: 'sony playstation пс5', пс4: 'sony playstation ps4',
  иксбокс: 'xbox microsoft', xbox: 'xbox microsoft иксбокс', дисплей: 'дисплей экран тачскрин', экран: 'дисплей экран тачскрин',
  батарея: 'аккумулятор батарея', акб: 'аккумулятор батарея', джойстик: 'геймпад контроллер', геймпад: 'геймпад контроллер джойстик',
}

export function normalize(value: string): string {
  return value.toLowerCase().replace(/[ё]/g, 'е').replace(/[^a-zа-я0-9]+/gi, ' ').trim()
}

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const old = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = old
    }
  }
  return row[b.length]
}

export function fuzzyScore(query: string, source: string): number {
  const canonical = (value: string) => normalize(value)
    .replace(/\b(?:пс5|ps5|play station 5|playstation 5)\b/g, 'ps5')
    .replace(/\b(?:пс4|ps4|play station 4|playstation 4)\b/g, 'ps4')
    .replace(/\s+/g, ' ').trim()
  const q = canonical(query)
  const haystack = canonical(source)
  if (!q) return 1
  if (haystack.includes(q)) return 100 - Math.min(20, haystack.indexOf(q))
  const queryNumbers: string[] = q.match(/\d+/g) ?? []
  const sourceNumbers: string[] = haystack.match(/\d+/g) ?? []
  if (queryNumbers.some(number => !sourceNumbers.includes(number))) return 0
  const queryTokens = q.split(' ').flatMap(token => [token, ...(aliases[token]?.split(' ') ?? [])])
  const sourceTokens = haystack.split(' ')
  let matched = 0
  let score = 0
  for (const token of [...new Set(queryTokens)]) {
    if (token.length < 2) continue
    if (haystack.includes(token)) { matched++; score += 12; continue }
    const close = sourceTokens.some(word => token.length > 3 && levenshtein(token, word) <= 1)
    if (close) { matched++; score += 6 }
  }
  return matched ? score + matched * 2 : 0
}

export function fuzzyFilter<T>(items: readonly T[], query: string, text: (item: T) => string): T[] {
  if (!normalize(query)) return [...items]
  return items.map(item => ({ item, score: fuzzyScore(query, text(item)) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.item)
}

export function modelsMatch(partModels: string[], model: string): boolean {
  if (!partModels.length) return true
  const canonicalModel = (input: string) => normalize(input)
    .replace(/\b(?:пс5|ps5|play station 5|playstation 5)\b/g, 'playstation 5')
    .replace(/\b(?:пс4|ps4|play station 4|playstation 4)\b/g, 'playstation 4')
    .replace(/\s+/g, ' ')
    .trim()
  const needle = canonicalModel(model)
  return partModels.some(candidate => {
    const value = canonicalModel(candidate)
    return needle === value || needle.endsWith(' ' + value) || value.endsWith(' ' + needle)
  })
}

export const money = (value: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value) + ' ₽'
export const shortDate = (value: string) => {
  if (!value || Number.isNaN(new Date(value).getTime())) return '—'
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}
