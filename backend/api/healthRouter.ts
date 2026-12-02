import express from 'express'
import mongoose from 'mongoose'

const healthRouter = express.Router()

healthRouter.get('/', (_req, res) => {
	const database =
		mongoose.connection.readyState === mongoose.ConnectionStates.connected
			? 'connected'
			: 'disconnected'
	res.status(database === 'connected' ? 200 : 503).json({
		status: database === 'connected' ? 'ok' : 'degraded',
		database,
		uptimeSeconds: Math.round(process.uptime()),
	})
})

export default healthRouter
