const DB_NAME = 'remobile-workspace'
const STORE_NAME = 'data'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function readDatabaseValue<T>(key: string): Promise<T | undefined> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key)
    request.onsuccess = () => { resolve(request.result as T | undefined); database.close() }
    request.onerror = () => { reject(request.error); database.close() }
  })
}

export async function writeDatabaseValue(key: string, value: unknown): Promise<void> {
  return writeDatabaseValues([[key, value]])
}

export async function updateDatabase(
  keys: string[],
  update: (values: Record<string, unknown>) => [string, unknown][],
): Promise<void> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    const values: Record<string, unknown> = {}
    let remaining = keys.length
    let failure: unknown
    const write = () => {
      try {
        for (const [key, value] of update(values)) store.put(value, key)
      } catch (cause) {
        failure = cause
        transaction.abort()
      }
    }
    transaction.oncomplete = () => { database.close(); resolve() }
    transaction.onabort = () => { database.close(); reject(failure ?? transaction.error) }
    if (!remaining) write()
    keys.forEach(key => {
      const request = store.get(key)
      request.onsuccess = () => {
        values[key] = request.result
        remaining--
        if (!remaining) write()
      }
    })
  })
}

export function writeDatabaseValues(entries: [string, unknown][]) {
  return updateDatabase([], () => entries)
}
