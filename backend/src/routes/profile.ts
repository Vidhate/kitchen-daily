import { Router } from 'express'
import { z, ZodError } from 'zod'
import prisma from '../db'

export const profileRouter = Router()

function parseJsonField(val: string): string[] {
  try { return JSON.parse(val) } catch { return [] }
}

function formatProfile(p: {
  id: string; name: string; householdSize: number;
  dietaryRestrictions: string; allergies: string;
  cuisinePreferences: string; dislikedIngredients: string;
  breakfastTimeBudget: number; lunchTimeBudget: number;
  dinnerTimeBudget: number; onboardingComplete: boolean;
  createdAt: Date; updatedAt: Date;
}) {
  return {
    ...p,
    dietaryRestrictions: parseJsonField(p.dietaryRestrictions),
    allergies: parseJsonField(p.allergies),
    cuisinePreferences: parseJsonField(p.cuisinePreferences),
    dislikedIngredients: parseJsonField(p.dislikedIngredients),
  }
}

profileRouter.get('/', async (_req, res) => {
  const profile = await prisma.userProfile.findFirst()
  if (!profile) return res.status(404).json({ error: 'No profile found' })
  return res.json(formatProfile(profile))
})

const UpdateSchema = z.object({
  name: z.string().optional(),
  householdSize: z.number().int().min(1).optional(),
  dietaryRestrictions: z.array(z.string()).optional(),
  allergies: z.array(z.string()).optional(),
  cuisinePreferences: z.array(z.string()).optional(),
  dislikedIngredients: z.array(z.string()).optional(),
  breakfastTimeBudget: z.number().int().optional(),
  lunchTimeBudget: z.number().int().optional(),
  dinnerTimeBudget: z.number().int().optional(),
})

profileRouter.put('/', async (req, res) => {
  try {
    const profile = await prisma.userProfile.findFirst()
    if (!profile) return res.status(404).json({ error: 'No profile found' })

    const data = UpdateSchema.parse(req.body)
    const updated = await prisma.userProfile.update({
      where: { id: profile.id },
      data: {
        ...data,
        dietaryRestrictions: data.dietaryRestrictions ? JSON.stringify(data.dietaryRestrictions) : undefined,
        allergies: data.allergies ? JSON.stringify(data.allergies) : undefined,
        cuisinePreferences: data.cuisinePreferences ? JSON.stringify(data.cuisinePreferences) : undefined,
        dislikedIngredients: data.dislikedIngredients ? JSON.stringify(data.dislikedIngredients) : undefined,
      },
    })
    return res.json(formatProfile(updated))
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})
