import { Recipe, UserProfile, MealPlan } from '../types'

export const mockProfile: UserProfile = {
  id: 'profile-1',
  name: 'Arjun',
  householdSize: 2,
  dietaryRestrictions: ['vegetarian'],
  allergies: [],
  cuisinePreferences: ['Indian', 'Italian'],
  dislikedIngredients: [],
  breakfastTimeBudget: 15,
  lunchTimeBudget: 30,
  dinnerTimeBudget: 45,
  onboardingComplete: true,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
}

export const mockRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: 'recipe-1',
  name: 'Dal Tadka',
  description: 'A delicious lentil dish',
  sourceUrl: null,
  sourceType: 'MANUAL',
  isEatingOut: false,
  cuisineType: 'Indian',
  mealTypes: ['lunch', 'dinner'],
  prepTimeMinutes: 10,
  cookTimeMinutes: 25,
  totalTimeMinutes: 35,
  servings: 4,
  difficulty: 'EASY',
  instructions: '1. Boil lentils\n2. Temper spices',
  tags: ['vegetarian', 'lentils'],
  caloriesPerServing: 280,
  proteinG: 14,
  carbsG: 42,
  fatG: 6,
  ingredients: [
    { id: 'ing-1', recipeId: 'recipe-1', name: 'Red lentils', quantity: 200, unit: 'g', notes: null, isOptional: false },
  ],
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
  ...overrides,
})

export const mockEatOut: Recipe = mockRecipe({
  id: 'eat-out',
  name: '🍽️ Eat Out',
  isEatingOut: true,
  description: 'Head out and enjoy a meal at a restaurant or order in.',
  totalTimeMinutes: 0,
  cuisineType: null,
  mealTypes: ['breakfast', 'lunch', 'dinner'],
})

export const mockMealPlan = (overrides: Partial<MealPlan> = {}): MealPlan => ({
  id: 'plan-1',
  userId: 'profile-1',
  date: new Date().toISOString().split('T')[0],
  mealSlot: 'DINNER',
  recipeId: 'recipe-1',
  recipe: mockRecipe(),
  assignedTo: null,
  status: 'PLANNED',
  notes: null,
  ...overrides,
})
