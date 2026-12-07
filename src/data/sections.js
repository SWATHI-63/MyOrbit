import { BookOpen, CheckSquare, CircleDollarSign, Compass, Lightbulb, Target, TrendingUp } from 'lucide-react'

export const sections = [
  { id: 'overview', label: 'Overview', icon: Compass, group: 'Workspace' },
  { id: 'tasks', label: 'My day', icon: CheckSquare, group: 'Workspace', singular: 'task' },
  { id: 'goals', label: 'Goals', icon: Target, group: 'Workspace', singular: 'goal' },
  { id: 'habits', label: 'Habits', icon: TrendingUp, group: 'Workspace', singular: 'habit' },
  { id: 'learning_paths', label: 'Learning', icon: BookOpen, group: 'Growth', singular: 'learning path' },
  { id: 'transactions', label: 'Finance', icon: CircleDollarSign, group: 'Growth', singular: 'transaction' },
  { id: 'notes', label: 'My space', icon: Lightbulb, group: 'Growth', singular: 'note' },
  { id: 'insights', label: 'Insights', icon: TrendingUp, group: 'Growth' },
]

export const collectionConfig = {
  tasks: {
    title: 'My day', subtitle: 'Make room for what matters today.', icon: CheckSquare, noun: 'task',
    fields: [
      { name: 'title', label: 'Task name', required: true, placeholder: 'What needs to get done?' },
      { name: 'description', label: 'Details', type: 'textarea', placeholder: 'Add a little context' },
      { name: 'dueDate', label: 'Due date', type: 'date' },
      { name: 'dueTime', label: 'Time', type: 'time' },
      { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'], defaultValue: 'medium' },
      { name: 'category', label: 'Category', placeholder: 'Personal, work...' },
    ],
  },
  goals: {
    title: 'Goals', subtitle: 'Small steps, meaningful direction.', icon: Target, noun: 'goal',
    fields: [
      { name: 'title', label: 'Goal', required: true, placeholder: 'What are you working toward?' },
      { name: 'description', label: 'Why it matters', type: 'textarea' },
      { name: 'targetDate', label: 'Target date', type: 'date' },
      { name: 'category', label: 'Area', placeholder: 'Career, health...' },
      { name: 'progress', label: 'Progress', type: 'number', min: 0, max: 100, defaultValue: 0 },
    ],
  },
  habits: {
    title: 'Habits', subtitle: 'Consistency is built one day at a time.', icon: TrendingUp, noun: 'habit',
    fields: [
      { name: 'title', label: 'Habit', required: true, placeholder: 'e.g. Read for 20 minutes' },
      { name: 'description', label: 'A helpful reminder', type: 'textarea' },
      { name: 'frequency', label: 'Frequency', type: 'select', options: ['daily', 'weekdays', 'weekly'], defaultValue: 'daily' },
      { name: 'category', label: 'Area', placeholder: 'Wellbeing, learning...' },
    ],
  },
  learning_paths: {
    title: 'Learning hub', subtitle: 'Keep your curiosity moving forward.', icon: BookOpen, noun: 'learning path',
    fields: [
      { name: 'title', label: 'Skill or path', required: true, placeholder: 'What are you learning?' },
      { name: 'description', label: 'Notes', type: 'textarea' },
      { name: 'category', label: 'Topic', placeholder: 'Design, technology...' },
      { name: 'targetDate', label: 'Target date', type: 'date' },
      { name: 'progress', label: 'Progress', type: 'number', min: 0, max: 100, defaultValue: 0 },
    ],
  },
  transactions: {
    title: 'Finance', subtitle: 'A clearer view of where your money goes.', icon: CircleDollarSign, noun: 'transaction',
    fields: [
      { name: 'title', label: 'Description', required: true, placeholder: 'What was this for?' },
      { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: 0.01, required: true },
      { name: 'type', label: 'Type', type: 'select', options: ['expense', 'income'], defaultValue: 'expense' },
      { name: 'category', label: 'Category', placeholder: 'Food, housing...' },
      { name: 'transactionDate', label: 'Date', type: 'date', defaultToday: true },
    ],
  },
  notes: {
    title: 'My space', subtitle: 'A home for the ideas you want to keep.', icon: Lightbulb, noun: 'note',
    fields: [
      { name: 'title', label: 'Title', required: true, placeholder: 'Give this note a name' },
      { name: 'content', label: 'Your note', type: 'textarea', placeholder: 'Start with a thought...' },
      { name: 'category', label: 'Collection', placeholder: 'Ideas, personal...' },
    ],
  },
}