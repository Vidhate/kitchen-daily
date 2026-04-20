import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { suggestionsApi, planningApi } from '../../api/client'
import { Recipe } from '../../types'
import { ChevronLeft, ChevronRight, Shuffle, Check, Loader2, Sparkles, Clock, ChefHat, UtensilsCrossed } from 'lucide-react'

const SLOTS = ['BREAKFAST', 'LUNCH', 'DINNER'] as const
type Slot = typeof SLOTS[number]

const SLOT_LABEL: Record<Slot, string> = { BREAKFAST: '🌅 Breakfast', LUNCH: '☀️ Lunch', DINNER: '🌙 Dinner' }
const SLOT_BG: Record<Slot, string> = {
  BREAKFAST: 'from-amber-400 to-orange-400',
  LUNCH: 'from-yellow-400 to-amber-400',
  DINNER: 'from-orange-500 to-red-400',
}

function getTodayStr() {
  return new Date().toISOString().split('T')[0]
}

function getTomorrowStr() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0]
}

function RecipeCardView({ recipe, direction }: { recipe: Recipe; direction: number }) {
  return (
    <motion.div
      key={recipe.id}
      initial={{ opacity: 0, x: direction * 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: direction * -40 }}
      transition={{ duration: 0.22 }}
      className="h-full flex flex-col"
    >
      {recipe.isEatingOut ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
          <div className="text-5xl mb-3">🍽️</div>
          <h3 className="font-bold text-gray-900 text-base">Eat Out</h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">Order in or head to your favourite spot</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-bold text-gray-900 text-sm leading-tight flex-1">{recipe.name}</h3>
            <div className="flex flex-col gap-1 flex-shrink-0">
              {recipe.isNew && (
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                  <Sparkles size={10} />New
                </span>
              )}
              {recipe.sourceType === 'AI_GENERATED' && !recipe.isNew && (
                <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">AI</span>
              )}
            </div>
          </div>

          {recipe.cuisineType && (
            <p className="text-xs text-brand-600 font-medium mb-2">{recipe.cuisineType}</p>
          )}

          {recipe.description && (
            <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">{recipe.description}</p>
          )}

          <div className="mt-auto flex flex-wrap gap-2 text-xs text-gray-500">
            {recipe.totalTimeMinutes != null && (
              <span className="flex items-center gap-1"><Clock size={11} />{recipe.totalTimeMinutes}min</span>
            )}
            {recipe.difficulty && (
              <span className="flex items-center gap-1"><ChefHat size={11} />{recipe.difficulty.toLowerCase()}</span>
            )}
            {recipe.servings && (
              <span>👤 {recipe.servings}</span>
            )}
          </div>

          {recipe.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {recipe.tags.slice(0, 3).map(t => (
                <span key={t} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{t}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

function MealDeck({
  slot,
  date,
  selectedId,
  onSelect,
}: {
  slot: Slot
  date: string
  selectedId: string | null
  onSelect: (recipe: Recipe) => void
}) {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)

  const { data: deck = [], isLoading, isError } = useQuery<Recipe[]>({
    queryKey: ['suggestions', date, slot],
    queryFn: () => suggestionsApi.get(date, slot),
    staleTime: 1000 * 60 * 5,
  })

  useEffect(() => { setIndex(0) }, [date, slot])

  if (isLoading) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-2 text-gray-400">
        <Loader2 size={24} className="animate-spin text-brand-400" />
        <span className="text-xs">Loading suggestions…</span>
      </div>
    )
  }

  if (isError || deck.length === 0) {
    return (
      <div className="flex flex-col h-full items-center justify-center text-gray-400 text-xs text-center px-2">
        <UtensilsCrossed size={24} className="mb-2 text-gray-300" />
        Could not load suggestions
      </div>
    )
  }

  const current = deck[index % deck.length]
  const isSelected = selectedId === current.id

  const prev = () => {
    setDirection(-1)
    setIndex(i => (i - 1 + deck.length) % deck.length)
  }
  const next = () => {
    setDirection(1)
    setIndex(i => (i + 1) % deck.length)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Card area */}
      <div className="flex-1 relative overflow-hidden rounded-2xl border-2 transition-all duration-200 bg-white"
        style={{ borderColor: isSelected ? '#f97316' : '#f3f4f6' }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <RecipeCardView key={`${current.id}-${index}`} recipe={current} direction={direction} />
        </AnimatePresence>

        {isSelected && (
          <div className="absolute top-2 right-2 bg-brand-500 text-white rounded-full p-1">
            <Check size={12} />
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-2 gap-2">
        <button onClick={prev} className="p-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 transition">
          <ChevronLeft size={16} />
        </button>

        <div className="flex flex-col items-center gap-1">
          <p className="text-xs text-gray-400">{(index % deck.length) + 1} / {deck.length}</p>
          <div className="flex gap-1">
            {deck.map((_, i) => (
              <button
                key={i}
                onClick={() => { setDirection(i > index % deck.length ? 1 : -1); setIndex(i) }}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  i === index % deck.length ? 'bg-brand-500 w-3' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        <button onClick={next} className="p-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 transition">
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Select button */}
      <button
        onClick={() => onSelect(current)}
        className={`mt-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
          isSelected
            ? 'bg-brand-500 text-white shadow-md shadow-brand-200'
            : 'bg-gray-100 text-gray-700 hover:bg-brand-50 hover:text-brand-700'
        }`}
      >
        {isSelected ? '✓ Selected' : 'Select'}
      </button>
    </div>
  )
}

export default function PlanningPage() {
  const queryClient = useQueryClient()
  const tomorrowStr = getTomorrowStr()
  const [planDate, setPlanDate] = useState(tomorrowStr)
  const [selected, setSelected] = useState<Record<Slot, Recipe | null>>({
    BREAKFAST: null,
    LUNCH: null,
    DINNER: null,
  })
  const [committed, setCommitted] = useState(false)

  const commitMutation = useMutation({
    mutationFn: planningApi.commit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['week-plans'] })
      setCommitted(true)
    },
  })

  const shuffleMutation = useMutation({
    mutationFn: planningApi.shuffle,
    onSuccess: (combo: { breakfast: string; lunch: string; dinner: string }) => {
      const getFromCache = (slot: Slot, id: string): Recipe | null => {
        const deck = queryClient.getQueryData<Recipe[]>(['suggestions', planDate, slot])
        return deck?.find(r => r.id === id) ?? null
      }
      setSelected({
        BREAKFAST: getFromCache('BREAKFAST', combo.breakfast),
        LUNCH: getFromCache('LUNCH', combo.lunch),
        DINNER: getFromCache('DINNER', combo.dinner),
      })
    },
  })

  const handleShuffle = () => {
    const getIds = (slot: Slot) => {
      const deck = queryClient.getQueryData<Recipe[]>(['suggestions', planDate, slot])
      return deck?.map(r => r.id) ?? []
    }
    shuffleMutation.mutate({
      date: planDate,
      breakfastIds: getIds('BREAKFAST'),
      lunchIds: getIds('LUNCH'),
      dinnerIds: getIds('DINNER'),
    })
  }

  const handleCommit = () => {
    commitMutation.mutate({
      date: planDate,
      breakfast: selected.BREAKFAST?.id ?? null,
      lunch: selected.LUNCH?.id ?? null,
      dinner: selected.DINNER?.id ?? null,
    })
  }

  const allSelected = SLOTS.every(s => selected[s] !== null)

  if (committed) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-7xl">🎉</motion.div>
        <h2 className="text-2xl font-bold text-gray-900">Plan set for {new Date(planDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}!</h2>
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-2 w-full max-w-xs">
          {SLOTS.map(slot => (
            <div key={slot} className="flex items-center gap-2 text-sm">
              <span>{slot === 'BREAKFAST' ? '🌅' : slot === 'LUNCH' ? '☀️' : '🌙'}</span>
              <span className="text-gray-500 w-24 text-xs">{slot.toLowerCase()}</span>
              <span className="font-medium text-gray-800 truncate">{selected[slot]?.name ?? '—'}</span>
            </div>
          ))}
        </div>
        <button
          onClick={() => { setCommitted(false); setSelected({ BREAKFAST: null, LUNCH: null, DINNER: null }) }}
          className="px-6 py-2.5 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 transition"
        >
          Plan another day
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Plan your meals</h2>
          <p className="text-sm text-gray-500">Pick one from each deck</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={planDate}
            min={getTodayStr()}
            onChange={e => { setPlanDate(e.target.value); setSelected({ BREAKFAST: null, LUNCH: null, DINNER: null }); setCommitted(false) }}
            className="text-sm border border-gray-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-300 outline-none"
          />
        </div>
      </div>

      {/* Shuffle */}
      <button
        onClick={handleShuffle}
        disabled={shuffleMutation.isPending}
        className="w-full py-2.5 bg-white border border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-brand-50 hover:border-brand-200 hover:text-brand-700 transition flex items-center justify-center gap-2"
      >
        {shuffleMutation.isPending
          ? <><Loader2 size={16} className="animate-spin" /> Finding best combo…</>
          : <><Shuffle size={16} /> Shuffle — surprise me</>
        }
      </button>

      {/* Three decks */}
      <div className="grid grid-cols-3 gap-3" style={{ height: '400px' }}>
        {SLOTS.map(slot => (
          <div key={slot} className="flex flex-col">
            <div className={`text-xs font-bold text-white text-center py-1.5 rounded-t-xl bg-gradient-to-r ${SLOT_BG[slot]}`}>
              {SLOT_LABEL[slot]}
            </div>
            <div className="flex-1 bg-gray-50 rounded-b-2xl p-2 flex flex-col" style={{ minHeight: 0 }}>
              <MealDeck
                slot={slot}
                date={planDate}
                selectedId={selected[slot]?.id ?? null}
                onSelect={r => setSelected(prev => ({ ...prev, [slot]: prev[slot]?.id === r.id ? null : r }))}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Combo preview */}
      <div className={`rounded-2xl p-4 transition-all ${allSelected ? 'bg-brand-50 border border-brand-200' : 'bg-gray-50 border border-gray-200'}`}>
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Today's combo</p>
        <div className="grid grid-cols-3 gap-2">
          {SLOTS.map(slot => (
            <div key={slot} className="text-center">
              <p className="text-lg">{slot === 'BREAKFAST' ? '🌅' : slot === 'LUNCH' ? '☀️' : '🌙'}</p>
              <p className="text-xs font-semibold text-gray-700 mt-1 leading-tight">
                {selected[slot]?.name ?? <span className="text-gray-300 font-normal">not chosen</span>}
              </p>
            </div>
          ))}
        </div>

        <button
          onClick={handleCommit}
          disabled={!allSelected || commitMutation.isPending}
          className="mt-4 w-full py-3 bg-brand-500 text-white font-bold rounded-xl hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          {commitMutation.isPending
            ? <><Loader2 size={18} className="animate-spin" /> Saving plan…</>
            : <><Check size={18} /> Commit this plan</>
          }
        </button>
      </div>
    </div>
  )
}
