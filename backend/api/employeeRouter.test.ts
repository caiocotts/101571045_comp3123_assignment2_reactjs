import fs from 'node:fs/promises'
import path from 'node:path'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import app from '../app.ts'
import config from '../config.ts'

const EMPLOYEES = '/api/v1/emp/employees'
const UNKNOWN_ID = '507f1f77bcf86cd799439011'

const validEmployee = {
	firstName: 'Ada',
	lastName: 'Lovelace',
	email: 'ada@example.com',
	position: 'Engineer',
	salary: 90000,
	dateOfJoining: '2024-01-15',
	department: 'R&D',
}

const signUpAndLogin = async (username: string) => {
	const password = 'supersecret'
	await request(app)
		.post('/api/v1/user/signup')
		.send({ username, email: `${username}@example.com`, password })
	const res = await request(app)
		.post('/api/v1/user/login')
		.send({ username, password })
	return res.body.token as string
}

const as = (token: string) => {
	const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`)
	return {
		get: (url: string): request.Test => auth(request(app).get(url)),
		post: (url: string): request.Test => auth(request(app).post(url)),
		put: (url: string): request.Test => auth(request(app).put(url)),
		delete: (url: string): request.Test => auth(request(app).delete(url)),
	}
}

let userA: string
let userB: string

beforeEach(async () => {
	userA = await signUpAndLogin('alice')
	userB = await signUpAndLogin('bob')
})

const createEmployee = async (overrides = {}, token = userA) => {
	const res = await as(token)
		.post(EMPLOYEES)
		.send({ ...validEmployee, ...overrides })
	return res.body
}

describe('GET /api/v1/emp/employees', () => {
	describe('given there are no employees', () => {
		it('should respond with 200 and an empty list', async () => {
			const res = await as(userA).get(EMPLOYEES)

			expect(res.status).toBe(200)
			expect(res.body).toEqual([])
		})
	})

	describe('given some employees exist', () => {
		beforeEach(async () => {
			await createEmployee()
			await createEmployee({ email: 'grace@example.com', firstName: 'Grace' })
		})

		it('should respond with 200 and every employee', async () => {
			const res = await as(userA).get(EMPLOYEES)

			expect(res.status).toBe(200)
			expect(res.body).toHaveLength(2)
		})
	})
})

describe('POST /api/v1/emp/employees', () => {
	describe('given a valid employee', () => {
		it('should create the employee and respond with 201', async () => {
			const res = await as(userA).post(EMPLOYEES).send(validEmployee)

			expect(res.status).toBe(201)
			expect(res.body).toMatchObject({
				firstName: validEmployee.firstName,
				email: validEmployee.email,
				salary: validEmployee.salary,
			})
			expect(res.body._id).toBeDefined()
		})
	})

	describe('given a request with missing fields', () => {
		it('should respond with 400 and list every missing field', async () => {
			const res = await as(userA).post(EMPLOYEES).send({ firstName: 'Ada' })

			expect(res.status).toBe(400)
			expect(Object.keys(res.body.fields)).toEqual([
				'lastName',
				'email',
				'position',
				'salary',
				'dateOfJoining',
				'department',
			])
		})
	})

	describe('given a negative salary', () => {
		it('should respond with 400', async () => {
			const res = await as(userA)
				.post(EMPLOYEES)
				.send({ ...validEmployee, salary: -1 })

			expect(res.status).toBe(400)
			expect(res.body.fields.salary).toMatch(/must not be negative/)
		})
	})

	describe('given an invalid email address', () => {
		it('should respond with 400', async () => {
			const res = await as(userA)
				.post(EMPLOYEES)
				.send({ ...validEmployee, email: 'not-an-email' })

			expect(res.status).toBe(400)
			expect(res.body.fields).toHaveProperty('email')
		})
	})
})

describe('GET /api/v1/emp/employees/:id', () => {
	describe('given an existing employee id', () => {
		it('should respond with 200 and the employee', async () => {
			const created = await createEmployee()

			const res = await as(userA).get(`${EMPLOYEES}/${created._id}`)

			expect(res.status).toBe(200)
			expect(res.body._id).toBe(created._id)
		})
	})

	describe('given an id that does not exist', () => {
		it('should respond with 404', async () => {
			const res = await as(userA).get(`${EMPLOYEES}/${UNKNOWN_ID}`)

			expect(res.status).toBe(404)
		})
	})

	describe('given a malformed id', () => {
		it('should respond with 400', async () => {
			const res = await as(userA).get(`${EMPLOYEES}/not-an-id`)

			expect(res.status).toBe(400)
		})
	})
})

describe('PUT /api/v1/emp/employees/:id', () => {
	describe('given an existing employee and a valid update', () => {
		it('should update only the given fields and respond with 200', async () => {
			const created = await createEmployee()

			const res = await as(userA)
				.put(`${EMPLOYEES}/${created._id}`)
				.send({ position: 'Lead Engineer', salary: 120000 })

			expect(res.status).toBe(200)
			expect(res.body).toMatchObject({
				position: 'Lead Engineer',
				salary: 120000,
				firstName: validEmployee.firstName,
			})
		})
	})

	describe('given an update with no known fields', () => {
		it('should respond with 400', async () => {
			const created = await createEmployee()

			const res = await as(userA)
				.put(`${EMPLOYEES}/${created._id}`)
				.send({ favouriteColour: 'blue' })

			expect(res.status).toBe(400)
		})
	})

	describe('given an update that fails validation', () => {
		it('should respond with 400', async () => {
			const created = await createEmployee()

			const res = await as(userA)
				.put(`${EMPLOYEES}/${created._id}`)
				.send({ salary: -500 })

			expect(res.status).toBe(400)
			expect(res.body.fields).toHaveProperty('salary')
		})
	})

	describe('given an id that does not exist', () => {
		it('should respond with 404', async () => {
			const res = await as(userA)
				.put(`${EMPLOYEES}/${UNKNOWN_ID}`)
				.send({ position: 'Manager' })

			expect(res.status).toBe(404)
		})
	})

	describe('given a malformed id', () => {
		it('should respond with 400', async () => {
			const res = await as(userA)
				.put(`${EMPLOYEES}/not-an-id`)
				.send({ position: 'Manager' })

			expect(res.status).toBe(400)
		})
	})
})

describe('DELETE /api/v1/emp/employees?eid=', () => {
	describe('given an existing employee id', () => {
		it('should delete the employee and respond with 204', async () => {
			const created = await createEmployee()

			const res = await as(userA).delete(EMPLOYEES).query({ eid: created._id })

			expect(res.status).toBe(204)
			const lookup = await as(userA).get(`${EMPLOYEES}/${created._id}`)
			expect(lookup.status).toBe(404)
		})
	})

	describe('given an id that does not exist', () => {
		it('should respond with 404', async () => {
			const res = await as(userA).delete(EMPLOYEES).query({ eid: UNKNOWN_ID })

			expect(res.status).toBe(404)
		})
	})

	describe('given no eid query parameter', () => {
		it('should respond with 400', async () => {
			const res = await as(userA).delete(EMPLOYEES)

			expect(res.status).toBe(400)
		})
	})
})

describe('authentication', () => {
	it('should respond with 401 when no token is sent', async () => {
		const res = await request(app).get(EMPLOYEES)

		expect(res.status).toBe(401)
	})

	it('should respond with 401 when the token is invalid', async () => {
		const res = await as('not.a.token').get(EMPLOYEES)

		expect(res.status).toBe(401)
	})
})

describe('ownership', () => {
	it("should only list the caller's employees", async () => {
		await createEmployee()
		await createEmployee({ email: 'b@example.com' }, userB)

		const res = await as(userB).get(EMPLOYEES)

		expect(res.body).toHaveLength(1)
		expect(res.body[0].email).toBe('b@example.com')
	})

	it("should not let a user read, update or delete another user's employee", async () => {
		const created = await createEmployee()
		const other = as(userB)

		expect((await other.get(`${EMPLOYEES}/${created._id}`)).status).toBe(404)
		expect(
			(await other.put(`${EMPLOYEES}/${created._id}`).send({ salary: 1 }))
				.status,
		).toBe(404)
		expect(
			(await other.delete(EMPLOYEES).query({ eid: created._id })).status,
		).toBe(404)
		expect((await as(userA).get(`${EMPLOYEES}/${created._id}`)).status).toBe(
			200,
		)
	})

	it('should ignore an owner field sent by the client', async () => {
		const created = await createEmployee({ owner: '507f1f77bcf86cd799439011' })

		expect((await as(userA).get(`${EMPLOYEES}/${created._id}`)).status).toBe(
			200,
		)
	})
})

describe('GET /api/v1/emp/employees/search', () => {
	const SEARCH = `${EMPLOYEES}/search`

	beforeEach(async () => {
		await createEmployee({ department: 'Engineering', position: 'Developer' })
		await createEmployee({
			email: 'b@example.com',
			department: 'Sales',
			position: 'Account Manager',
		})
		await createEmployee(
			{ email: 'c@example.com', department: 'Engineering' },
			userB,
		)
	})

	it('should match department case-insensitively and partially', async () => {
		const res = await as(userA).get(SEARCH).query({ department: 'engin' })

		expect(res.status).toBe(200)
		expect(res.body).toHaveLength(1)
		expect(res.body[0].department).toBe('Engineering')
	})

	it('should combine department and position', async () => {
		const res = await as(userA)
			.get(SEARCH)
			.query({ department: 'sales', position: 'developer' })

		expect(res.body).toEqual([])
	})

	it('should treat regex characters literally', async () => {
		const res = await as(userA).get(SEARCH).query({ position: '.*' })

		expect(res.status).toBe(200)
		expect(res.body).toEqual([])
	})

	it('should respond with 400 when no search terms are given', async () => {
		const res = await as(userA).get(SEARCH)

		expect(res.status).toBe(400)
	})
})

describe('profile pictures', () => {
	const png = Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		Buffer.alloc(64),
	])

	const createWithPicture = (file: Buffer, filename: string) => {
		const req = as(userA).post(EMPLOYEES)
		for (const [key, value] of Object.entries(validEmployee)) {
			req.field(key, String(value))
		}
		return req.attach('profilePicture', file, filename)
	}

	const storedFile = (url: string) =>
		path.join(config.uploadDir, path.basename(url))

	it('should store an uploaded image and return its URL', async () => {
		const res = await createWithPicture(png, 'me.png')

		expect(res.status).toBe(201)
		expect(res.body.salary).toBe(validEmployee.salary)
		expect(res.body.profilePicture).toMatch(/^\/uploads\/[\w-]+\.png$/)
		await expect(
			fs.access(storedFile(res.body.profilePicture)),
		).resolves.toBeUndefined()
	})

	it('should reject files that are not images', async () => {
		const res = await createWithPicture(Buffer.from('hello'), 'notes.txt')

		expect(res.status).toBe(400)
		expect(res.body.fields).toHaveProperty('profilePicture')
	})

	it('should reject a file whose content does not match its type', async () => {
		const res = await createWithPicture(Buffer.from('<?php ?>'), 'evil.png')

		expect(res.status).toBe(400)
	})

	it('should reject files larger than 2 MB', async () => {
		const big = Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)])
		const res = await createWithPicture(big, 'big.png')

		expect(res.status).toBe(400)
		expect(res.body.fields.profilePicture).toMatch(/2 MB/)
	})

	it('should replace and delete the old picture on update and delete', async () => {
		const created = (await createWithPicture(png, 'a.png')).body
		const first = storedFile(created.profilePicture)

		const updated = await as(userA)
			.put(`${EMPLOYEES}/${created._id}`)
			.attach('profilePicture', png, 'b.png')
		expect(updated.status).toBe(200)
		await expect(fs.access(first)).rejects.toThrow()

		await as(userA).delete(EMPLOYEES).query({ eid: created._id })
		await expect(
			fs.access(storedFile(updated.body.profilePicture)),
		).rejects.toThrow()
	})
})
