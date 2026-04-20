import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import RecipesPage from '../pages/Recipes/RecipesPage'
import { mockRecipe } from '../test/mocks'

// vi.mock is hoisted — cannot reference module-level variables inside the factory.
// Use vi.fn() inline and retrieve the mock via import after.
vi.mock('../api/client', () => ({
  recipesApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: 'r1',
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
        ingredients: [
          { id: 'ing-1', recipeId: 'r1', name: 'Red lentils', quantity: 200, unit: 'g', notes: null, isOptional: false },
        ],
        isNew: false,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
      },
      {
        id: 'r2',
        name: 'Pasta Carbonara',
        description: 'A delicious lentil dish',
        sourceUrl: null,
        sourceType: 'MANUAL',
        isEatingOut: false,
        cuisineType: 'Italian',
        mealTypes: ['dinner'],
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
    ]),
    delete: vi.fn().mockResolvedValue({ success: true }),
    generate: vi.fn().mockResolvedValue({
      id: 'r3',
      name: 'Mushroom Biryani',
      description: 'A fragrant rice dish',
      sourceUrl: null,
      sourceType: 'AI_GENERATED',
      isEatingOut: false,
      cuisineType: 'Indian',
      mealTypes: ['dinner'],
      prepTimeMinutes: 20,
      cookTimeMinutes: 40,
      totalTimeMinutes: 60,
      servings: 4,
      difficulty: 'MEDIUM',
      instructions: 'Cook rice with spices',
      tags: [],
      caloriesPerServing: 350,
      proteinG: 10,
      carbsG: 60,
      fatG: 8,
      ingredients: [],
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: '2025-01-01T00:00:00Z',
    }),
    feedback: vi.fn().mockResolvedValue({}),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  onboardingApi: { status: vi.fn(), complete: vi.fn() },
  profileApi: { get: vi.fn(), update: vi.fn() },
  suggestionsApi: { get: vi.fn() },
  planningApi: { week: vi.fn(), commit: vi.fn(), updateStatus: vi.fn(), shuffle: vi.fn() },
  api: {},
}))

// Import the mocked module to check calls
import * as clientModule from '../api/client'

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter><RecipesPage /></MemoryRouter>
    </QueryClientProvider>
  )
}

describe('RecipesPage', () => {
  it('shows recipe count and names after load', async () => {
    wrap()
    await waitFor(() => {
      expect(screen.getByText('Dal Tadka')).toBeInTheDocument()
      expect(screen.getByText('Pasta Carbonara')).toBeInTheDocument()
      expect(screen.getByText(/2 in your kitchen/i)).toBeInTheDocument()
    })
  })

  it('filters recipes by search term', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getByText('Dal Tadka'))

    await user.type(screen.getByPlaceholderText(/search recipes/i), 'dal')
    expect(screen.getByText('Dal Tadka')).toBeInTheDocument()
    expect(screen.queryByText('Pasta Carbonara')).not.toBeInTheDocument()
  })

  it('opens recipe detail modal on card click', async () => {
    const user = userEvent.setup()
    wrap()
    // Wait for cards to load, then click on the card (the h3 element)
    await waitFor(() => screen.getAllByText('Dal Tadka'))
    const dalCard = screen.getAllByText('Dal Tadka')[0]
    await user.click(dalCard)
    // Modal opens: should show the detail view with Favourite button and Ingredients heading
    await waitFor(() => expect(screen.getByRole('button', { name: /favourite/i })).toBeInTheDocument())
  })

  it('closes detail modal on backdrop click', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getAllByText('Dal Tadka'))
    await user.click(screen.getAllByText('Dal Tadka')[0])
    await waitFor(() => screen.getByRole('button', { name: /favourite/i }))

    // click the backdrop (the outermost overlay div with fixed inset-0)
    const backdrop = document.querySelector('.fixed.inset-0') as HTMLElement
    await user.click(backdrop)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /favourite/i })).not.toBeInTheDocument()
    )
  })

  it('opens AI generate modal on Generate button click', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getByText('Dal Tadka'))
    await user.click(screen.getByRole('button', { name: /generate/i }))
    await waitFor(() => expect(screen.getByText(/generate with ai/i)).toBeInTheDocument())
  })

  it('calls recipesApi.generate and shows success', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getByText('Dal Tadka'))
    await user.click(screen.getByRole('button', { name: /generate/i }))
    await waitFor(() => screen.getByPlaceholderText(/mushroom biryani/i))

    await user.type(screen.getByPlaceholderText(/mushroom biryani/i), 'Mushroom Biryani')
    // There are two "Generate" buttons: header btn and modal btn — pick the last one (modal)
    const generateBtns = screen.getAllByRole('button', { name: /generate/i })
    await user.click(generateBtns[generateBtns.length - 1])

    await waitFor(() => {
      expect((clientModule as any).recipesApi.generate).toHaveBeenCalledWith('Mushroom Biryani')
      expect(screen.getByText(/recipe generated/i)).toBeInTheDocument()
    })
  })

  it('shows empty state when no recipes match search', async () => {
    const user = userEvent.setup()
    wrap()
    await waitFor(() => screen.getByText('Dal Tadka'))
    await user.type(screen.getByPlaceholderText(/search recipes/i), 'xyz123nonexistent')
    await waitFor(() => expect(screen.getByText(/no recipes yet/i)).toBeInTheDocument())
  })
})
