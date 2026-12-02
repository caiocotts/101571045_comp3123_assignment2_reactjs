import type { NextFunction, Request, Response } from 'express'
import logger from '../services/logger.ts'

const requestLogger = (req: Request, res: Response, next: NextFunction) => {
	const start = performance.now()
	res.on('finish', () => {
		logger.access({
			method: req.method,
			path: req.originalUrl,
			status: res.statusCode,
			durationMs: Math.round(performance.now() - start),
			ip: req.ip,
			userId: res.locals.userId,
		})
	})
	next()
}

export default requestLogger
