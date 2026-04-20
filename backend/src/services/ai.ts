import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface GeneratedRecipe {
  name: string
  description: string
  cuisineType: string
  mealTypes: string[]
  prepTimeMinutes: number
  cookTimeMinutes: number
  totalTimeMinutes: number
  servings: number
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  instructions: string
  tags: string[]
  ingredients: {
    name: string
    quantity: number | null
    unit: string | null
    notes: string | null
    isOptional: boolean
  }[]
  caloriesPerServing: number | null
  proteinG: number | null
  carbsG: number | null
  fatG: number | null
}

export async function generateRecipe(
  dishName: string,
  userContext: { dietaryRestrictions: string[]; allergies: string[]; cuisinePreferences: string[] }
): Promise<GeneratedRecipe> {
  const prompt = `Generate a detailed recipe for "${dishName}".

User dietary context:
- Dietary restrictions: ${userContext.dietaryRestrictions.join(', ') || 'none'}
- Allergies: ${userContext.allergies.join(', ') || 'none'}
- Cuisine preferences: ${userContext.cuisinePreferences.join(', ') || 'any'}

Return ONLY valid JSON matching this exact structure:
{
  "name": string,
  "description": string (1-2 sentences),
  "cuisineType": string,
  "mealTypes": string[] (subset of: ["breakfast","lunch","dinner","snack"]),
  "prepTimeMinutes": number,
  "cookTimeMinutes": number,
  "totalTimeMinutes": number,
  "servings": number,
  "difficulty": "EASY" | "MEDIUM" | "HARD",
  "instructions": string (numbered steps separated by newlines),
  "tags": string[] (3-6 descriptive tags),
  "ingredients": [{ "name": string, "quantity": number | null, "unit": string | null, "notes": string | null, "isOptional": boolean }],
  "caloriesPerServing": number | null,
  "proteinG": number | null,
  "carbsG": number | null,
  "fatG": number | null
}`

  const response = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('No JSON found in AI response')
  return JSON.parse(jsonMatch[0]) as GeneratedRecipe
}

export interface SuggestionContext {
  userProfile: {
    dietaryRestrictions: string[]
    allergies: string[]
    cuisinePreferences: string[]
    dislikedIngredients: string[]
    breakfastTimeBudget: number
    lunchTimeBudget: number
    dinnerTimeBudget: number
  }
  recentMealPlanRecipeIds: string[]
  favoriteRecipeIds: string[]
  availableRecipes: { id: string; name: string; cuisineType: string | null; mealTypes: string[]; totalTimeMinutes: number | null; tags: string[] }[]
  mealSlot: 'BREAKFAST' | 'LUNCH' | 'DINNER'
  planDate: string
}

export async function generateSuggestions(ctx: SuggestionContext): Promise<string[]> {
  const timeBudget = ctx.mealSlot === 'BREAKFAST'
    ? ctx.userProfile.breakfastTimeBudget
    : ctx.mealSlot === 'LUNCH'
    ? ctx.userProfile.lunchTimeBudget
    : ctx.userProfile.dinnerTimeBudget

  const eligible = ctx.availableRecipes
    .filter(r => r.mealTypes.includes(ctx.mealSlot.toLowerCase()))
    .filter(r => !ctx.recentMealPlanRecipeIds.includes(r.id))
    .filter(r => !r.totalTimeMinutes || r.totalTimeMinutes <= timeBudget * 1.3)

  if (eligible.length <= 6) return eligible.map(r => r.id)

  const prompt = `You are a meal planning assistant. Pick the best 6 recipe IDs from the list below for ${ctx.mealSlot} on ${ctx.planDate}.

User profile:
- Dietary restrictions: ${ctx.userProfile.dietaryRestrictions.join(', ') || 'none'}
- Cuisine preferences: ${ctx.userProfile.cuisinePreferences.join(', ') || 'any'}
- Time budget: ${timeBudget} minutes
- Favorites: ${ctx.favoriteRecipeIds.length} marked

Avoid repeating recently eaten meals.
Prefer variety in cuisine types.
Prefer favorites occasionally but not always.

Available recipes (id | name | cuisine | time):
${eligible.map(r => `${r.id} | ${r.name} | ${r.cuisineType || 'unknown'} | ${r.totalTimeMinutes || '?'}min`).join('\n')}

Return ONLY a JSON array of 6 recipe IDs: ["id1","id2",...]`

  const response = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '[]'
  const match = text.match(/\[[\s\S]*?\]/)
  if (!match) return eligible.slice(0, 6).map(r => r.id)
  const ids = JSON.parse(match[0]) as string[]
  return ids.filter(id => eligible.some(r => r.id === id))
}

export interface ShuffleContext {
  userProfile: {
    dietaryRestrictions: string[]
    cuisinePreferences: string[]
    breakfastTimeBudget: number
    lunchTimeBudget: number
    dinnerTimeBudget: number
  }
  breakfastOptions: { id: string; name: string; cuisineType: string | null; totalTimeMinutes: number | null }[]
  lunchOptions: { id: string; name: string; cuisineType: string | null; totalTimeMinutes: number | null }[]
  dinnerOptions: { id: string; name: string; cuisineType: string | null; totalTimeMinutes: number | null }[]
  planDate: string
}

export async function shuffleCombination(ctx: ShuffleContext): Promise<{ breakfast: string; lunch: string; dinner: string }> {
  const prompt = `Pick the best balanced combination of breakfast, lunch, and dinner from these options for ${ctx.planDate}.

Consider: variety across cuisines, nutritional balance, time budgets (breakfast: ${ctx.userProfile.breakfastTimeBudget}min, lunch: ${ctx.userProfile.lunchTimeBudget}min, dinner: ${ctx.userProfile.dinnerTimeBudget}min).

Breakfast options: ${ctx.breakfastOptions.map(r => `${r.id}:${r.name}`).join(', ')}
Lunch options: ${ctx.lunchOptions.map(r => `${r.id}:${r.name}`).join(', ')}
Dinner options: ${ctx.dinnerOptions.map(r => `${r.id}:${r.name}`).join(', ')}

Return ONLY JSON: { "breakfast": "id", "lunch": "id", "dinner": "id" }`

  const response = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: 200,
    messages: [{ role: 'user', content: prompt }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
  const match = text.match(/\{[\s\S]*?\}/)
  if (!match) {
    return {
      breakfast: ctx.breakfastOptions[0]?.id,
      lunch: ctx.lunchOptions[0]?.id,
      dinner: ctx.dinnerOptions[0]?.id,
    }
  }
  return JSON.parse(match[0])
}
