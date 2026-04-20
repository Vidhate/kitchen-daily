import request from 'supertest'
import app from '../app'
import prisma from '../db'
import * as ai from '../services/ai'

jest.mock('../db')
jest.mock('../services/ai')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockPrisma = prisma as any
const mockAI = ai as jest.Mocked<typeof ai>

const baseProfile = {
  id: 'profile-1', name: 'Arjun', householdSize: 2,
  dietaryRestrictions: '["vegetarian"]', allergies: '[]',
  cuisinePreferences: '["Indian","Italian"]', dislikedIngredients: '[]',
  breakfastTimeBudget: 15, lunchTimeBudget: 30, dinnerTimeBudget: 45,
  onboardingComplete: true, createdAt: new Date(), updatedAt: new Date(),
}

const makeRecipe = (id: string, name: string, mealTypes = ['lunch', 'dinner'], overrides = {}) => ({
  id, name, description: null, sourceUrl: null, sourceType: 'MANUAL', isEatingOut: false,
  cuisineType: 'Indian', mealTypes: JSON.stringify(mealTypes), prepTimeMinutes: 10,
  cookTimeMinutes: 20, totalTimeMinutes: 30, servings: 2, difficulty: 'EASY',
  instructions: 'Cook it.', tags: '[]', caloriesPerServing: null, proteinG: null,
  carbsG: null, fatG: null, createdAt: new Date(), updatedAt: new Date(),
  ingredients: [], ...overrides,
})

describe('GET /api/suggestions', () => {
  it('returns 400 if date or slot missing', async () => {
    const r1 = await request(app).get('/api/suggestions?date=2025-01-01')
    expect(r1.status).toBe(400)

    const r2 = await request(app).get('/api/suggestions?slot=DINNER')
    expect(r2.status).toBe(400)
  })

  it('returns 404 if no profile', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    const res = await request(app).get('/api/suggestions?date=2025-01-01&slot=DINNER')
    expect(res.status).toBe(404)
  })

  it('returns a deck including eat-out card', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.mealPlan.findMany.mockResolvedValue([])
    mockPrisma.userRecipePreference.findMany.mockResolvedValue([])

    const recipes = ['r1','r2','r3','r4','r5','r6'].map(id =>
      makeRecipe(id, `Recipe ${id}`, ['dinner'])
    )
    mockPrisma.recipe.findMany
      .mockResolvedValueOnce(recipes as any)   // all recipes (non-eat-out)
      .mockResolvedValueOnce([])              // selected by ID
    mockPrisma.recipe.findFirst.mockResolvedValue(
      makeRecipe('eat-out', '🍽️ Eat Out', ['breakfast','lunch','dinner'], { isEatingOut: true }) as any
    )

    mockAI.generateSuggestions.mockResolvedValue(['r1','r2','r3','r4','r5','r6'])

    // discovery recipe generation
    mockAI.generateRecipe.mockResolvedValue({
      name: 'New Discovery Dish',
      description: 'Something new',
      cuisineType: 'Indian',
      mealTypes: ['dinner'],
      prepTimeMinutes: 15,
      cookTimeMinutes: 30,
      totalTimeMinutes: 45,
      servings: 2,
      difficulty: 'MEDIUM' as const,
      instructions: '1. Cook',
      tags: ['new'],
      ingredients: [],
      caloriesPerServing: null, proteinG: null, carbsG: null, fatG: null,
    })
    mockPrisma.recipe.create.mockResolvedValue(makeRecipe('discovery', 'New Discovery Dish') as any)

    const res = await request(app).get('/api/suggestions?date=2025-06-01&slot=DINNER')
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    const eatOut = res.body.find((r: any) => r.isEatingOut)
    expect(eatOut).toBeDefined()
  })
})
