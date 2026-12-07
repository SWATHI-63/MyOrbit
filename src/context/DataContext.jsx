import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { createRecord as create, deleteRecord as remove, grantAchievement as grant, listRecords, updateRecord as update } from '../services/data.js'
import { getQualifiedBadges } from '../data/achievements.js'

export const collections = ['tasks', 'goals', 'habits', 'habit_logs', 'learning_paths', 'transactions', 'notes', 'achievements']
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
    } catch (error_) {
      setError(error_.message || 'Could not load your information.')
    } finally {
      setLoading(false)
    }
  }, [ready, user])

  useEffect(() => { refresh() }, [refresh])

  const grantAchievement = useCallback(async (code) => {
    const achievement = await grant(code)
    if (!achievement) return
    setRecords((current) => ({ ...current, achievements: [achievement, ...current.achievements] }))
  }, [])

  useEffect(() => {
    if (loading || !user) return
    const earned = new Set((records.achievements || []).map((achievement) => achievement.code))
    const newlyEarned = getQualifiedBadges(records).filter((code) => !earned.has(code))
    newlyEarned.forEach((code) => {
      grantAchievement(code).catch((error_) => setError(error_.message || 'Could not save your badge.'))
    })
  }, [loading, user, records, grantAchievement])

  const createRecord = useCallback(async (collection, values) => {
    const created = await create(collection, values)
    setRecords((current) => ({ ...current, [collection]: [created, ...current[collection]] }))
    return created
  }, [])
  const updateRecord = useCallback(async (collection, id, values) => {
    const updated = await update(collection, id, values)
    setRecords((current) => ({ ...current, [collection]: current[collection].map((record) => record.id === id ? updated : record) }))
    return updated
  }, [])
  const deleteRecord = useCallback(async (collection, id) => {
    await remove(collection, id)
    setRecords((current) => ({ ...current, [collection]: current[collection].filter((record) => record.id !== id) }))
  }, [])

  const value = useMemo(() => ({ records, loading, error, refresh, createRecord, updateRecord, deleteRecord }), [records, loading, error, refresh, createRecord, updateRecord, deleteRecord])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  return useContext(DataContext)
}