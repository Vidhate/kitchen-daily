import { Routes, Route, Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { onboardingApi } from './api/client'
import OnboardingPage from './pages/Onboarding/OnboardingPage'
import HomePage from './pages/Home/HomePage'
import PlanningPage from './pages/Planning/PlanningPage'
import RecipesPage from './pages/Recipes/RecipesPage'
import Layout from './components/Layout'

export default function App() {
  const { data, isLoading } = useQuery({
    queryKey: ['onboarding-status'],
    queryFn: onboardingApi.status,
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="text-center">
          <div className="text-5xl mb-4">🍳</div>
          <p className="text-gray-500 font-medium">Loading Kitchen Daily…</p>
        </div>
      </div>
    )
  }

  if (!data?.complete) {
    return (
      <Routes>
        <Route path="*" element={<OnboardingPage />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/plan" element={<PlanningPage />} />
        <Route path="/recipes" element={<RecipesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
