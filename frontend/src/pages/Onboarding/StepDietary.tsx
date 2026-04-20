import { OnboardingData } from './OnboardingPage'
import { useState } from 'react'

interface Props {
  data: OnboardingData
  onChange: (d: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
}

const DIETARY = ['Vegetarian', 'Vegan', 'Jain', 'Gluten-Free', 'Dairy-Free', 'Halal', 'Kosher', 'Keto', 'Low-Carb']
const ALLERGIES = ['Peanuts', 'Tree Nuts', 'Shellfish', 'Fish', 'Eggs', 'Soy', 'Wheat', 'Sesame']
const CUISINES = ['Indian', 'Italian', 'Mexican', 'Thai', 'Chinese', 'Japanese', 'Mediterranean', 'American', 'Middle Eastern', 'Korean']

function TagSelect({ label, options, selected, onToggle }: {
  label: string
  options: string[]
  selected: string[]
  onToggle: (v: string) => void
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map(o => (
          <button
            key={o}
            onClick={() => onToggle(o)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              selected.includes(o)
                ? 'bg-brand-500 text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function StepDietary({ data, onChange, onNext, onBack }: Props) {
  const [dislikedText, setDislikedText] = useState(data.dislikedIngredients.join(', '))

  const toggle = (field: 'dietaryRestrictions' | 'allergies' | 'cuisinePreferences') =>
    (val: string) => {
      const arr = data[field]
      onChange({ [field]: arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val] })
    }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Your food preferences 🥗</h2>
        <p className="text-gray-500 mt-1">We'll use this for every suggestion</p>
      </div>

      <TagSelect label="Dietary restrictions" options={DIETARY} selected={data.dietaryRestrictions} onToggle={toggle('dietaryRestrictions')} />
      <TagSelect label="Allergies" options={ALLERGIES} selected={data.allergies} onToggle={toggle('allergies')} />
      <TagSelect label="Favourite cuisines" options={CUISINES} selected={data.cuisinePreferences} onToggle={toggle('cuisinePreferences')} />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Ingredients you dislike</label>
        <input
          type="text"
          value={dislikedText}
          onChange={e => {
            setDislikedText(e.target.value)
            onChange({ dislikedIngredients: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })
          }}
          placeholder="e.g. cilantro, bitter gourd, blue cheese"
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-300 outline-none transition text-sm"
        />
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition">← Back</button>
        <button onClick={onNext} className="flex-1 py-3 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 transition">Continue →</button>
      </div>
    </div>
  )
}
