import { Router } from 'express'
import { z, ZodError } from 'zod'
import prisma from '../db'
import { generateRecipe } from '../services/ai'

export const onboardingRouter = Router()

const ProfileSchema = z.object({
  name: z.string().min(1),
  householdSize: z.number().int().min(1).default(1),
  dietaryRestrictions: z.array(z.string()).default([]),
  allergies: z.array(z.string()).default([]),
  cuisinePreferences: z.array(z.string()).default([]),
  dislikedIngredients: z.array(z.string()).default([]),
  breakfastTimeBudget: z.number().int().min(5).max(120).default(15),
  lunchTimeBudget: z.number().int().min(5).max(120).default(30),
  dinnerTimeBudget: z.number().int().min(5).max(120).default(45),
  seedDishes: z.array(z.string()).default([]),
})

onboardingRouter.post('/complete', async (req, res) => {
  try {
    const data = ProfileSchema.parse(req.body)

    const existing = await prisma.userProfile.findFirst()
    if (existing) {
      return res.status(400).json({ error: 'Profile already exists' })
    }

    const profile = await prisma.userProfile.create({
      data: {
        name: data.name,
        householdSize: data.householdSize,
        dietaryRestrictions: JSON.stringify(data.dietaryRestrictions),
        allergies: JSON.stringify(data.allergies),
        cuisinePreferences: JSON.stringify(data.cuisinePreferences),
        dislikedIngredients: JSON.stringify(data.dislikedIngredients),
        breakfastTimeBudget: data.breakfastTimeBudget,
        lunchTimeBudget: data.lunchTimeBudget,
        dinnerTimeBudget: data.dinnerTimeBudget,
        onboardingComplete: true,
      },
    })

    const generatedRecipes = []
    for (const dishName of data.seedDishes.slice(0, 8)) {
      try {
        const generated = await generateRecipe(dishName, {
          dietaryRestrictions: data.dietaryRestrictions,
          allergies: data.allergies,
          cuisinePreferences: data.cuisinePreferences,
        })
        const recipe = await prisma.recipe.create({
          data: {
            name: generated.name,
            description: generated.description,
            sourceType: 'AI_GENERATED',
            cuisineType: generated.cuisineType,
            mealTypes: JSON.stringify(generated.mealTypes),
            prepTimeMinutes: generated.prepTimeMinutes,
            cookTimeMinutes: generated.cookTimeMinutes,
            totalTimeMinutes: generated.totalTimeMinutes,
            servings: generated.servings,
            difficulty: generated.difficulty,
            instructions: generated.instructions,
            tags: JSON.stringify(generated.tags),
            caloriesPerServing: generated.caloriesPerServing,
            proteinG: generated.proteinG,
            carbsG: generated.carbsG,
            fatG: generated.fatG,
            ingredients: {
              create: generated.ingredients.map(ing => ({
                name: ing.name,
                quantity: ing.quantity,
                unit: ing.unit,
                notes: ing.notes,
                isOptional: ing.isOptional,
              })),
            },
          },
          include: { ingredients: true },
        })
        generatedRecipes.push(recipe)
      } catch (e) {
        console.error(`Failed to generate recipe for "${dishName}":`, e)
      }
    }

    return res.json({ profile, recipes: generatedRecipes })
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    console.error(e)
    return res.status(500).json({ error: 'Onboarding failed', details: String(e) })
  }
})

onboardingRouter.get('/status', async (_req, res) => {
  const profile = await prisma.userProfile.findFirst()
  return res.json({ complete: profile?.onboardingComplete ?? false, profile })
})
