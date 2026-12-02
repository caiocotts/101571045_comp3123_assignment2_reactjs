import { jwtVerify, SignJWT } from 'jose'
import config from '../config.ts'

const secret = new TextEncoder().encode(config.jwtSecret)

export const signToken = (userId: string, username: string) =>
	new SignJWT({ username })
		.setProtectedHeader({ alg: 'HS256' })
		.setSubject(userId)
		.setIssuedAt()
		.setExpirationTime(config.jwtExpiresIn)
		.sign(secret)

export const verifyToken = async (token: string) => {
	const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] })
	if (typeof payload.sub !== 'string') {
		throw new Error('token has no subject')
	}
	return { userId: payload.sub, username: String(payload.username ?? '') }
}
