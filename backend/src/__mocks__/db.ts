const prisma = {
  userProfile: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  recipe: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  recipeIngredient: {
    deleteMany: jest.fn(),
  },
  userRecipePreference: {
    findMany: jest.fn(),
    upsert: jest.fn(),
  },
  mealPlan: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    upsert: jest.fn(),
    update: jest.fn(),
  },
  deckSession: {
    create: jest.fn(),
    update: jest.fn(),
  },
}

export default prisma
export { prisma }
