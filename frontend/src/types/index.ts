export interface UserProfile {
  id: string
  name: string
  householdSize: number
  dietaryRestrictions: string[]
  allergies: string[]
  cuisinePreferences: string[]
  dislikedIngredients: string[]
  breakfastTimeBudget: number
  lunchTimeBudget: number
  dinnerTimeBudget: number
  onboardingComplete: boolean
  createdAt: string
  updatedAt: string
}

export interface RecipeIngredient {
  id: string
  recipeId: string
  name: string
  quantity: number | null
  unit: string | null
  notes: string | null
  isOptional: boolean
}

export interface Recipe {
  id: string
  name: string
  description: string | null
  sourceUrl: string | null
  sourceType: 'MANUAL' | 'AI_GENERATED' | 'WEB_IMPORT'
  isEatingOut: boolean
  cuisineType: string | null
  mealTypes: string[]
  prepTimeMinutes: number | null
  cookTimeMinutes: number | null
  totalTimeMinutes: number | null
  servings: number
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | null
  instructions: string | null
  tags: string[]
  caloriesPerServing: number | null
  proteinG: number | null
  carbsG: number | null
  fatG: number | null
  ingredients: RecipeIngredient[]
  isNew?: boolean
  createdAt: string
  updatedAt: string
}

export interface MealPlan {
  id: string
  userId: string
  date: string
  mealSlot: 'BREAKFAST' | 'LUNCH' | 'DINNER'
  recipeId: string | null
  recipe: Recipe | null
  assignedTo: string | null
  status: 'PLANNED' | 'COOKED' | 'SKIPPED' | 'EATING_OUT'
  notes: string | null
}
