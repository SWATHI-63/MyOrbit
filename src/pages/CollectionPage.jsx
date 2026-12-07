import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, Clock3, List, Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react'
import { collectionConfig } from '../data/sections.js'
import { useData } from '../context/DataContext.jsx'
import Modal from '../components/Modal.jsx'
import { dateKey } from '../utils/dates.js'

const today = dateKey
const formatDate = (value) => value ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''
const formatMoney = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const filterOptions = { tasks: ['all', 'pending', 'completed'], transactions: ['all', 'expense', 'income'], goals: ['all', 'active', 'completed'] }

function matchesFilter(collection, item, filter) {
  if (filter === 'all') return true
  if (collection === 'tasks') return item.status === filter
  if (collection === 'transactions') return item.type === filter
  if (collection === 'goals') return filter === 'completed' ? Number(item.progress) >= 100 : Number(item.progress) < 100
  return true
}

function ItemMeta({ collection, item }) {
  return <div className="item-meta">
    {item.category && <span className="meta-chip">{item.category}</span>}
    {item.dueDate && <span className="meta-text"><CalendarDays size={13} />{formatDate(item.dueDate)}{item.dueTime ? ` · ${item.dueTime}` : ''}</span>}
    {item.targetDate && <span className="meta-text"><CalendarDays size={13} />Target {formatDate(item.targetDate)}</span>}
    {item.frequency && <span className="meta-text"><Clock3 size={13} />{item.frequency}</span>}
    {collection === 'tasks' && item.priority && <span className={`priority-tag ${item.priority}`}>{item.priority}</span>}
    {collection === 'transactions' && <span className={`transaction-amount ${item.type}`}>{item.type === 'income' ? '+' : '-'}{formatMoney.format(Number(item.amount || 0))}</span>}
    {collection === 'transactions' && item.transactionDate && <span className="meta-text"><CalendarDays size={13} />{formatDate(item.transactionDate)}</span>}
  </div>
}

function CollectionItem({ collection, item, habitLogs, onToggleTask, onToggleHabit, onEdit, onPin, onDelete }) {
  const doneToday = collection === 'habits' && habitLogs.some((entry) => entry.habitId === item.id && entry.completedOn === today())
  const completedTask = item.status === 'completed'
  return <article className={`item-row ${completedTask ? 'is-complete' : ''}`}>
    {collection === 'tasks' && <button className={`task-check ${completedTask ? 'checked' : ''}`} onClick={() => onToggleTask(item)} aria-label={completedTask ? 'Mark task pending' : 'Complete task'}>{completedTask ? <Check size={15} /> : <Circle size={19} />}</button>}
    {collection === 'habits' && <button className={`task-check ${doneToday ? 'checked' : ''}`} onClick={() => onToggleHabit(item)} aria-label={doneToday ? 'Unmark habit today' : 'Complete habit today'}>{doneToday ? <Check size={15} /> : <Circle size={19} />}</button>}
    <div className="item-main">
      <div className="item-title-line"><h3>{item.title}</h3>{collection === 'notes' && item.pinned && <Pin size={14} className="pin-indicator" />}</div>
      {(item.description || item.content) && <p className="item-description">{item.description || item.content}</p>}
      <ItemMeta collection={collection} item={item} />
      {(collection === 'goals' || collection === 'learning_paths') && <div className="progress-line"><span><i style={{ width: `${Math.min(100, Number(item.progress || 0))}%` }} /></span><b>{Number(item.progress || 0)}%</b></div>}
    </div>
    {collection === 'habits' && <span className={`today-label ${doneToday ? 'is-done' : ''}`}>{doneToday ? 'Done today' : 'Today'}</span>}
    {collection === 'tasks' && completedTask && <span className="status-label"><CheckCircle2 size={14} />Done</span>}
    <div className="item-actions">
      {collection === 'notes' && <button className={`icon-button ${item.pinned ? 'is-pinned' : ''}`} onClick={() => onPin(item)} title={item.pinned ? 'Unpin note' : 'Pin note'} aria-label={item.pinned ? 'Unpin note' : 'Pin note'}><Pin size={16} /></button>}
      <button className="icon-button edit-action" onClick={() => onEdit(item)} title="Edit" aria-label={`Edit ${item.title}`}><Pencil size={15} /></button>
      <button className="icon-button delete-action" onClick={() => onDelete(item)} title="Delete" aria-label={`Delete ${item.title}`}><Trash2 size={16} /></button>
    </div>
  </article>
}

export default function CollectionPage({ collection, searchTerm = '', quickAdd = false, onQuickAddHandled }) {
  const config = collectionConfig[collection]
  const { records, createRecord, updateRecord, deleteRecord } = useData()
  const items = records[collection] || []
  const [dialog, setDialog] = useState(null)
  const [filter, setFilter] = useState('all')
  const [localSearch, setLocalSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [viewMode, setViewMode] = useState('list')
  const [weekOffset, setWeekOffset] = useState(0)
  const query = `${searchTerm} ${localSearch}`.trim().toLowerCase()
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + index + weekOffset * 7)
    return { key: dateKey(date), day: date.toLocaleDateString(undefined, { weekday: 'short' }), date: date.getDate(), fullDate: date }
  })

  useEffect(() => {
    if (quickAdd) {
      setDialog({})
      onQuickAddHandled?.()
    }
  }, [quickAdd, onQuickAddHandled])

  const visibleItems = useMemo(() => items.filter((item) => {
    const matchesText = !query || [item.title, item.description, item.content, item.category].some((value) => value?.toLowerCase().includes(query))
    const matchesItemFilter = matchesFilter(collection, item, filter)
    return matchesText && matchesItemFilter
  }).sort((a, b) => {
    if (collection === 'notes') return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.createdAt || '').localeCompare(a.createdAt || '')
    if (collection === 'tasks') return (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
    return (b.createdAt || '').localeCompare(a.createdAt || '')
  }), [items, query, filter, collection])

  const openNew = () => setDialog({})
  const save = async (values) => {
    setSaving(true)
    try {
      const prepared = { ...values }
      if (prepared.progress !== undefined) prepared.progress = Number(prepared.progress || 0)
      if (prepared.amount !== undefined) prepared.amount = Number(prepared.amount)
      if (collection === 'tasks') prepared.status = dialog.id ? dialog.status : 'pending'
      if (collection === 'goals') prepared.status = Number(prepared.progress) >= 100 ? 'completed' : 'active'
      if (collection === 'habits') prepared.status = 'active'
      if (collection === 'learning_paths') prepared.status = 'active'
      if (dialog.id) await updateRecord(collection, dialog.id, prepared)
      else await createRecord(collection, prepared)
    } finally { setSaving(false) }
  }

  const toggleTask = async (item) => {
    const completed = item.status !== 'completed'
    await updateRecord(collection, item.id, { status: completed ? 'completed' : 'pending', completedAt: completed ? new Date().toISOString() : null })
  }
  const toggleHabit = async (item) => {
    const log = (records.habit_logs || []).find((entry) => entry.habitId === item.id && entry.completedOn === today())
    if (log) await deleteRecord('habit_logs', log.id)
    else await createRecord('habit_logs', { habitId: item.id, completedOn: today() })
  }
  const togglePin = (item) => updateRecord(collection, item.id, { pinned: !item.pinned })
  const removeItem = async (item) => {
    if (window.confirm(`Delete “${item.title}”? This cannot be undone.`)) await deleteRecord(collection, item.id)
  }
  const runAction = async (action) => {
    setActionError('')
    try { await action() } catch (error_) { setActionError(error_.message || 'That action could not be completed. Try again.') }
  }
  const isCalendarView = collection === 'tasks' && viewMode === 'week'
  let itemsContent
  if (isCalendarView) {
    itemsContent = <div className="calendar-board">
      <div className="calendar-heading"><div><span className="eyebrow">WEEKLY PLAN</span><strong>{formatDate(weekDays[0].key)} – {formatDate(weekDays[6].key)}</strong></div><div><button className="icon-button" onClick={() => setWeekOffset(weekOffset - 1)} aria-label="Previous week"><ChevronLeft size={17} /></button><button className="icon-button" onClick={() => setWeekOffset(weekOffset + 1)} aria-label="Next week"><ChevronRight size={17} /></button></div></div>
      <div className="calendar-days">{weekDays.map((day) => <div className={`calendar-day ${day.key === today() ? 'is-today' : ''}`} key={day.key}><span>{day.day}</span><strong>{day.date}</strong><button className="calendar-add" aria-label={`Add task for ${day.day} ${day.date}`} onClick={() => setDialog({ dueDate: day.key })}><Plus size={13} /></button><div className="calendar-day-items">{visibleItems.filter((item) => item.dueDate === day.key).map((item) => <button className={`calendar-task ${item.priority || 'medium'} ${item.status === 'completed' ? 'completed' : ''}`} key={item.id} onClick={() => setDialog(item)} title={item.title}>{item.title}</button>)}</div></div>)}</div>
    </div>
  } else if (visibleItems.length === 0) {
    itemsContent = <div className="empty-state"><span className="empty-icon"><config.icon size={22} /></span><h2>{items.length ? 'Nothing matches that search' : `Your ${config.noun}s start here`}</h2><p>{items.length ? 'Try another phrase or change the filter.' : `Add a ${config.noun} and give it a place in your orbit.`}</p>{!items.length && <button className="button-secondary" onClick={openNew}><Plus size={16} />Create your first {config.noun}</button>}</div>
  } else {
    itemsContent = <div className={`items-list ${collection === 'notes' ? 'notes-grid' : ''}`}>
      {visibleItems.map((item) => <CollectionItem key={item.id} collection={collection} item={item} habitLogs={records.habit_logs || []} onToggleTask={(record) => runAction(() => toggleTask(record))} onToggleHabit={(record) => runAction(() => toggleHabit(record))} onEdit={setDialog} onPin={(record) => runAction(() => togglePin(record))} onDelete={(record) => runAction(() => removeItem(record))} />)}
    </div>
  }

  return <section className="page-content">
    <header className="page-heading">
      <div><span className="eyebrow">YOUR ORBIT / {config.title.toUpperCase()}</span><h1>{config.title}</h1><p>{config.subtitle}</p></div>
      <button className="button-primary" onClick={openNew}><Plus size={17} />Add {config.noun}</button>
    </header>
    <div className="collection-toolbar">
      <label className="search-control"><Search size={16} /><input placeholder={`Search ${config.title.toLowerCase()}...`} value={localSearch} onChange={(event) => setLocalSearch(event.target.value)} /></label>
      <div className="toolbar-controls">
        {collection === 'tasks' && <div className="filter-tabs view-switch" aria-label="Task view"><button className={viewMode === 'list' ? 'selected' : ''} onClick={() => setViewMode('list')}><List size={14} />List</button><button className={viewMode === 'week' ? 'selected' : ''} onClick={() => setViewMode('week')}><CalendarDays size={14} />Week</button></div>}
        <div className="filter-tabs" aria-label="Filter items">
          {(filterOptions[collection] || ['all']).map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1)}</button>)}
        </div>
      </div>
    </div>
    {actionError && <p className="form-error" role="alert">{actionError}</p>}
    {itemsContent}
    <Modal open={dialog !== null} onClose={() => setDialog(null)} title={`${dialog?.id ? 'Edit' : 'Add'} ${config.noun}`} fields={config.fields} initial={dialog || {}} onSave={save} saving={saving} />
  </section>
}