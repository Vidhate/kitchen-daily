import request from 'supertest'
import app from '../app'
import prisma from '../db'
import { shuffleCombination } from '../services/ai'

jest.mock('../db')
jest.mock('../services/ai')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockPrisma = prisma as any
const mockShuffle = shuffleCombination as jest.MockedFunction<typeof shuffleCombination>

const baseProfile = {
  id: 'profile-1', name: 'Arjun', householdSize: 2,
  dietaryRestrictions: '["vegetarian"]', allergies: '[]',
  cuisinePreferences: '["Indian"]', dislikedIngredients: '[]',
  breakfastTimeBudget: 15, lunchTimeBudget: 30, dinnerTimeBudget: 45,
  onboardingComplete: true, createdAt: new Date(), updatedAt: new Date(),
}

const basePlan = {
  id: 'plan-1', userId: 'profile-1', sessionId: null,
  date: '2025-06-01', mealSlot: 'DINNER', recipeId: 'recipe-1',
  assignedTo: null, status: 'PLANNED', notes: null,
  createdAt: new Date(), updatedAt: new Date(),
  recipe: {
    id: 'recipe-1', name: 'Dal Tadka', mealTypes: '["dinner"]', tags: '[]',
    description: null, sourceUrl: null, sourceType: 'MANUAL', isEatingOut: false,
    cuisineType: 'Indian', prepTimeMinutes: 10, cookTimeMinutes: 20,
    totalTimeMinutes: 30, servings: 2, difficulty: 'EASY', instructions: null,
    caloriesPerServing: null, proteinG: null, carbsG: null, fatG: null,
    createdAt: new Date(), updatedAt: new Date(), ingredients: [],
  },
}

describe('GET /api/planning/week', () => {
  it('returns 404 when no profile', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    const res = await request(app).get('/api/planning/week?weekStart=2025-06-02')
    expect(res.status).toBe(404)
  })

  it('returns meal plans for the week', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.mealPlan.findMany.mockResolvedValue([basePlan] as any)

    const res = await request(app).get('/api/planning/week?weekStart=2025-06-02')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].recipe.mealTypes).toEqual(['dinner'])
  })
})

describe('POST /api/planning/commit', () => {
  it('creates plans for all three slots and returns them', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.deckSession.create.mockResolvedValue({ id: 'session-1', userId: 'profile-1', planDate: '2025-06-01', status: 'ACTIVE', createdAt: new Date() } as any)
    mockPrisma.mealPlan.upsert.mockResolvedValue(basePlan as any)
    mockPrisma.deckSession.update.mockResolvedValue({} as any)

    const res = await request(app).post('/api/planning/commit').send({
      date: '2025-06-01',
      breakfast: 'recipe-b',
      lunch: 'recipe-l',
      dinner: 'recipe-d',
    })

    expect(res.status).toBe(200)
    expect(mockPrisma.mealPlan.upsert).toHaveBeenCalledTimes(3)
    expect(res.body.plans).toHaveLength(3)
  })

  it('skips null slots', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.deckSession.create.mockResolvedValue({ id: 'session-1' } as any)
    mockPrisma.mealPlan.upsert.mockResolvedValue(basePlan as any)
    mockPrisma.deckSession.update.mockResolvedValue({} as any)

    await request(app).post('/api/planning/commit').send({
      date: '2025-06-01',
      breakfast: null,
      lunch: 'recipe-l',
      dinner: null,
    })

    expect(mockPrisma.mealPlan.upsert).toHaveBeenCalledTimes(1) // only lunch
  })

  it('returns 400 for missing date', async () => {
    const res = await request(app).post('/api/planning/commit').send({ breakfast: 'r1' })
    expect(res.status).toBe(400)
  })
})

describe('PUT /api/planning/:id/status', () => {
  it('updates plan status', async () => {
    mockPrisma.mealPlan.update.mockResolvedValue({ ...basePlan, status: 'COOKED' } as any)
    const res = await request(app).put('/api/planning/plan-1/status').send({ status: 'COOKED' })
    expect(res.status).toBe(200)
    expect(mockPrisma.mealPlan.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { status: 'COOKED' },
    }))
  })

  it('returns 400 for invalid status', async () => {
    const res = await request(app).put('/api/planning/plan-1/status').send({ status: 'INVALID' })
    expect(res.status).toBe(400)
  })
})

describe('POST /api/planning/shuffle', () => {
  it('calls AI shuffle and returns combo', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.recipe.findMany
      .mockResolvedValueOnce([{ id: 'b1', name: 'Poha', cuisineType: 'Indian', totalTimeMinutes: 15 }] as any)
      .mockResolvedValueOnce([{ id: 'l1', name: 'Dal Rice', cuisineType: 'Indian', totalTimeMinutes: 30 }] as any)
      .mockResolvedValueOnce([{ id: 'd1', name: 'Paneer Tikka', cuisineType: 'Indian', totalTimeMinutes: 45 }] as any)

    mockShuffle.mockResolvedValue({ breakfast: 'b1', lunch: 'l1', dinner: 'd1' })

    const res = await request(app).post('/api/planning/shuffle').send({
      date: '2025-06-01',
      breakfastIds: ['b1'],
      lunchIds: ['l1'],
      dinnerIds: ['d1'],
    })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ breakfast: 'b1', lunch: 'l1', dinner: 'd1' })
    expect(mockShuffle).toHaveBeenCalledTimes(1)
  })
})
