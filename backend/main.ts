import fs from 'node:fs'
import mongoose from 'mongoose'
import app from './app.ts'
import config from './config.ts'
import logger from './services/logger.ts'

fs.mkdirSync(config.uploadDir, { recursive: true })

await mongoose.connect(config.mongodbUri)
logger.info('connected to database', { database: mongoose.connection.name })

app.listen(config.port, () => {
	logger.info('server listening', { port: config.port })
})
