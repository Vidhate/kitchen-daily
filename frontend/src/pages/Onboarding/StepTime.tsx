import { OnboardingData } from './OnboardingPage'
import { Clock } from 'lucide-react'

interface Props {
  data: OnboardingData
  onChange: (d: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
}

function TimeSlider({ label, emoji, value, field, onChange }: {
  label: string; emoji: string; value: number
  field: keyof OnboardingData; onChange: (d: Partial<OnboardingData>) => void
}) {
  const label2 = value <= 15 ? 'Quick' : value <= 30 ? 'Moderate' : value <= 45 ? 'Relaxed' : 'Gourmet'
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-gray-700">{emoji} {label}</span>
        <span className="text-sm font-semibold text-brand-600">{value} min <span className="text-gray-400 font-normal">({label2})</span></span>
      </div>
      <input
        type="range" min={5} max={90} step={5} value={value}
        onChange={e => onChange({ [field]: Number(e.target.value) })}
        className="w-full accent-orange-500"
      />
      <div className="flex justify-between text-xs text-gray-400">
        <span>5 min</span><span>90 min</span>
      </div>
    </div>
  )
}

export default function StepTime({ data, onChange, onNext, onBack }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Time in the kitchen ⏱️</h2>
        <p className="text-gray-500 mt-1">How long can you spend cooking each meal?</p>
      </div>

      <div className="space-y-5">
        <TimeSlider label="Breakfast" emoji="🌅" value={data.breakfastTimeBudget} field="breakfastTimeBudget" onChange={onChange} />
        <TimeSlider label="Lunch" emoji="☀️" value={data.lunchTimeBudget} field="lunchTimeBudget" onChange={onChange} />
        <TimeSlider label="Dinner" emoji="🌙" value={data.dinnerTimeBudget} field="dinnerTimeBudget" onChange={onChange} />
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2">
        <Clock size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-amber-700">We'll always include an "Eat Out" option in your suggestions too, for hectic days.</p>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition">← Back</button>
        <button onClick={onNext} className="flex-1 py-3 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 transition">Continue →</button>
      </div>
    </div>
  )
}
