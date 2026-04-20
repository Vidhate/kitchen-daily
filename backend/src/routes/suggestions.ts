import { Router } from 'express'
import { Recipe } from '@prisma/client'
import prisma from '../db'
import { generateRecipe, generateSuggestions } from '../services/ai'

export const suggestionsRouter = Router()

const EAT_OUT_RECIPE_NAME = '🍽️ Eat Out'

async function ensureEatOutRecipe() {
  let eatOut = await prisma.recipe.findFirst({ where: { isEatingOut: true } })
  if (!eatOut) {
    eatOut = await prisma.recipe.create({
      data: {
        name: EAT_OUT_RECIPE_NAME,
        description: 'Head out and enjoy a meal at a restaurant or order in.',
        isEatingOut: true,
        sourceType: 'MANUAL',
        mealTypes: JSON.stringify(['breakfast', 'lunch', 'dinner']),
        totalTimeMinutes: 0,
        tags: JSON.stringify(['eat out', 'restaurant', 'order in']),
        instructions: 'Pick your favourite spot!',
      },
    })
  }
  return eatOut
}

suggestionsRouter.get('/', async (req, res) => {
  const { date, slot } = req.query as { date: string; slot: string }
  if (!date || !slot) return res.status(400).json({ error: 'date and slot required' })

  const mealSlot = slot.toUpperCase() as 'BREAKFAST' | 'LUNCH' | 'DINNER'
  const profile = await prisma.userProfile.findFirst()
  if (!profile) return res.status(404).json({ error: 'No profile' })

  // Build 3-day window to exclude
  const planDate = new Date(date)
  const windowDates: string[] = []
  for (let i = -3; i <= 3; i++) {
    const d = new Date(planDate)
    d.setDate(d.getDate() + i)
    windowDates.push(d.toISOString().split('T')[0])
  }

  const recentMealPlans = await prisma.mealPlan.findMany({
    where: { userId: profile.id, date: { in: windowDates }, mealSlot },
    select: { recipeId: true },
  })
  const recentIds = recentMealPlans.map(m => m.recipeId).filter(Boolean) as string[]

  const favorites = await prisma.userRecipePreference.findMany({
    where: { userId: profile.id, isFavorited: true },
    select: { recipeId: true },
  })
  const favoriteIds = favorites.map(f => f.recipeId)

  const allRecipes = await prisma.recipe.findMany({
    where: { isEatingOut: false },
    select: { id: true, name: true, cuisineType: true, mealTypes: true, totalTimeMinutes: true, tags: true },
  })

  const availableRecipes = allRecipes.map(r => ({
    ...r,
    mealTypes: JSON.parse(r.mealTypes as string) as string[],
    tags: JSON.parse(r.tags as string) as string[],
  }))

  // Get 6 AI-selected IDs from existing recipes
  const selectedIds = await generateSuggestions({
    userProfile: {
      dietaryRestrictions: JSON.parse(profile.dietaryRestrictions),
      allergies: JSON.parse(profile.allergies),
      cuisinePreferences: JSON.parse(profile.cuisinePreferences),
      dislikedIngredients: JSON.parse(profile.dislikedIngredients),
      breakfastTimeBudget: profile.breakfastTimeBudget,
      lunchTimeBudget: profile.lunchTimeBudget,
      dinnerTimeBudget: profile.dinnerTimeBudget,
    },
    recentMealPlanRecipeIds: recentIds,
    favoriteRecipeIds: favoriteIds,
    availableRecipes,
    mealSlot,
    planDate: date,
  })

  // Generate 1 new discovery recipe
  const cuisines = JSON.parse(profile.cuisinePreferences) as string[]
  const randomCuisine = cuisines[Math.floor(Math.random() * cuisines.length)] || 'any'
  const discoveryDish = `A new ${randomCuisine} ${mealSlot.toLowerCase()} dish I haven't tried`
  let discoveryRecipe: (Recipe & { ingredients: { id: string; name: string; quantity: number | null; unit: string | null; notes: string | null; isOptional: boolean; recipeId: string }[] }) | undefined
  try {
    const generated = await generateRecipe(discoveryDish, {
      dietaryRestrictions: JSON.parse(profile.dietaryRestrictions),
      allergies: JSON.parse(profile.allergies),
      cuisinePreferences: cuisines,
    })
    discoveryRecipe = await prisma.recipe.create({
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
        ingredients: { create: generated.ingredients },
      },
      include: { ingredients: true },
    })
  } catch (e) {
    console.error('Discovery recipe generation failed', e)
  }

  const eatOut = await ensureEatOutRecipe()

  // Fetch full recipe objects for selected IDs
  const existingRecipes = await prisma.recipe.findMany({
    where: { id: { in: selectedIds } },
    include: { ingredients: true },
  })

  const deck = [
    ...existingRecipes,
    ...(discoveryRecipe ? [discoveryRecipe] : []),
    eatOut,
  ].map(r => ({
    ...r,
    mealTypes: JSON.parse(r.mealTypes as string),
    tags: JSON.parse(r.tags as string),
    isNew: r.id === discoveryRecipe?.id,
    isEatingOut: r.isEatingOut,
  }))

  return res.json(deck)
})
