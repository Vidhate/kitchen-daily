import request from 'supertest'
import app from '../app'
import prisma from '../db'

jest.mock('../db')

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockPrisma = prisma as any

const baseProfile = {
  id: 'profile-1',
  name: 'Arjun',
  householdSize: 2,
  dietaryRestrictions: '["vegetarian"]',
  allergies: '["peanuts"]',
  cuisinePreferences: '["Indian"]',
  dislikedIngredients: '["cilantro"]',
  breakfastTimeBudget: 15,
  lunchTimeBudget: 30,
  dinnerTimeBudget: 45,
  onboardingComplete: true,
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('GET /api/profile', () => {
  it('returns 404 when no profile', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    const res = await request(app).get('/api/profile')
    expect(res.status).toBe(404)
  })

  it('returns parsed profile with arrays', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    const res = await request(app).get('/api/profile')
    expect(res.status).toBe(200)
    expect(res.body.dietaryRestrictions).toEqual(['vegetarian'])
    expect(res.body.allergies).toEqual(['peanuts'])
    expect(res.body.cuisinePreferences).toEqual(['Indian'])
    expect(res.body.dislikedIngredients).toEqual(['cilantro'])
  })
})

describe('PUT /api/profile', () => {
  it('returns 404 when no profile exists', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(null)
    const res = await request(app).put('/api/profile').send({ name: 'New Name' })
    expect(res.status).toBe(404)
  })

  it('updates profile fields', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    const updated = { ...baseProfile, name: 'Updated Name', householdSize: 3 }
    mockPrisma.userProfile.update.mockResolvedValue(updated)

    const res = await request(app).put('/api/profile').send({ name: 'Updated Name', householdSize: 3 })
    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Updated Name')
    expect(mockPrisma.userProfile.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ name: 'Updated Name', householdSize: 3 }),
    }))
  })

  it('serializes array fields to JSON strings', async () => {
    mockPrisma.userProfile.findFirst.mockResolvedValue(baseProfile)
    mockPrisma.userProfile.update.mockResolvedValue({
      ...baseProfile,
      dietaryRestrictions: '["vegan","gluten-free"]',
    })

    await request(app).put('/api/profile').send({ dietaryRestrictions: ['vegan', 'gluten-free'] })

    expect(mockPrisma.userProfile.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ dietaryRestrictions: '["vegan","gluten-free"]' }),
    }))
  })
})
