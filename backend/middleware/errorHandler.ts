import type { NextFunction, Request, Response } from 'express'
import logger from '../services/logger.ts'

export const notFound = (_req: Request, res: Response) => {
	res.status(404).json({ error: 'Route not found' })
}

export const errorHandler = (
	err: unknown,
	req: Request,
	res: Response,
	_next: NextFunction,
) => {
	if (err instanceof SyntaxError && 'body' in err) {
		return res.status(400).json({ error: 'Request body must be valid JSON' })
	}
	logger.error('unhandled error', {
		method: req.method,
		path: req.originalUrl,
		error: err instanceof Error ? err.stack : String(err),
	})
	res.status(500).json({ error: 'Internal server error' })
}
