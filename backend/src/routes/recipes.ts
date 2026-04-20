import { Router } from 'express'
import { z, ZodError } from 'zod'
import prisma from '../db'
import { generateRecipe } from '../services/ai'

export const recipesRouter = Router()

function formatRecipe(r: any) {
  return {
    ...r,
    mealTypes: typeof r.mealTypes === 'string' ? JSON.parse(r.mealTypes) : r.mealTypes,
    tags: typeof r.tags === 'string' ? JSON.parse(r.tags) : r.tags,
  }
}

recipesRouter.get('/', async (req, res) => {
  const { mealType, search } = req.query
  let recipes = await prisma.recipe.findMany({
    include: { ingredients: true },
    orderBy: { createdAt: 'desc' },
  })

  if (mealType) {
    recipes = recipes.filter(r => {
      const types: string[] = typeof r.mealTypes === 'string' ? JSON.parse(r.mealTypes) : []
      return types.includes((mealType as string).toLowerCase())
    })
  }
  if (search) {
    const q = (search as string).toLowerCase()
    recipes = recipes.filter(r => r.name.toLowerCase().includes(q))
  }

  return res.json(recipes.map(formatRecipe))
})

recipesRouter.get('/:id', async (req, res) => {
  const recipe = await prisma.recipe.findUnique({
    where: { id: req.params.id },
    include: { ingredients: true },
  })
  if (!recipe) return res.status(404).json({ error: 'Recipe not found' })
  return res.json(formatRecipe(recipe))
})

const RecipeSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  sourceUrl: z.string().optional(),
  sourceType: z.enum(['MANUAL', 'AI_GENERATED', 'WEB_IMPORT']).default('MANUAL'),
  isEatingOut: z.boolean().default(false),
  cuisineType: z.string().optional(),
  mealTypes: z.array(z.string()).default([]),
  prepTimeMinutes: z.number().int().optional(),
  cookTimeMinutes: z.number().int().optional(),
  totalTimeMinutes: z.number().int().optional(),
  servings: z.number().int().default(2),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  instructions: z.string().optional(),
  tags: z.array(z.string()).default([]),
  ingredients: z.array(z.object({
    name: z.string(),
    quantity: z.number().optional().nullable(),
    unit: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    isOptional: z.boolean().default(false),
  })).default([]),
})

recipesRouter.post('/', async (req, res) => {
  try {
    const data = RecipeSchema.parse(req.body)
    const { ingredients, mealTypes, tags, ...rest } = data
    const recipe = await prisma.recipe.create({
      data: {
        ...rest,
        mealTypes: JSON.stringify(mealTypes),
        tags: JSON.stringify(tags),
        ingredients: { create: ingredients },
      },
      include: { ingredients: true },
    })
    return res.status(201).json(formatRecipe(recipe))
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})

recipesRouter.put('/:id', async (req, res) => {
  try {
    const existing = await prisma.recipe.findUnique({ where: { id: req.params.id } })
    if (!existing) return res.status(404).json({ error: 'Recipe not found' })

    const data = RecipeSchema.partial().parse(req.body)
    const { ingredients, mealTypes, tags, ...rest } = data

    const recipe = await prisma.recipe.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(mealTypes && { mealTypes: JSON.stringify(mealTypes) }),
        ...(tags && { tags: JSON.stringify(tags) }),
      },
      include: { ingredients: true },
    })
    return res.json(formatRecipe(recipe))
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})

recipesRouter.delete('/:id', async (req, res) => {
  await prisma.recipe.delete({ where: { id: req.params.id } })
  return res.json({ success: true })
})

recipesRouter.post('/generate', async (req, res) => {
  try {
    const { dishName } = z.object({ dishName: z.string().min(1) }).parse(req.body)

    const profile = await prisma.userProfile.findFirst()
    const userContext = {
      dietaryRestrictions: profile ? JSON.parse(profile.dietaryRestrictions) : [],
      allergies: profile ? JSON.parse(profile.allergies) : [],
      cuisinePreferences: profile ? JSON.parse(profile.cuisinePreferences) : [],
    }

    const generated = await generateRecipe(dishName, userContext)
    const { ingredients, mealTypes, tags, ...rest } = generated

    const recipe = await prisma.recipe.create({
      data: {
        ...rest,
        sourceType: 'AI_GENERATED',
        mealTypes: JSON.stringify(mealTypes),
        tags: JSON.stringify(tags),
        ingredients: { create: ingredients },
      },
      include: { ingredients: true },
    })
    return res.status(201).json(formatRecipe(recipe))
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})

recipesRouter.post('/:id/feedback', async (req, res) => {
  try {
    const { rating, feedbackNotes, isFavorited } = z.object({
      rating: z.number().int().min(1).max(5).optional(),
      feedbackNotes: z.string().optional(),
      isFavorited: z.boolean().optional(),
    }).parse(req.body)

    const profile = await prisma.userProfile.findFirst()
    if (!profile) return res.status(404).json({ error: 'No profile' })

    const pref = await prisma.userRecipePreference.upsert({
      where: { userId_recipeId: { userId: profile.id, recipeId: req.params.id } },
      create: { userId: profile.id, recipeId: req.params.id, rating, feedbackNotes, isFavorited: isFavorited ?? false },
      update: { rating, feedbackNotes, ...(isFavorited !== undefined && { isFavorited }) },
    })
    return res.json(pref)
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})
