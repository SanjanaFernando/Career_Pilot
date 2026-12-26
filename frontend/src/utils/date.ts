/** "2026-01-05" -> "5 Jan" ; relative label for follow-ups */
export function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

export function daysFromToday(d: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(d + 'T00:00:00').getTime() - today.getTime()) / 86_400_000)
}
