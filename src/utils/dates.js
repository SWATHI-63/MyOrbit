export function dateKey(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 10)
}

export function monthStartKey(date = new Date()) {
  return dateKey(new Date(date.getFullYear(), date.getMonth(), 1))
}