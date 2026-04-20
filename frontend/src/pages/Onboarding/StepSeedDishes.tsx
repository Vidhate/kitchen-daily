import { useState } from 'react'
import { OnboardingData } from './OnboardingPage'
import { Plus, X, Sparkles, Loader2 } from 'lucide-react'

interface Props {
  data: OnboardingData
  onChange: (d: Partial<OnboardingData>) => void
  onSubmit: () => void
  onBack: () => void
  isPending: boolean
}

const SUGGESTIONS = ['Dal Tadka', 'Pasta Aglio e Olio', 'Paneer Tikka', 'Avocado Toast', 'Rajma Chawal', 'Fried Rice', 'Poha', 'Pizza Margherita']

export default function StepSeedDishes({ data, onChange, onSubmit, onBack, isPending }: Props) {
  const [input, setInput] = useState('')

  const add = (dish: string) => {
    if (!dish.trim() || data.seedDishes.includes(dish.trim())) return
    onChange({ seedDishes: [...data.seedDishes, dish.trim()] })
    setInput('')
  }

  const remove = (dish: string) =>
    onChange({ seedDishes: data.seedDishes.filter(d => d !== dish) })

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dishes you love ❤️</h2>
        <p className="text-gray-500 mt-1">We'll generate recipes for these and use them to learn your tastes</p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && add(input)}
          placeholder="Type a dish name…"
          className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-300 outline-none text-sm transition"
        />
        <button
          onClick={() => add(input)}
          disabled={!input.trim()}
          className="px-4 py-2.5 bg-brand-500 text-white rounded-xl hover:bg-brand-600 disabled:opacity-40 transition"
        >
          <Plus size={18} />
        </button>
      </div>

      {data.seedDishes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.seedDishes.map(dish => (
            <span key={dish} className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-100 text-brand-800 rounded-full text-sm font-medium">
              {dish}
              <button onClick={() => remove(dish)} className="hover:text-brand-600"><X size={14} /></button>
            </span>
          ))}
        </div>
      )}

      <div>
        <p className="text-xs text-gray-500 mb-2 font-medium">Or try one of these:</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.filter(s => !data.seedDishes.includes(s)).map(s => (
            <button
              key={s}
              onClick={() => add(s)}
              className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full text-sm hover:bg-brand-100 hover:text-brand-700 transition"
            >
              + {s}
            </button>
          ))}
        </div>
      </div>

      {isPending && (
        <div className="bg-brand-50 border border-brand-200 rounded-xl p-3 flex items-center gap-2">
          <Sparkles size={16} className="text-brand-500 animate-pulse" />
          <p className="text-sm text-brand-700">Generating your recipe bank with AI… this may take a moment ✨</p>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={onBack} disabled={isPending} className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 disabled:opacity-40 transition">← Back</button>
        <button
          onClick={onSubmit}
          disabled={isPending}
          className="flex-1 py-3 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 disabled:opacity-40 transition flex items-center justify-center gap-2"
        >
          {isPending ? <><Loader2 size={18} className="animate-spin" /> Setting up…</> : 'Let\'s cook! 🍳'}
        </button>
      </div>
    </div>
  )
}
