import bcrypt from 'bcrypt'
import express from 'express'
import mongoose from 'mongoose'
import { authRateLimit } from '../middleware/rateLimit.ts'
import { User } from '../model/index.ts'
import { signToken } from '../services/token.ts'
import MongoDBErrors from './mongoErrors.ts'
import {
	type FieldErrors,
	fromMongooseValidationError,
	missingFields,
	validationFailed,
} from './validation.ts'

type SignUpRequest = {
	username: string
	email: string
	password: string
}

type LoginRequest = {
	username?: string
	email?: string
	password: string
}

const userRouter = express.Router()

const checkMissingKeys = (s: SignUpRequest): string[] => {
	const missingKeys: string[] = []
	if (s.username === undefined) {
		missingKeys.push('username')
	}
	if (s.email === undefined) {
		missingKeys.push('email')
	}
	if (s.password === undefined) {
		missingKeys.push('password')
	}
	return missingKeys
}

const checkNonStringKeys = (body: Record<string, unknown>, keys: string[]) => {
	const fields: FieldErrors = {}
	for (const key of keys) {
		if (body[key] !== undefined && typeof body[key] !== 'string') {
			fields[key] = `${key} must be a string`
		}
	}
	return fields
}

const validatePassword = (p: string): string => {
	switch (true) {
		case Buffer.byteLength(p) > 72:
			return 'password must not be longer than 72 bytes'
		case p.length < 8:
			return 'password must be at least 8 characters'
		default:
			return ''
	}
}

const toPublicUser = (user: {
	_id: unknown
	username: string
	email: string
}) => ({
	id: user._id,
	username: user.username,
	email: user.email,
})

userRouter.post('/signup', authRateLimit, async (req, res) => {
	const signUpRequest: SignUpRequest = req.body ?? {}

	const missingKeys = checkMissingKeys(signUpRequest)
	if (missingKeys.length !== 0) {
		return res.status(400).json(missingFields(missingKeys))
	}

	const nonStringKeys = checkNonStringKeys(req.body, [
		'username',
		'email',
		'password',
	])
	if (Object.keys(nonStringKeys).length !== 0) {
		return res.status(400).json(validationFailed(nonStringKeys))
	}

	const issue = validatePassword(signUpRequest.password)
	if (issue !== '') {
		return res.status(400).json(validationFailed({ password: issue }))
	}

	const hash = await bcrypt.hash(signUpRequest.password, 12)

	const user = new User({
		username: signUpRequest.username,
		email: signUpRequest.email,
		password: hash,
	})

	try {
		await user.save()
		res.status(201).json(toPublicUser(user))
	} catch (err) {
		if (
			err instanceof mongoose.mongo.MongoServerError &&
			err.code === MongoDBErrors.duplicateKey
		) {
			const field = Object.keys(err.keyPattern ?? {})[0] ?? 'username or email'
			return res.status(409).json({ error: `${field} is already taken` })
		} else if (err instanceof mongoose.Error.ValidationError) {
			return res.status(400).json(fromMongooseValidationError(err))
		}
		throw err
	}
})

userRouter.post('/login', authRateLimit, async (req, res) => {
	const loginRequest: LoginRequest = req.body ?? {}

	const nonStringKeys = checkNonStringKeys(req.body ?? {}, [
		'username',
		'email',
		'password',
	])
	if (Object.keys(nonStringKeys).length !== 0) {
		return res.status(400).json(validationFailed(nonStringKeys))
	}

	if (!loginRequest.password) {
		return res.status(400).json(missingFields(['password']))
	}

	if (!loginRequest.username && !loginRequest.email) {
		return res.status(400).json(
			validationFailed({
				username: 'username or email is required',
				email: 'username or email is required',
			}),
		)
	}

	const filter = loginRequest.username
		? { username: loginRequest.username.trim() }
		: { email: loginRequest.email?.trim().toLowerCase() }
	const userDoc = await User.findOne(filter)

	const authSuccess =
		userDoc !== null &&
		(await bcrypt.compare(loginRequest.password, userDoc.password))
	if (!authSuccess) {
		return res.status(401).json({ error: 'Invalid username/email or password' })
	}

	const token = await signToken(String(userDoc._id), userDoc.username)
	res.status(200).json({
		message: 'Login successful',
		token,
		user: toPublicUser(userDoc),
	})
})

export default userRouter
