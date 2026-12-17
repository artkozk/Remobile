const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' })
export function reportDay(value?: string) {
  if (!value) return ''
  const at = Date.parse(value)
  return Number.isFinite(at) ? calendar.format(at) : ''
}
