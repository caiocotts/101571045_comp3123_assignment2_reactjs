import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import app from '../app.ts'

const SIGNUP = '/api/v1/user/signup'
const LOGIN = '/api/v1/user/login'

const validUser = {
	username: 'jane_doe',
	email: 'jane@example.com',
	password: 'supersecret',
}

describe('POST /api/v1/user/signup', () => {
	describe('given a valid username, email and password', () => {
		it('should create the user and respond with 201', async () => {
			const res = await request(app).post(SIGNUP).send(validUser)

			expect(res.status).toBe(201)
			expect(res.body).toMatchObject({
				username: validUser.username,
				email: validUser.email,
			})
			expect(res.body.id).toBeDefined()
		})

		it('should never expose the password', async () => {
			const res = await request(app).post(SIGNUP).send(validUser)

			expect(res.body).not.toHaveProperty('password')
		})
	})

	describe('given a request with missing fields', () => {
		it('should respond with 400 and list every missing field', async () => {
			const res = await request(app).post(SIGNUP).send({})

			expect(res.status).toBe(400)
			expect(res.body.fields).toEqual({
				username: 'username is required',
				email: 'email is required',
				password: 'password is required',
			})
		})
	})

	describe('given a password shorter than 8 characters', () => {
		it('should respond with 400', async () => {
			const res = await request(app)
				.post(SIGNUP)
				.send({ ...validUser, password: 'short' })

			expect(res.status).toBe(400)
			expect(res.body.fields.password).toMatch(/at least 8 characters/)
		})
	})

	describe('given an invalid email address', () => {
		it('should respond with 400', async () => {
			const res = await request(app)
				.post(SIGNUP)
				.send({ ...validUser, email: 'not-an-email' })

			expect(res.status).toBe(400)
			expect(res.body.fields).toHaveProperty('email')
		})
	})

	describe('given a username that is already taken', () => {
		beforeEach(async () => {
			await request(app).post(SIGNUP).send(validUser)
		})

		it('should respond with 409', async () => {
			const res = await request(app)
				.post(SIGNUP)
				.send({ ...validUser, email: 'other@example.com' })

			expect(res.status).toBe(409)
			expect(res.body.error).toMatch(/username is already taken/)
		})
	})
})

describe('POST /api/v1/user/login', () => {
	beforeEach(async () => {
		await request(app).post(SIGNUP).send(validUser)
	})

	describe('given correct credentials using the username', () => {
		it('should respond with 200, the user and a token', async () => {
			const res = await request(app).post(LOGIN).send({
				username: validUser.username,
				password: validUser.password,
			})

			expect(res.status).toBe(200)
			expect(res.body.message).toBe('Login successful')
			expect(res.body.user.username).toBe(validUser.username)
			expect(res.body.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/)
		})
	})

	describe('given correct credentials using the email', () => {
		it('should respond with 200', async () => {
			const res = await request(app).post(LOGIN).send({
				email: validUser.email,
				password: validUser.password,
			})

			expect(res.status).toBe(200)
		})
	})

	describe('given a wrong password', () => {
		it('should respond with 401', async () => {
			const res = await request(app).post(LOGIN).send({
				username: validUser.username,
				password: 'wrongpassword',
			})

			expect(res.status).toBe(401)
		})
	})

	describe('given a user that does not exist', () => {
		it('should respond with 401', async () => {
			const res = await request(app).post(LOGIN).send({
				username: 'nobody',
				password: validUser.password,
			})

			expect(res.status).toBe(401)
		})
	})

	describe('given no username or email', () => {
		it('should respond with 400', async () => {
			const res = await request(app)
				.post(LOGIN)
				.send({ password: validUser.password })

			expect(res.status).toBe(400)
		})
	})

	describe('given no password', () => {
		it('should respond with 400', async () => {
			const res = await request(app)
				.post(LOGIN)
				.send({ username: validUser.username })

			expect(res.status).toBe(400)
			expect(res.body.fields).toHaveProperty('password')
		})
	})
})

describe('GET /health', () => {
	it('should report the database as connected', async () => {
		const res = await request(app).get('/health')

		expect(res.status).toBe(200)
		expect(res.body).toMatchObject({ status: 'ok', database: 'connected' })
	})
})
