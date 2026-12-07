import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { createRecord as create, deleteRecord as remove, listRecords, updateRecord as update } from '../services/data.js'

export const collections = ['tasks', 'goals', 'habits', 'habit_logs', 'learning_paths', 'transactions', 'notes']
const emptyRecords = Object.fromEntries(collections.map((name) => [name, []]))
const DataContext = createContext(null)

export function DataProvider({ children }) {
  const { user, ready } = useAuth()
  const [records, setRecords] = useState(emptyRecords)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!ready || !user) {
      setRecords(emptyRecords)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const entries = await Promise.all(collections.map(async (name) => [name, await listRecords(name)]))
      setRecords(Object.fromEntries(entries))
    } catch (caught) {
      setError(caught.message || 'Could not load your information.')
    } finally {
      setLoading(false)
    }
  }, [ready, user])

  useEffect(() => { refresh() }, [refresh])

  const createRecord = async (collection, values) => {
    const created = await create(collection, values)
    setRecords((current) => ({ ...current, [collection]: [created, ...current[collection]] }))
    return created
  }
  const updateRecord = async (collection, id, values) => {
    const updated = await update(collection, id, values)
    setRecords((current) => ({ ...current, [collection]: current[collection].map((record) => record.id === id ? updated : record) }))
    return updated
  }
  const deleteRecord = async (collection, id) => {
    await remove(collection, id)
    setRecords((current) => ({ ...current, [collection]: current[collection].filter((record) => record.id !== id) }))
  }

  return <DataContext.Provider value={{ records, loading, error, refresh, createRecord, updateRecord, deleteRecord }}>{children}</DataContext.Provider>
}

export function useData() {
  return useContext(DataContext)
}