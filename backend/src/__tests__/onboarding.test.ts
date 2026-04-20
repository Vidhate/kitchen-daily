import request from 'supertest'
import app from '../app'
import prisma from '../db'
import { generateRecipe } from '../services/ai'

jest.mock('../db')
jest.mock('../services/ai')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockPrisma = prisma as any
const mockGenerateRecipe = generateRecipe as jest.MockedFunction<typeof generateRecipe>

const baseProfile = {
  id: 'profile-1',
  name: 'Arjun',
  householdSize: 2,
  dietaryRestrictions: '["vegetarian"]',
  allergies: '[]',
  cuisinePreferences: '["Indian","Italian"]',
  dislikedIngredients: '[]',
  breakfastTimeBudget: 15,
  lunchTimeBudget: 30,
  dinnerTimeBudget: 45,
  onboardingComplete: true,
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('POST /api/onboarding/complete', () => {
  it('creates a profile and returns it', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    mockPrisma.userProfile.create.mockResolvedValue(baseProfile)

    const res = await request(app).post('/api/onboarding/complete').send({
      name: 'Arjun',
      householdSize: 2,
      dietaryRestrictions: ['vegetarian'],
      cuisinePreferences: ['Indian', 'Italian'],
      seedDishes: [],
    })

    expect(res.status).toBe(200)
    expect(res.body.profile.name).toBe('Arjun')
    expect(mockPrisma.userProfile.create).toHaveBeenCalledTimes(1)
  })

  it('returns 400 if profile already exists', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)

    const res = await request(app).post('/api/onboarding/complete').send({
      name: 'Arjun',
      seedDishes: [],
    })

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/already exists/i)
  })

  it('generates recipes for seed dishes', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    mockPrisma.userProfile.create.mockResolvedValue(baseProfile)
    mockGenerateRecipe.mockResolvedValue({
      name: 'Dal Tadka',
      description: 'Classic lentil dish',
      cuisineType: 'Indian',
      mealTypes: ['lunch', 'dinner'],
      prepTimeMinutes: 10,
      cookTimeMinutes: 25,
      totalTimeMinutes: 35,
      servings: 4,
      difficulty: 'EASY' as const,
      instructions: '1. Boil lentils\n2. Temper spices',
      tags: ['lentils', 'vegetarian'],
      ingredients: [{ name: 'Red lentils', quantity: 200, unit: 'g', notes: null, isOptional: false }],
      caloriesPerServing: 280,
      proteinG: 14,
      carbsG: 42,
      fatG: 6,
    })
    mockPrisma.recipe.create.mockResolvedValue({
      id: 'recipe-1', name: 'Dal Tadka', description: 'Classic lentil dish',
      sourceUrl: null, sourceType: 'AI_GENERATED', isEatingOut: false,
      cuisineType: 'Indian', mealTypes: '["lunch","dinner"]', prepTimeMinutes: 10,
      cookTimeMinutes: 25, totalTimeMinutes: 35, servings: 4, difficulty: 'EASY',
      instructions: '1. Boil lentils', tags: '["lentils","vegetarian"]',
      caloriesPerServing: 280, proteinG: 14, carbsG: 42, fatG: 6,
      createdAt: new Date(), updatedAt: new Date(),
      ingredients: [],
    } as any)

    const res = await request(app).post('/api/onboarding/complete').send({
      name: 'Arjun',
      seedDishes: ['Dal Tadka'],
    })

    expect(res.status).toBe(200)
    expect(mockGenerateRecipe).toHaveBeenCalledWith('Dal Tadka', expect.any(Object))
    expect(res.body.recipes).toHaveLength(1)
  })
})

describe('GET /api/onboarding/status', () => {
  it('returns complete: false when no profile exists', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    const res = await request(app).get('/api/onboarding/status')
    expect(res.status).toBe(200)
    expect(res.body.complete).toBe(false)
  })

  it('returns complete: true when profile exists', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    const res = await request(app).get('/api/onboarding/status')
    expect(res.status).toBe(200)
    expect(res.body.complete).toBe(true)
  })
})
