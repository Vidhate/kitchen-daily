import 'dotenv/config'
import prisma from '../db'

async function reset() {
  console.log('🗑️  Resetting Kitchen Daily database...\n')

  const deletions = [
    { name: 'DeckActions',            fn: () => prisma.deckAction.deleteMany() },
    { name: 'DeckSessions',           fn: () => prisma.deckSession.deleteMany() },
    { name: 'MealPlans',              fn: () => prisma.mealPlan.deleteMany() },
    { name: 'UserRecipePreferences',  fn: () => prisma.userRecipePreference.deleteMany() },
    { name: 'RecipeIngredients',      fn: () => prisma.recipeIngredient.deleteMany() },
    { name: 'Recipes',                fn: () => prisma.recipe.deleteMany() },
    { name: 'UserProfile',            fn: () => prisma.userProfile.deleteMany() },
  ]

  for (const { name, fn } of deletions) {
    const { count } = await fn()
    console.log(`  ✓ ${name.padEnd(26)} ${count} record(s) deleted`)
  }

  console.log('\n✅ Done. Restart the server and re-run onboarding.')
}

reset()
  .catch(e => { console.error('Reset failed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
