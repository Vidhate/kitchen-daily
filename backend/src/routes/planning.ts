import { Router } from 'express'
import { z, ZodError } from 'zod'
import prisma from '../db'
import { shuffleCombination } from '../services/ai'

export const planningRouter = Router()

planningRouter.get('/week', async (req, res) => {
  const { weekStart } = req.query as { weekStart: string }
  const profile = await prisma.userProfile.findFirst()
  if (!profile) return res.status(404).json({ error: 'No profile' })

  const start = new Date(weekStart || new Date().toISOString().split('T')[0])
  const dates: string[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    dates.push(d.toISOString().split('T')[0])
  }

  const plans = await prisma.mealPlan.findMany({
    where: { userId: profile.id, date: { in: dates } },
    include: { recipe: { include: { ingredients: true } } },
  })

  return res.json(plans.map(p => ({
    ...p,
    recipe: p.recipe ? {
      ...p.recipe,
      mealTypes: JSON.parse(p.recipe.mealTypes as string),
      tags: JSON.parse(p.recipe.tags as string),
    } : null,
  })))
})

planningRouter.post('/commit', async (req, res) => {
  try {
    const CommitSchema = z.object({
      date: z.string(),
      breakfast: z.string().nullable(),
      lunch: z.string().nullable(),
      dinner: z.string().nullable(),
    })
    const { date, breakfast, lunch, dinner } = CommitSchema.parse(req.body)

    const profile = await prisma.userProfile.findFirst()
    if (!profile) return res.status(404).json({ error: 'No profile' })

    const session = await prisma.deckSession.create({
      data: { userId: profile.id, planDate: date, status: 'ACTIVE' },
    })

    const slots = [
      { slot: 'BREAKFAST', recipeId: breakfast },
      { slot: 'LUNCH', recipeId: lunch },
      { slot: 'DINNER', recipeId: dinner },
    ]

    const plans = []
    for (const { slot, recipeId } of slots) {
      if (!recipeId) continue
      const plan = await prisma.mealPlan.upsert({
        where: { userId_date_mealSlot: { userId: profile.id, date, mealSlot: slot } },
        create: { userId: profile.id, sessionId: session.id, date, mealSlot: slot, recipeId, status: 'PLANNED' },
        update: { recipeId, sessionId: session.id, status: 'PLANNED' },
      })
      plans.push(plan)
    }

    await prisma.deckSession.update({ where: { id: session.id }, data: { status: 'COMPLETED' } })
    return res.json({ session, plans })
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})

planningRouter.put('/:id/status', async (req, res) => {
  try {
    const { status } = z.object({
      status: z.enum(['PLANNED', 'COOKED', 'SKIPPED', 'EATING_OUT']),
    }).parse(req.body)

    const plan = await prisma.mealPlan.update({
      where: { id: req.params.id },
      data: { status },
      include: { recipe: true },
    })
    return res.json(plan)
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})

planningRouter.post('/shuffle', async (req, res) => {
  try {
    const { date, breakfastIds, lunchIds, dinnerIds } = z.object({
      date: z.string(),
      breakfastIds: z.array(z.string()),
      lunchIds: z.array(z.string()),
      dinnerIds: z.array(z.string()),
    }).parse(req.body)

    const profile = await prisma.userProfile.findFirst()
    if (!profile) return res.status(404).json({ error: 'No profile' })

    const fetchOptions = async (ids: string[]) =>
      prisma.recipe.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true, cuisineType: true, totalTimeMinutes: true },
      })

    const [bOptions, lOptions, dOptions] = await Promise.all([
      fetchOptions(breakfastIds),
      fetchOptions(lunchIds),
      fetchOptions(dinnerIds),
    ])

    const combo = await shuffleCombination({
      userProfile: {
        dietaryRestrictions: JSON.parse(profile.dietaryRestrictions),
        cuisinePreferences: JSON.parse(profile.cuisinePreferences),
        breakfastTimeBudget: profile.breakfastTimeBudget,
        lunchTimeBudget: profile.lunchTimeBudget,
        dinnerTimeBudget: profile.dinnerTimeBudget,
      },
      breakfastOptions: bOptions,
      lunchOptions: lOptions,
      dinnerOptions: dOptions,
      planDate: date,
    })

    return res.json(combo)
  } catch (e) {
    if (e instanceof ZodError) return res.status(400).json({ error: e.errors })
    throw e
  }
})
