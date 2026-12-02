import type { NextFunction, Request, Response } from 'express'
import { User } from '../model/index.ts'
import { verifyToken } from '../services/token.ts'

const unauthorized = (res: Response, error: string) =>
	res.status(401).json({ error })

const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
	const [scheme, token] = (req.headers.authorization ?? '').split(' ')
	if (scheme !== 'Bearer' || !token) {
		return unauthorized(res, 'Authentication required')
	}

	let claims: Awaited<ReturnType<typeof verifyToken>>
	try {
		claims = await verifyToken(token)
	} catch {
		return unauthorized(res, 'Session is invalid or has expired')
	}

	if (!(await User.exists({ _id: claims.userId }))) {
		return unauthorized(res, 'Session is invalid or has expired')
	}

	res.locals.userId = claims.userId
	next()
}

export const currentUserId = (res: Response): string => res.locals.userId

export default requireAuth
