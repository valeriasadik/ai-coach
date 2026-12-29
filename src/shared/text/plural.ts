/** "1 workout", "4 workouts". `many` is for words that do not just take an "s". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}
