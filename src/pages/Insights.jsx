import { useMemo } from 'react'
import { ArrowDownRight, ArrowUpRight, CheckCircle2, Target, TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData } from '../context/DataContext.jsx'
import { dateKey, monthStartKey } from '../utils/dates.js'

const colors = ['#3478F6', '#53b5a3', '#f0a35a', '#a8a2eb', '#e47b8c', '#9cabb8']
const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export default function Insights() {
  const { records } = useData()
  const tasks = records.tasks || []
  const goals = records.goals || []
  const transactions = records.transactions || []
  const logs = records.habit_logs || []
  const paths = records.learning_paths || []
  const now = new Date()
  const sevenDaysAgo = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6))
  const monthStart = monthStartKey(now)
  const weeklyTasks = tasks.filter((task) => task.completedAt && dateKey(new Date(task.completedAt)) >= sevenDaysAgo)
  const activeGoals = goals.filter((goal) => Number(goal.progress || 0) < 100)
  const monthly = transactions.filter((item) => (item.transactionDate || '').slice(0, 10) >= monthStart)
  const expense = monthly.filter((item) => item.type !== 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const income = monthly.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now)
    date.setDate(now.getDate() - 6 + index)
    const key = dateKey(date)
    return { day: date.toLocaleDateString(undefined, { weekday: 'short' }), tasks: weeklyTasks.filter((task) => dateKey(new Date(task.completedAt)) === key).length, habits: logs.filter((log) => log.completedOn === key).length }
  }), [weeklyTasks, logs, now.toDateString()])
  const spendByCategory = Object.entries(monthly.filter((item) => item.type !== 'income').reduce((acc, item) => ({ ...acc, [item.category || 'Other']: (acc[item.category || 'Other'] || 0) + Number(item.amount || 0) }), {})).map(([name, value]) => ({ name, value }))

  return <section className="page-content">
    <header className="page-heading"><div><span className="eyebrow">YOUR ORBIT / REFLECTION</span><h1>Insights</h1><p>Notice the patterns. Celebrate the progress.</p></div></header>
    <div className="insight-stats"><div className="insight-stat"><span className="stat-icon blue"><CheckCircle2 size={18} /></span><span>Tasks completed this week</span><strong>{weeklyTasks.length}</strong></div><div className="insight-stat"><span className="stat-icon green"><TrendingUp size={18} /></span><span>Habit check-ins this week</span><strong>{logs.filter((log) => log.completedOn >= sevenDaysAgo).length}</strong></div><div className="insight-stat"><span className="stat-icon orange"><Target size={18} /></span><span>Goals in progress</span><strong>{activeGoals.length}</strong></div></div>
    <div className="insight-grid"><section className="panel insight-chart-panel"><div className="panel-heading"><div><span className="eyebrow">LAST 7 DAYS</span><h2>Activity rhythm</h2></div></div><div className="chart-wrap tall"><ResponsiveContainer width="100%" height="100%"><BarChart data={days} barGap={5}><CartesianGrid vertical={false} stroke="#eef1f6" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a94a5', fontSize: 11 }} dy={8} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} width={28} tick={{ fill: '#a0a8b6', fontSize: 10 }} /><Tooltip contentStyle={{ border: '1px solid #e8ecf3', borderRadius: 9 }} /><Bar dataKey="tasks" name="Tasks" fill="#3478F6" radius={[4, 4, 0, 0]} /><Bar dataKey="habits" name="Habits" fill="#7bc8b1" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
      <section className="panel insight-chart-panel"><div className="panel-heading"><div><span className="eyebrow">MONTH TO DATE</span><h2>Spending by category</h2></div></div>{spendByCategory.length ? <div className="insight-pie"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={spendByCategory} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={3}>{spendByCategory.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => money.format(value)} /></PieChart></ResponsiveContainer><div className="pie-center"><span>Spent</span><strong>{money.format(expense)}</strong></div></div> : <div className="empty-chart">Your spending breakdown will appear after you record transactions.</div>}{spendByCategory.length > 0 && <div className="category-legend">{spendByCategory.map((item, index) => <span key={item.name}><i style={{ background: colors[index % colors.length] }} />{item.name}<b>{money.format(item.value)}</b></span>)}</div>}</section>
      <section className="panel financial-summary"><div className="panel-heading"><div><span className="eyebrow">THIS MONTH</span><h2>Cash flow</h2></div></div><div className="flow-row"><span><ArrowDownRight size={16} />Income</span><strong>{money.format(income)}</strong></div><div className="flow-row"><span className="negative"><ArrowUpRight size={16} />Expenses</span><strong>{money.format(expense)}</strong></div><div className="flow-net"><span>Net</span><strong className={income - expense < 0 ? 'negative-text' : ''}>{money.format(income - expense)}</strong></div></section>
      <section className="panel learning-summary"><div className="panel-heading"><div><span className="eyebrow">GROWTH</span><h2>Learning paths</h2></div></div>{paths.length ? paths.map((path) => <div className="learning-progress-row" key={path.id}><div><strong>{path.title}</strong><span>{Number(path.progress || 0)}%</span></div><span className="progress-track"><i style={{ width: `${Math.min(100, Number(path.progress || 0))}%` }} /></span></div>) : <div className="empty-chart">Add a learning path to keep your momentum visible.</div>}</section></div>
    </section>
  }