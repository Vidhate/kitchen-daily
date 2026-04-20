import request from 'supertest'
import app from '../app'
import prisma from '../db'
import { generateRecipe } from '../services/ai'

jest.mock('../db')
jest.mock('../services/ai')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockPrisma = prisma as any
const mockGenerateRecipe = generateRecipe as jest.MockedFunction<typeof generateRecipe>

const baseRecipe = {
  id: 'recipe-1',
  name: 'Dal Tadka',
  description: 'Classic lentil dish',
  sourceUrl: null,
  sourceType: 'MANUAL',
  isEatingOut: false,
  cuisineType: 'Indian',
  mealTypes: '["lunch","dinner"]',
  prepTimeMinutes: 10,
  cookTimeMinutes: 25,
  totalTimeMinutes: 35,
  servings: 4,
  difficulty: 'EASY',
  instructions: '1. Boil\n2. Season',
  tags: '["vegetarian","lentils"]',
  caloriesPerServing: 280,
  proteinG: 14,
  carbsG: 42,
  fatG: 6,
  createdAt: new Date(),
  updatedAt: new Date(),
  ingredients: [
    { id: 'ing-1', recipeId: 'recipe-1', name: 'Red lentils', quantity: 200, unit: 'g', notes: null, isOptional: false },
  ],
}

const baseProfile = {
  id: 'profile-1', name: 'Arjun', householdSize: 2,
  dietaryRestrictions: '["vegetarian"]', allergies: '[]',
  cuisinePreferences: '["Indian"]', dislikedIngredients: '[]',
  breakfastTimeBudget: 15, lunchTimeBudget: 30, dinnerTimeBudget: 45,
  onboardingComplete: true, createdAt: new Date(), updatedAt: new Date(),
}

describe('GET /api/recipes', () => {
  it('returns all recipes with parsed JSON fields', async () => {
    mockPrisma.recipe.findMany.mockResolvedValue([baseRecipe] as any)
    const res = await request(app).get('/api/recipes')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].mealTypes).toEqual(['lunch', 'dinner'])
    expect(res.body[0].tags).toEqual(['vegetarian', 'lentils'])
  })

  it('filters by mealType', async () => {
    mockPrisma.recipe.findMany.mockResolvedValue([baseRecipe] as any)
    const res = await request(app).get('/api/recipes?mealType=breakfast')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(0) // baseRecipe has lunch/dinner, not breakfast
  })

  it('filters by search term', async () => {
    mockPrisma.recipe.findMany.mockResolvedValue([baseRecipe] as any)
    const res = await request(app).get('/api/recipes?search=dal')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)

    const res2 = await request(app).get('/api/recipes?search=pizza')
    expect(res2.body).toHaveLength(0)
  })
})

describe('GET /api/recipes/:id', () => {
  it('returns recipe by id', async () => {
    mockPrisma.recipe.findUnique.mockResolvedValue(baseRecipe as any)
    const res = await request(app).get('/api/recipes/recipe-1')
    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Dal Tadka')
  })

  it('returns 404 when not found', async () => {
    mockPrisma.recipe.findUnique.mockResolvedValue(null)
    const res = await request(app).get('/api/recipes/nonexistent')
    expect(res.status).toBe(404)
  })
})

describe('POST /api/recipes', () => {
  it('creates a recipe and returns 201', async () => {
    mockPrisma.recipe.create.mockResolvedValue(baseRecipe as any)
    const res = await request(app).post('/api/recipes').send({
      name: 'Dal Tadka',
      mealTypes: ['lunch', 'dinner'],
      tags: ['vegetarian'],
      ingredients: [{ name: 'Red lentils', quantity: 200, unit: 'g' }],
    })
    expect(res.status).toBe(201)
    expect(res.body.name).toBe('Dal Tadka')
    expect(mockPrisma.recipe.create).toHaveBeenCalledTimes(1)
  })

  it('returns 400 for missing name', async () => {
    const res = await request(app).post('/api/recipes').send({ mealTypes: ['lunch'] })
    expect(res.status).toBe(400)
  })
})

describe('PUT /api/recipes/:id', () => {
  it('updates recipe fields', async () => {
    mockPrisma.recipe.findUnique.mockResolvedValue(baseRecipe as any)
    mockPrisma.recipe.update.mockResolvedValue({ ...baseRecipe, name: 'Dal Makhani' } as any)

    const res = await request(app).put('/api/recipes/recipe-1').send({ name: 'Dal Makhani' })
    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Dal Makhani')
  })

  it('returns 404 for unknown id', async () => {
    mockPrisma.recipe.findUnique.mockResolvedValue(null)
    const res = await request(app).put('/api/recipes/bad-id').send({ name: 'X' })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/recipes/:id', () => {
  it('deletes and returns success', async () => {
    mockPrisma.recipe.delete.mockResolvedValue(baseRecipe as any)
    const res = await request(app).delete('/api/recipes/recipe-1')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
  })
})

describe('POST /api/recipes/generate', () => {
  it('generates recipe via AI and saves it', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockGenerateRecipe.mockResolvedValue({
      name: 'Mushroom Biryani',
      description: 'Fragrant rice dish',
      cuisineType: 'Indian',
      mealTypes: ['lunch', 'dinner'],
      prepTimeMinutes: 20,
      cookTimeMinutes: 40,
      totalTimeMinutes: 60,
      servings: 4,
      difficulty: 'MEDIUM' as const,
      instructions: '1. Soak rice\n2. Cook mushrooms',
      tags: ['biryani', 'vegetarian'],
      ingredients: [],
      caloriesPerServing: 420,
      proteinG: 10,
      carbsG: 75,
      fatG: 8,
    })
    mockPrisma.recipe.create.mockResolvedValue({ ...baseRecipe, name: 'Mushroom Biryani' } as any)

    const res = await request(app).post('/api/recipes/generate').send({ dishName: 'Mushroom Biryani' })
    expect(res.status).toBe(201)
    expect(mockGenerateRecipe).toHaveBeenCalledWith('Mushroom Biryani', expect.objectContaining({
      dietaryRestrictions: ['vegetarian'],
    }))
  })

  it('returns 400 when dishName is missing', async () => {
    const res = await request(app).post('/api/recipes/generate').send({})
    expect(res.status).toBe(400)
  })
})

describe('POST /api/recipes/:id/feedback', () => {
  it('upserts preference with rating', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.userRecipePreference.upsert.mockResolvedValue({
      id: 'pref-1', userId: 'profile-1', recipeId: 'recipe-1',
      rating: 5, isFavorited: false, cookedCount: 0,
      lastCookedAt: null, feedbackNotes: 'Loved it!',
      createdAt: new Date(), updatedAt: new Date(),
    } as any)

    const res = await request(app).post('/api/recipes/recipe-1/feedback').send({ rating: 5, feedbackNotes: 'Loved it!' })
    expect(res.status).toBe(200)
    expect(mockPrisma.userRecipePreference.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ rating: 5, feedbackNotes: 'Loved it!' }),
    }))
  })

  it('returns 404 when no profile', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    const res = await request(app).post('/api/recipes/recipe-1/feedback').send({ rating: 4 })
    expect(res.status).toBe(404)
  })
})
