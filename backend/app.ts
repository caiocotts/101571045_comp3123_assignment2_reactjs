import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { employeeRouter, healthRouter, userRouter } from './api/index.ts'
import config from './config.ts'
import requireAuth from './middleware/auth.ts'
import { errorHandler, notFound } from './middleware/errorHandler.ts'
import requestLogger from './middleware/requestLogger.ts'

const app = express()
const baseEndpoint = '/api/v1'

app.use(requestLogger)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(
	cors({
		origin: config.corsOrigin,
		methods: ['GET', 'POST', 'PUT', 'DELETE'],
		allowedHeaders: ['Content-Type', 'Authorization'],
		exposedHeaders: ['RateLimit', 'RateLimit-Policy', 'Retry-After'],
	}),
)
app.use(express.json({ limit: '100kb' }))

app.use('/health', healthRouter)
app.use('/uploads', express.static(config.uploadDir, { index: false }))
app.use(`${baseEndpoint}/user`, userRouter)
app.use(`${baseEndpoint}/emp`, requireAuth, employeeRouter)

app.use(notFound)
app.use(errorHandler)

export default app
