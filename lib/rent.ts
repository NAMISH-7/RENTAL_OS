export type RentDueInfo = {
  daysRemaining: number
  isOverdue: boolean
  isDueSoon: boolean // 0..6 days remaining (strictly < 7 days)
  label: string
}

export function getRentDueInfo(dueDate: string, today: string): RentDueInfo {
  const dueMs = Date.parse(`${dueDate}T00:00:00Z`)
  const todayMs = Date.parse(`${today}T00:00:00Z`)
  const daysRemaining = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24))
  const isOverdue = daysRemaining < 0
  const isDueSoon = daysRemaining >= 0 && daysRemaining < 7

  let label = `Due in ${daysRemaining} days`
  if (isOverdue) {
    const overdueDays = Math.abs(daysRemaining)
    label = `Overdue by ${overdueDays} day${overdueDays === 1 ? '' : 's'}`
  } else if (daysRemaining === 0) {
    label = 'Due today'
  } else if (daysRemaining === 1) {
    label = 'Due tomorrow'
  }

  return { daysRemaining, isOverdue, isDueSoon, label }
}
