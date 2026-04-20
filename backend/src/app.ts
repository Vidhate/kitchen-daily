import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { profileRouter } from './routes/profile'
import { recipesRouter } from './routes/recipes'
import { suggestionsRouter } from './routes/suggestions'
import { planningRouter } from './routes/planning'
import { onboardingRouter } from './routes/onboarding'

const app = express()
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())
app.use('/api/onboarding', onboardingRouter)
app.use('/api/profile', profileRouter)
app.use('/api/recipes', recipesRouter)
app.use('/api/suggestions', suggestionsRouter)
app.use('/api/planning', planningRouter)
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

export default app
