import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import app from '../app'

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

const createEmployee = async (overrides = {}) => {
	const res = await request(app)
		.post(EMPLOYEES)
		.send({ ...validEmployee, ...overrides })
	return res.body
}

describe('GET /api/v1/emp/employees', () => {
	describe('given there are no employees', () => {
		it('should respond with 200 and an empty list', async () => {
			const res = await request(app).get(EMPLOYEES)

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
			const res = await request(app).get(EMPLOYEES)

			expect(res.status).toBe(200)
			expect(res.body).toHaveLength(2)
		})
	})
})

describe('POST /api/v1/emp/employees', () => {
	describe('given a valid employee', () => {
		it('should create the employee and respond with 201', async () => {
			const res = await request(app).post(EMPLOYEES).send(validEmployee)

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
			const res = await request(app).post(EMPLOYEES).send({ firstName: 'Ada' })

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
			const res = await request(app)
				.post(EMPLOYEES)
				.send({ ...validEmployee, salary: -1 })

			expect(res.status).toBe(400)
			expect(res.body.fields.salary).toMatch(/must not be negative/)
		})
	})

	describe('given an invalid email address', () => {
		it('should respond with 400', async () => {
			const res = await request(app)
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

			const res = await request(app).get(`${EMPLOYEES}/${created._id}`)

			expect(res.status).toBe(200)
			expect(res.body._id).toBe(created._id)
		})
	})

	describe('given an id that does not exist', () => {
		it('should respond with 404', async () => {
			const res = await request(app).get(`${EMPLOYEES}/${UNKNOWN_ID}`)

			expect(res.status).toBe(404)
		})
	})

	describe('given a malformed id', () => {
		it('should respond with 400', async () => {
			const res = await request(app).get(`${EMPLOYEES}/not-an-id`)

			expect(res.status).toBe(400)
		})
	})
})

describe('PUT /api/v1/emp/employees/:id', () => {
	describe('given an existing employee and a valid update', () => {
		it('should update only the given fields and respond with 200', async () => {
			const created = await createEmployee()

			const res = await request(app)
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

			const res = await request(app)
				.put(`${EMPLOYEES}/${created._id}`)
				.send({ favouriteColour: 'blue' })

			expect(res.status).toBe(400)
		})
	})

	describe('given an update that fails validation', () => {
		it('should respond with 400', async () => {
			const created = await createEmployee()

			const res = await request(app)
				.put(`${EMPLOYEES}/${created._id}`)
				.send({ salary: -500 })

			expect(res.status).toBe(400)
			expect(res.body.fields).toHaveProperty('salary')
		})
	})

	describe('given an id that does not exist', () => {
		it('should respond with 404', async () => {
			const res = await request(app)
				.put(`${EMPLOYEES}/${UNKNOWN_ID}`)
				.send({ position: 'Manager' })

			expect(res.status).toBe(404)
		})
	})

	describe('given a malformed id', () => {
		it('should respond with 400', async () => {
			const res = await request(app)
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

			const res = await request(app)
				.delete(EMPLOYEES)
				.query({ eid: created._id })

			expect(res.status).toBe(204)
			const lookup = await request(app).get(`${EMPLOYEES}/${created._id}`)
			expect(lookup.status).toBe(404)
		})
	})

	describe('given an id that does not exist', () => {
		it('should respond with 404', async () => {
			const res = await request(app)
				.delete(EMPLOYEES)
				.query({ eid: UNKNOWN_ID })

			expect(res.status).toBe(404)
		})
	})

	describe('given no eid query parameter', () => {
		it('should respond with 400', async () => {
			const res = await request(app).delete(EMPLOYEES)

			expect(res.status).toBe(400)
		})
	})
})
