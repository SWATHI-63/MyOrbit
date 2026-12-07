import { supabase } from './supabase.js'

const STORAGE_PREFIX = 'myorbit:v1:'

const toCamel = (key) => key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
const toSnake = (key) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)

function fromDatabase(record) {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [toCamel(key), value]))
}

function toDatabase(record) {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [toSnake(key), value]))
}

function readLocal(collection) {
  try {
    return JSON.parse(localStorage.getItem(`${STORAGE_PREFIX}${collection}`) || '[]')
  } catch {
    return []
  }
}

function writeLocal(collection, records) {
  localStorage.setItem(`${STORAGE_PREFIX}${collection}`, JSON.stringify(records))
}

export async function listRecords(collection) {
  if (!supabase) return readLocal(collection)
  const { data, error } = await supabase.from(collection).select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data.map(fromDatabase)
}

export async function createRecord(collection, values) {
  const record = { ...values }
  if (!supabase) {
    const records = readLocal(collection)
    const created = { ...record, id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    writeLocal(collection, [created, ...records])
    return created
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  const { data, error } = await supabase.from(collection).insert(toDatabase({ ...record, userId: user.id })).select().single()
  if (error) throw error
  return fromDatabase(data)
}

export async function updateRecord(collection, id, values) {
  if (!supabase) {
    const records = readLocal(collection)
    const updated = records.map((record) => record.id === id ? { ...record, ...values, updatedAt: new Date().toISOString() } : record)
    writeLocal(collection, updated)
    return updated.find((record) => record.id === id)
  }

  const { data, error } = await supabase.from(collection).update(toDatabase(values)).eq('id', id).select().single()
  if (error) throw error
  return fromDatabase(data)
}

export async function deleteRecord(collection, id) {
  if (!supabase) {
    writeLocal(collection, readLocal(collection).filter((record) => record.id !== id))
    return
  }
  const { error } = await supabase.from(collection).delete().eq('id', id)
  if (error) throw error
}

export async function grantAchievement(code) {
  if (!supabase) {
    const records = readLocal('achievements')
    if (records.some((record) => record.code === code)) return null
    const created = { id: crypto.randomUUID(), code, earnedAt: new Date().toISOString(), createdAt: new Date().toISOString() }
    writeLocal('achievements', [created, ...records])
    return created
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  const { data, error } = await supabase.from('achievements')
    .upsert(toDatabase({ userId: user.id, code, earnedAt: new Date().toISOString() }), { onConflict: 'user_id,code', ignoreDuplicates: true })
    .select()
    .maybeSingle()
  if (error) throw error
  return data ? fromDatabase(data) : null
}