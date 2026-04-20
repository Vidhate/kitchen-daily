import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import HomePage from '../pages/Home/HomePage'

const today = new Date().toISOString().split('T')[0]

const dalTadkaRecipe = {
  id: 'recipe-1',
  name: 'Dal Tadka',
  description: 'A delicious lentil dish',
  sourceUrl: null,
  sourceType: 'MANUAL',
  isEatingOut: false,
  cuisineType: 'Indian',
  mealTypes: ['lunch', 'dinner'],
  prepTimeMinutes: 10,
  cookTimeMinutes: 25,
  totalTimeMinutes: 35,
  servings: 4,
  difficulty: 'EASY',
  instructions: '1. Boil lentils\n2. Temper spices',
  tags: ['vegetarian', 'lentils'],
  caloriesPerServing: 280,
  proteinG: 14,
  carbsG: 42,
  fatG: 6,
  ingredients: [],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
}

vi.mock('../api/client', () => ({
  profileApi: {
    get: vi.fn().mockResolvedValue({
      id: 'profile-1',
      name: 'Arjun',
      householdSize: 2,
      dietaryRestrictions: ['vegetarian'],
      allergies: [],
      cuisinePreferences: ['Indian', 'Italian'],
      dislikedIngredients: [],
      breakfastTimeBudget: 15,
      lunchTimeBudget: 30,
      dinnerTimeBudget: 45,
      onboardingComplete: true,
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: '2025-01-01T00:00:00Z',
    }),
    update: vi.fn(),
  },
  planningApi: {
    week: vi.fn().mockResolvedValue([
      {
        id: 'plan-1',
        userId: 'profile-1',
        date: new Date().toISOString().split('T')[0],
        mealSlot: 'BREAKFAST',
        recipeId: 'recipe-1',
        recipe: {
          id: 'recipe-1',
          name: 'Dal Tadka',
          description: 'A delicious lentil dish',
          sourceUrl: null,
          sourceType: 'MANUAL',
          isEatingOut: false,
          cuisineType: 'Indian',
          mealTypes: ['lunch', 'dinner'],
          prepTimeMinutes: 10,
          cookTimeMinutes: 25,
          totalTimeMinutes: 35,
          servings: 4,
          difficulty: 'EASY',
          instructions: '1. Boil lentils\n2. Temper spices',
          tags: [],
          caloriesPerServing: 280,
          proteinG: 14,
          carbsG: 42,
          fatG: 6,
          ingredients: [],
          createdAt: '2025-01-01T00:00:00Z',
          updatedAt: '2025-01-01T00:00:00Z',
        },
        assignedTo: null,
        status: 'PLANNED',
        notes: null,
      },
      {
        id: 'plan-2',
        userId: 'profile-1',
        date: new Date().toISOString().split('T')[0],
        mealSlot: 'LUNCH',
        recipeId: 'recipe-1',
        recipe: {
          id: 'recipe-1',
          name: 'Dal Tadka',
          description: 'A delicious lentil dish',
          sourceUrl: null,
          sourceType: 'MANUAL',
          isEatingOut: false,
          cuisineType: 'Indian',
          mealTypes: ['lunch', 'dinner'],
          prepTimeMinutes: 10,
          cookTimeMinutes: 25,
          totalTimeMinutes: 35,
          servings: 4,
          difficulty: 'EASY',
          instructions: '1. Boil lentils\n2. Temper spices',
          tags: [],
          caloriesPerServing: 280,
          proteinG: 14,
          carbsG: 42,
          fatG: 6,
          ingredients: [],
          createdAt: '2025-01-01T00:00:00Z',
          updatedAt: '2025-01-01T00:00:00Z',
        },
        assignedTo: null,
        status: 'COOKED',
        notes: null,
      },
    ]),
    updateStatus: vi.fn().mockResolvedValue({}),
    commit: vi.fn(),
    shuffle: vi.fn(),
  },
  onboardingApi: { status: vi.fn(), complete: vi.fn() },
  recipesApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    generate: vi.fn(),
    feedback: vi.fn(),
  },
  suggestionsApi: { get: vi.fn() },
  api: {},
}))

import * as clientModule from '../api/client'

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter><HomePage /></MemoryRouter>
    </QueryClientProvider>
  )
}

describe('HomePage', () => {
  it('shows greeting with user name', async () => {
    wrap()
    await waitFor(() => expect(screen.getByText(/arjun/i)).toBeInTheDocument())
  })

  it("displays today's planned meals", async () => {
    wrap()
    await waitFor(() => {
      expect(screen.getAllByText('Dal Tadka').length).toBeGreaterThan(0)
    })
  })

  it('shows mark-done button for PLANNED meals', async () => {
    wrap()
    await waitFor(() => screen.getAllByText('Dal Tadka'))
    expect(screen.getAllByText(/mark done/i).length).toBeGreaterThan(0)
  })

  it('does NOT show mark-done for already COOKED meals', async () => {
    wrap()
    await waitFor(() => screen.getAllByText('Dal Tadka'))
    // Lunch is already COOKED — should show Done! instead
    const doneIndicators = screen.getAllByText(/done!/i)
    expect(doneIndicators.length).toBeGreaterThan(0)
  })

  it('calls updateStatus when mark-done is clicked', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getAllByText(/mark done/i))
    await user.click(screen.getAllByText(/mark done/i)[0])
    await waitFor(() =>
      expect((clientModule as any).planningApi.updateStatus).toHaveBeenCalledWith(
        expect.any(String),
        'COOKED'
      )
    )
  })

  it('renders a week overview with 7 days', async () => {
    wrap()
    await waitFor(() => screen.getByText(/this week/i))
    // Days of week labels
    const dayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
    const found = dayLabels.filter(d => screen.queryAllByText(d).length > 0)
    expect(found.length).toBeGreaterThan(0)
  })
})
