import { useMemo } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Check, CheckCircle2, CircleDollarSign, Clock3, Flame, Plus, Target } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData } from '../context/DataContext.jsx'
import { badges } from '../data/achievements.js'
import { dateKey, monthStartKey } from '../utils/dates.js'

const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const formatShortDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

function getCurrentHabitStreak(habits, logs, today) {
  return habits.reduce((best, habit) => {
    const days = new Set(logs.filter((entry) => entry.habitId === habit.id).map((entry) => entry.completedOn))
    const cursor = new Date(today)
    if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1)
    let streak = 0
    while (days.has(dateKey(cursor))) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }
    return Math.max(best, streak)
  }, 0)
}

function getGreeting(hour) {
  if (hour < 12) return 'morning'
  if (hour < 18) return 'afternoon'
  return 'evening'
}

export default function Dashboard({ onNavigate, onQuickAdd, user }) {
  const { records, loading } = useData()
  const now = new Date()
  const today = dateKey(now)
  const monthStart = monthStartKey(now)
  const tasks = records.tasks || []
  const goals = records.goals || []
  const habits = records.habits || []
  const transactions = records.transactions || []
  const paths = records.learning_paths || []
  const pending = tasks.filter((task) => task.status !== 'completed')
  const done = tasks.filter((task) => task.status === 'completed')
  const activeGoals = goals.filter((goal) => Number(goal.progress || 0) < 100)
  const monthTransactions = transactions.filter((item) => (item.transactionDate || '').slice(0, 10) >= monthStart)
  const expenses = monthTransactions.filter((item) => item.type !== 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const income = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const habitLogs = (records.habit_logs || []).filter((entry) => entry.completedOn >= dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)))
  const currentStreak = getCurrentHabitStreak(habits, records.habit_logs || [], now)
  const greeting = getGreeting(now.getHours())
  const averageLearning = paths.length ? Math.round(paths.reduce((sum, path) => sum + Number(path.progress || 0), 0) / paths.length) : 0

  const weekData = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now)
    day.setDate(now.getDate() - (6 - index))
    const key = dateKey(day)
    return { day: day.toLocaleDateString(undefined, { weekday: 'short' }), completed: done.filter((task) => task.completedAt && dateKey(new Date(task.completedAt)) === key).length, planned: tasks.filter((task) => task.dueDate === key).length }
  }), [tasks, done, now.toDateString()])
  const upcoming = pending.filter((task) => task.dueDate && task.dueDate >= today).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4)
  const dueToday = pending.filter((task) => task.dueDate === today)
  const categorySpending = Object.entries(monthTransactions.filter((item) => item.type !== 'income').reduce((acc, item) => ({ ...acc, [item.category || 'Other']: (acc[item.category || 'Other'] || 0) + Number(item.amount || 0) }), {})).map(([name, value]) => ({ name, value }))
  const firstName = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'there'
  const earnedBadges = new Set((records.achievements || []).map((achievement) => achievement.code))

  return <section className="page-content dashboard-page">
    <header className="page-heading dashboard-heading"><div><span className="eyebrow">{formatShortDate(today).toUpperCase()}</span><h1>Good {greeting}, {firstName}</h1><p>A little progress, every day. Here’s your orbit at a glance.</p></div><button className="button-primary" onClick={() => onQuickAdd('tasks')}><Plus size={17} />Plan your day</button></header>
    {loading && <div className="loading-line"><span />Pulling your orbit together...</div>}
    <div className="stat-grid">
      <button className="stat-card" onClick={() => onNavigate('tasks')}><span className="stat-icon blue"><CheckCircle2 size={18} /></span><span className="stat-caption">Tasks completed</span><strong>{done.length}<small> / {tasks.length}</small></strong><span className="stat-foot">{pending.length} still on your list</span></button>
      <button className="stat-card" onClick={() => onNavigate('goals')}><span className="stat-icon orange"><Target size={18} /></span><span className="stat-caption">Active goals</span><strong>{activeGoals.length}</strong><span className="stat-foot">{goals.length ? 'Keep your focus close' : 'Add your first milestone'}</span></button>
      <button className="stat-card" onClick={() => onNavigate('habits')}><span className="stat-icon green"><Flame size={18} /></span><span className="stat-caption">Current habit streak</span><strong>{currentStreak}<small>{currentStreak === 1 ? ' day' : ' days'}</small></strong><span className="stat-foot">{habitLogs.length} check-ins this week across {habits.length} habits</span></button>
      <button className="stat-card" onClick={() => onNavigate('learning_paths')}><span className="stat-icon lilac"><BookOpen size={18} /></span><span className="stat-caption">Learning progress</span><strong>{averageLearning}<small>% average</small></strong><span className="stat-foot">Across {paths.length} learning paths</span></button>
    </div>
    <section className="panel badge-panel">
      <div className="panel-heading"><div><span className="eyebrow">MILESTONES</span><h2>Your badges</h2></div><span className="badge-count">{earnedBadges.size} / {badges.length} earned</span></div>
      <div className="badge-grid">{badges.map((badge) => {
        const Icon = badge.icon
        const progress = Math.min(badge.progress(records), badge.target)
        const earned = earnedBadges.has(badge.code) || progress >= badge.target
        return <article className={`badge-card ${earned ? 'earned' : 'locked'}`} key={badge.code}>
          <span className="badge-icon"><Icon size={17} /></span>
          <span className="badge-copy"><strong>{badge.title}</strong><small>{earned ? 'Earned' : badge.detail}</small></span>
          {!earned && <span className="badge-progress">{progress}/{badge.target}</span>}
        </article>
      })}</div>
    </section>
    <div className="dashboard-grid">
      <section className="panel productivity-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR RHYTHM</span><h2>Weekly productivity</h2></div><button className="subtle-link" onClick={() => onNavigate('insights')}>View insights <ArrowRight size={14} /></button></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekData} barGap={5}><CartesianGrid vertical={false} stroke="#eef1f6" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a94a5', fontSize: 11 }} dy={8} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} width={25} tick={{ fill: '#a0a8b6', fontSize: 10 }} /><Tooltip cursor={{ fill: '#f5f7fb' }} contentStyle={{ border: '1px solid #e8ecf3', borderRadius: 9, boxShadow: '0 8px 24px #17254412' }} /><Bar dataKey="completed" name="Completed" fill="#3478F6" radius={[4, 4, 0, 0]} maxBarSize={20} /><Bar dataKey="planned" name="Due" fill="#dbe7ff" radius={[4, 4, 0, 0]} maxBarSize={20} /></BarChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="legend-blue" />Completed</span><span><i className="legend-pale" />Due</span></div></section>
      <section className="panel schedule-panel"><div className="panel-heading"><div><span className="eyebrow">ON THE HORIZON</span><h2>Coming up</h2></div><button className="subtle-link" onClick={() => onNavigate('tasks')}>All tasks <ArrowRight size={14} /></button></div><div className="schedule-list">{upcoming.length ? upcoming.map((task) => <div className="schedule-item" key={task.id}><span className={`schedule-pin ${task.priority || 'medium'}`} /><div className="schedule-copy"><strong>{task.title}</strong><span>{task.category || 'Personal'}{task.dueTime ? ` · ${task.dueTime}` : ''}</span></div><time>{task.dueDate === today ? 'Today' : formatShortDate(task.dueDate)}</time></div>) : <div className="mini-empty"><CalendarDays size={21} /><span>No upcoming deadlines. Your calendar has some breathing room.</span></div>}</div><div className="today-strip"><span><Clock3 size={15} />Today’s list</span><strong>{dueToday.length} {dueToday.length === 1 ? 'task' : 'tasks'}</strong></div></section>
      <section className="panel finance-panel"><div className="panel-heading"><div><span className="eyebrow">THIS MONTH</span><h2>Money snapshot</h2></div><button className="subtle-link" onClick={() => onNavigate('transactions')}>Open finance <ArrowRight size={14} /></button></div><div className="money-total"><span>Spent this month</span><strong>{currency.format(expenses)}</strong></div><div className="finance-inout"><div><span className="finance-label"><ArrowDownRight size={14} />Income</span><strong>{currency.format(income)}</strong></div><div><span className="finance-label expense"><ArrowUpRight size={14} />Expenses</span><strong>{currency.format(expenses)}</strong></div></div>{categorySpending.length ? <div className="spending-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categorySpending} dataKey="value" nameKey="name" innerRadius={30} outerRadius={48} paddingAngle={3}>{categorySpending.map((item, index) => <Cell key={item.name} fill={['#3478F6', '#54b7a5', '#f3a75d', '#a8a2eb', '#e47b8c'][index % 5]} />)}</Pie><Tooltip formatter={(value) => currency.format(value)} /></PieChart></ResponsiveContainer><div className="spending-categories">{categorySpending.slice(0, 3).map((item, index) => <span key={item.name}><i style={{ background: ['#3478F6', '#54b7a5', '#f3a75d'][index] }} />{item.name}</span>)}</div></div> : <div className="finance-empty"><CircleDollarSign size={17} />Log transactions to see your spending breakdown.</div>}</section>
      <section className="panel focus-panel"><div className="panel-heading"><div><span className="eyebrow">QUICK ACCESS</span><h2>Make a little progress</h2></div></div><div className="quick-actions"><button onClick={() => onQuickAdd('tasks')}><span className="quick-icon blue"><Check size={17} /></span><span><strong>Add a task</strong><small>Clear one thing off your mind</small></span><Plus size={16} /></button><button onClick={() => onQuickAdd('goals')}><span className="quick-icon orange"><Target size={17} /></span><span><strong>Set a goal</strong><small>Choose what you’re moving toward</small></span><Plus size={16} /></button><button onClick={() => onQuickAdd('notes')}><span className="quick-icon green"><BookOpen size={17} /></span><span><strong>Capture an idea</strong><small>Keep a thought close at hand</small></span><Plus size={16} /></button></div></section>
    </div>
  </section>
}