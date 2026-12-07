import { BookOpen, Check, Flame, Lightbulb, Sparkles, Target, Trophy } from 'lucide-react'

export const badges = [
  { code: 'first_task', title: 'First Orbit', detail: 'Add your first task', icon: Check, progress: (records) => (records.tasks || []).length, target: 1 },
  { code: 'ten_tasks_done', title: 'Momentum', detail: 'Complete 10 tasks', icon: Sparkles, progress: (records) => (records.tasks || []).filter((task) => task.status === 'completed').length, target: 10 },
  { code: 'first_goal', title: 'North Star', detail: 'Set your first goal', icon: Target, progress: (records) => (records.goals || []).length, target: 1 },
  { code: 'goal_complete', title: 'Milestone', detail: 'Complete a goal', icon: Trophy, progress: (records) => (records.goals || []).some((goal) => Number(goal.progress || 0) >= 100) ? 1 : 0, target: 1 },
  { code: 'seven_checkins', title: 'Steady Orbit', detail: 'Log 7 habit check-ins', icon: Flame, progress: (records) => (records.habit_logs || []).length, target: 7 },
  { code: 'first_learning_path', title: 'Curious Mind', detail: 'Start a learning path', icon: BookOpen, progress: (records) => (records.learning_paths || []).length, target: 1 },
  { code: 'first_note', title: 'Bright Idea', detail: 'Save your first note', icon: Lightbulb, progress: (records) => (records.notes || []).length, target: 1 },
]

export function getQualifiedBadges(records) {
  return badges.filter((badge) => badge.progress(records) >= badge.target).map((badge) => badge.code)
}