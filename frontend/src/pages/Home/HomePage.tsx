import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { planningApi, profileApi } from '../../api/client'
import { CheckCircle2, Circle, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MealPlan } from '../../types'

function getWeekDates() {
  const today = new Date()
  const monday = new Date(today)
  const day = today.getDay()
  const diff = day === 0 ? -6 : 1 - day
  monday.setDate(today.getDate() + diff)
  const dates = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    dates.push(d.toISOString().split('T')[0])
  }
  return dates
}

const SLOT_EMOJI: Record<string, string> = { BREAKFAST: '🌅', LUNCH: '☀️', DINNER: '🌙' }

export default function HomePage() {
  const queryClient = useQueryClient()
  const dates = getWeekDates()
  const weekStart = dates[0]
  const todayStr = new Date().toISOString().split('T')[0]

  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: profileApi.get })
  const { data: plans = [] } = useQuery<MealPlan[]>({
    queryKey: ['week-plans', weekStart],
    queryFn: () => planningApi.week(weekStart),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => planningApi.updateStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['week-plans'] }),
  })

  const todayPlans = plans.filter(p => p.date === todayStr)
  const slots = ['BREAKFAST', 'LUNCH', 'DINNER'] as const

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {profile?.name} 👋
        </h2>
        <p className="text-gray-500 mt-1">Here's what's on your plate today</p>
      </div>

      {/* Today's meals */}
      <div className="grid grid-cols-3 gap-3">
        {slots.map(slot => {
          const plan = todayPlans.find(p => p.mealSlot === slot)
          const isCooked = plan?.status === 'COOKED'
          return (
            <div
              key={slot}
              className={`rounded-2xl p-4 border transition-all ${
                isCooked ? 'bg-green-50 border-green-200' : 'bg-white border-orange-100 shadow-sm'
              }`}
            >
              <div className="text-2xl mb-2">{SLOT_EMOJI[slot]}</div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{slot.toLowerCase()}</p>
              {plan?.recipe ? (
                <>
                  <p className="text-sm font-semibold text-gray-800 leading-tight">{plan.recipe.name}</p>
                  {plan.recipe.totalTimeMinutes && (
                    <p className="text-xs text-gray-400 mt-1">⏱ {plan.recipe.totalTimeMinutes}min</p>
                  )}
                  {!isCooked && (
                    <button
                      onClick={() => statusMutation.mutate({ id: plan.id, status: 'COOKED' })}
                      className="mt-2 text-xs text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1"
                    >
                      <Circle size={12} /> Mark done
                    </button>
                  )}
                  {isCooked && (
                    <span className="mt-2 text-xs text-green-600 font-medium flex items-center gap-1">
                      <CheckCircle2 size={12} /> Done!
                    </span>
                  )}
                </>
              ) : (
                <Link to="/plan" className="text-xs text-brand-500 hover:text-brand-600 font-medium flex items-center gap-1 mt-1">
                  <ExternalLink size={12} /> Plan meal
                </Link>
              )}
            </div>
          )
        })}
      </div>

      {/* Week overview */}
      <div>
        <h3 className="text-base font-bold text-gray-900 mb-3">This week</h3>
        <div className="space-y-2">
          {dates.map(date => {
            const dayPlans = plans.filter(p => p.date === date)
            const isToday = date === todayStr
            return (
              <div
                key={date}
                className={`rounded-xl px-4 py-3 flex items-center gap-3 ${
                  isToday ? 'bg-brand-50 border border-brand-200' : 'bg-white border border-gray-100'
                }`}
              >
                <div className="w-16 flex-shrink-0">
                  <p className={`text-xs font-bold ${isToday ? 'text-brand-600' : 'text-gray-400'}`}>
                    {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
                  </p>
                  <p className={`text-lg font-bold ${isToday ? 'text-brand-700' : 'text-gray-700'}`}>
                    {new Date(date + 'T00:00:00').getDate()}
                  </p>
                </div>
                <div className="flex gap-2 flex-1 overflow-hidden">
                  {slots.map(slot => {
                    const plan = dayPlans.find(p => p.mealSlot === slot)
                    return (
                      <div key={slot} className="flex-1 min-w-0">
                        <p className="text-xs text-gray-400">{SLOT_EMOJI[slot]}</p>
                        <p className="text-xs font-medium text-gray-700 truncate">
                          {plan?.recipe?.name ?? <span className="text-gray-300">—</span>}
                        </p>
                      </div>
                    )
                  })}
                </div>
                {dayPlans.length === 0 && (
                  <Link to="/plan" state={{ date }} className="text-xs text-brand-500 font-medium flex-shrink-0">
                    Plan →
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
