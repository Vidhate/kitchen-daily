import { OnboardingData } from './OnboardingPage'
import { User, Users } from 'lucide-react'

interface Props {
  data: OnboardingData
  onChange: (d: Partial<OnboardingData>) => void
  onNext: () => void
}

export default function StepProfile({ data, onChange, onNext }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome! 👋</h2>
        <p className="text-gray-500 mt-1">Tell us a bit about yourself</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={data.name}
              onChange={e => onChange({ name: e.target.value })}
              placeholder="e.g. Arjun"
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-300 focus:border-transparent outline-none transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Household size</label>
          <div className="flex items-center gap-3">
            <Users className="text-gray-400" size={18} />
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5, 6].map(n => (
                <button
                  key={n}
                  onClick={() => onChange({ householdSize: n })}
                  className={`w-10 h-10 rounded-xl font-semibold transition-all ${
                    data.householdSize === n
                      ? 'bg-brand-500 text-white shadow-md shadow-brand-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={onNext}
        disabled={!data.name.trim()}
        className="w-full py-3 bg-brand-500 text-white font-semibold rounded-xl hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        Continue →
      </button>
    </div>
  )
}
