import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import PlanningPage from '../pages/Planning/PlanningPage'

const deckData = [
  {
    id: 'r1',
    name: 'Poha',
    description: 'Flattened rice',
    sourceUrl: null,
    sourceType: 'MANUAL' as const,
    isEatingOut: false,
    cuisineType: 'Indian',
    mealTypes: ['breakfast'],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    totalTimeMinutes: 15,
    servings: 2,
    difficulty: 'EASY' as const,
    instructions: '1. Rinse poha',
    tags: [],
    caloriesPerServing: 200,
    proteinG: 4,
    carbsG: 40,
    fatG: 3,
    ingredients: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'r2',
    name: 'Upma',
    description: 'Semolina dish',
    sourceUrl: null,
    sourceType: 'MANUAL' as const,
    isEatingOut: false,
    cuisineType: 'Indian',
    mealTypes: ['breakfast'],
    prepTimeMinutes: 5,
    cookTimeMinutes: 15,
    totalTimeMinutes: 20,
    servings: 2,
    difficulty: 'EASY' as const,
    instructions: '1. Roast semolina',
    tags: [],
    caloriesPerServing: 220,
    proteinG: 5,
    carbsG: 42,
    fatG: 4,
    ingredients: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  },
  {
    id: 'eat-out',
    name: '🍽️ Eat Out',
    description: 'Head out and enjoy a meal at a restaurant or order in.',
    sourceUrl: null,
    sourceType: 'MANUAL' as const,
    isEatingOut: true,
    cuisineType: null,
    mealTypes: ['breakfast', 'lunch', 'dinner'],
    prepTimeMinutes: null,
    cookTimeMinutes: null,
    totalTimeMinutes: 0,
    servings: 1,
    difficulty: null,
    instructions: null,
    tags: [],
    caloriesPerServing: null,
    proteinG: null,
    carbsG: null,
    fatG: null,
    ingredients: [],
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  },
]

vi.mock('../api/client', () => ({
  suggestionsApi: {
    get: vi.fn().mockResolvedValue([
      {
        id: 'r1',
        name: 'Poha',
        description: 'Flattened rice',
        sourceUrl: null,
        sourceType: 'MANUAL',
        isEatingOut: false,
        cuisineType: 'Indian',
        mealTypes: ['breakfast'],
        prepTimeMinutes: 5,
        cookTimeMinutes: 10,
        totalTimeMinutes: 15,
        servings: 2,
        difficulty: 'EASY',
        instructions: '1. Rinse poha',
        tags: [],
        caloriesPerServing: 200,
        proteinG: 4,
        carbsG: 40,
        fatG: 3,
        ingredients: [],
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      },
      {
        id: 'r2',
        name: 'Upma',
        description: 'Semolina dish',
        sourceUrl: null,
        sourceType: 'MANUAL',
        isEatingOut: false,
        cuisineType: 'Indian',
        mealTypes: ['breakfast'],
        prepTimeMinutes: 5,
        cookTimeMinutes: 15,
        totalTimeMinutes: 20,
        servings: 2,
        difficulty: 'EASY',
        instructions: '1. Roast semolina',
        tags: [],
        caloriesPerServing: 220,
        proteinG: 5,
        carbsG: 42,
        fatG: 4,
        ingredients: [],
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      },
      {
        id: 'eat-out',
        name: '🍽️ Eat Out',
        description: 'Head out and enjoy a meal at a restaurant or order in.',
        sourceUrl: null,
        sourceType: 'MANUAL',
        isEatingOut: true,
        cuisineType: null,
        mealTypes: ['breakfast', 'lunch', 'dinner'],
        prepTimeMinutes: null,
        cookTimeMinutes: null,
        totalTimeMinutes: 0,
        servings: 1,
        difficulty: null,
        instructions: null,
        tags: [],
        caloriesPerServing: null,
        proteinG: null,
        carbsG: null,
        fatG: null,
        ingredients: [],
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      },
    ]),
  },
  planningApi: {
    week: vi.fn().mockResolvedValue([]),
    commit: vi.fn().mockResolvedValue({ session: {}, plans: [{}, {}, {}] }),
    updateStatus: vi.fn().mockResolvedValue({}),
    shuffle: vi.fn().mockResolvedValue({ breakfast: 'r1', lunch: 'r1', dinner: 'r1' }),
  },
  onboardingApi: { status: vi.fn(), complete: vi.fn() },
  profileApi: { get: vi.fn(), update: vi.fn() },
  recipesApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    generate: vi.fn(),
    feedback: vi.fn(),
  },
  api: {},
}))

import * as clientModule from '../api/client'

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter><PlanningPage /></MemoryRouter>
    </QueryClientProvider>
  )
}

describe('PlanningPage', () => {
  it('renders three deck column headers', () => {
    wrap()
    expect(screen.getByText(/breakfast/i)).toBeInTheDocument()
    expect(screen.getByText(/lunch/i)).toBeInTheDocument()
    expect(screen.getByText(/dinner/i)).toBeInTheDocument()
  })

  it('shows loading spinners initially then recipe cards', async () => {
    wrap()
    // Loading state
    const spinners = screen.getAllByText(/loading suggestions/i)
    expect(spinners.length).toBeGreaterThan(0)

    // After load
    await waitFor(() => {
      const recipeNames = screen.getAllByText('Poha')
      expect(recipeNames.length).toBeGreaterThan(0)
    })
  })

  it('shows correct card count indicator (1 / N)', async () => {
    wrap()
    await waitFor(() => screen.getAllByText('Poha'))
    const counters = screen.getAllByText(/1 \/ \d+/)
    expect(counters.length).toBe(3) // one per deck
  })

  it('advances to next card when next arrow is clicked', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getAllByText('Poha'))

    // Each deck column is a direct child of the grid.
    // MealDeck navigation order: prev(0), dot0(1), dot1(2), dot2(3), next(4), select(5)
    // (3 dot buttons for a 3-item deck, so next is at index 4)
    const deckContainers = document.querySelectorAll('.grid.grid-cols-3 > div')
    const firstDeckContainer = deckContainers[0]
    const btns = firstDeckContainer.querySelectorAll('button')
    // deck has 3 items → 3 dot buttons → next btn is at index 4 (0=prev, 1-3=dots, 4=next, 5=select)
    const nextBtn = btns[4]
    await user.click(nextBtn)

    await waitFor(() => {
      const counter = firstDeckContainer.querySelector('.text-xs.text-gray-400')
      expect(counter?.textContent).toContain('2 /')
    })
  })

  it('commit button is disabled until all three slots selected', async () => {
    wrap()
    await waitFor(() => screen.getAllByText('Poha'))
    const commitBtn = screen.getByRole('button', { name: /commit this plan/i })
    expect(commitBtn).toBeDisabled()
  })

  it('calls planningApi.commit when all slots selected and commit clicked', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getAllByText('Poha'))

    // Select in all 3 decks
    const selectBtns = screen.getAllByRole('button', { name: /^select$/i })
    for (const btn of selectBtns) {
      await user.click(btn)
    }

    const commitBtn = screen.getByRole('button', { name: /commit this plan/i })
    await waitFor(() => expect(commitBtn).not.toBeDisabled())
    await user.click(commitBtn)
    await waitFor(() => expect((clientModule as any).planningApi.commit).toHaveBeenCalledTimes(1))
  })

  it('shows success screen after commit', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getAllByText('Poha'))

    const selectBtns = screen.getAllByRole('button', { name: /^select$/i })
    for (const btn of selectBtns) {
      await user.click(btn)
    }

    await user.click(screen.getByRole('button', { name: /commit this plan/i }))
    await waitFor(() => expect(screen.getByText(/plan set for/i)).toBeInTheDocument())
  })

  it('calls shuffle API on shuffle button click', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getAllByText('Poha'))
    await user.click(screen.getByRole('button', { name: /shuffle/i }))
    await waitFor(() => expect((clientModule as any).planningApi.shuffle).toHaveBeenCalledTimes(1))
  })
})
