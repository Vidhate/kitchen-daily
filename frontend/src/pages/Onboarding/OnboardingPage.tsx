import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { onboardingApi } from '../../api/client'
import StepProfile from './StepProfile'
import StepDietary from './StepDietary'
import StepTime from './StepTime'
import StepSeedDishes from './StepSeedDishes'

export interface OnboardingData {
  name: string
  householdSize: number
  dietaryRestrictions: string[]
  allergies: string[]
  cuisinePreferences: string[]
  dislikedIngredients: string[]
  breakfastTimeBudget: number
  lunchTimeBudget: number
  dinnerTimeBudget: number
  seedDishes: string[]
}

const TOTAL_STEPS = 4

export default function OnboardingPage() {
  const [step, setStep] = useState(0)
  const [data, setData] = useState<OnboardingData>({
    name: '',
    householdSize: 1,
    dietaryRestrictions: [],
    allergies: [],
    cuisinePreferences: [],
    dislikedIngredients: [],
    breakfastTimeBudget: 15,
    lunchTimeBudget: 30,
    dinnerTimeBudget: 45,
    seedDishes: [],
  })
  const queryClient = useQueryClient()

  const { mutate, isPending, error } = useMutation({
    mutationFn: onboardingApi.complete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['onboarding-status'] }),
  })

  const update = (partial: Partial<OnboardingData>) =>
    setData(d => ({ ...d, ...partial }))

  const next = () => setStep(s => Math.min(s + 1, TOTAL_STEPS - 1))
  const back = () => setStep(s => Math.max(s - 1, 0))
  const submit = () => mutate(data)

  const steps = [
    <StepProfile key={0} data={data} onChange={update} onNext={next} />,
    <StepDietary key={1} data={data} onChange={update} onNext={next} onBack={back} />,
    <StepTime key={2} data={data} onChange={update} onNext={next} onBack={back} />,
    <StepSeedDishes key={3} data={data} onChange={update} onSubmit={submit} onBack={back} isPending={isPending} />,
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🍳</div>
          <h1 className="text-3xl font-bold text-brand-700">Kitchen Daily</h1>
          <p className="text-gray-500 mt-1">Let's set up your kitchen profile</p>
        </div>

        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                i <= step ? 'bg-brand-500' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>

        <div className="bg-white rounded-3xl shadow-xl shadow-orange-100 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
              className="p-8"
            >
              {steps[step]}
            </motion.div>
          </AnimatePresence>
        </div>

        {error && (
          <p className="text-center text-red-500 mt-4 text-sm">
            Something went wrong. Please try again.
          </p>
        )}
      </div>
    </div>
  )
}
