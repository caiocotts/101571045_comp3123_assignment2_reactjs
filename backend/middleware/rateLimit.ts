import { rateLimit } from 'express-rate-limit'
import config from '../config.ts'
import logger from '../services/logger.ts'

export const authRateLimit = rateLimit({
	windowMs: config.authRateWindowMinutes * 60 * 1000,
	limit: config.authRateLimit,
	standardHeaders: 'draft-8',
	legacyHeaders: false,
	handler: (req, res, _next, options) => {
		logger.warn('rate limit exceeded', { path: req.originalUrl, ip: req.ip })
		res.status(options.statusCode).json({
			error: 'Too many attempts, please try again later',
		})
	},
})
