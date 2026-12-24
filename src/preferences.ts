const memory = new Map<string, string>()
export function save(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem('cb2.' + key, value)
  } catch {
    // Private browsing can block storage. Preferences still live in memory.
  }
}
export function read(key: string, defaultValue = '') {
  if (memory.has(key)) return memory.get(key)!
  try {
    return localStorage.getItem('cb2.' + key) ?? defaultValue
  } catch {
    // Private browsing can block storage. Preferences still live in memory.
    return defaultValue
  }
}
export const difficulties = ['Locker', 'Normal', 'Wild']
