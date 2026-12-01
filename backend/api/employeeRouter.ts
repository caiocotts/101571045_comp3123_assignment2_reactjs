import express from 'express'
import mongoose from 'mongoose'
import { Employee } from '../model'
import { fromMongooseValidationError, missingFields } from './validation'

type CreateEmployeeRequest = {
	firstName: string
	lastName: string
	email: string
	position: string
	salary: number
	dateOfJoining: string
	department: string
}

const employeeRouter = express.Router()

const employeeKeys: (keyof CreateEmployeeRequest)[] = [
	'firstName',
	'lastName',
	'email',
	'position',
	'salary',
	'dateOfJoining',
	'department',
]

const checkMissingKeys = (e: CreateEmployeeRequest): string[] =>
	employeeKeys.filter((key) => e[key] === undefined)

employeeRouter.get('/employees', async (_, res) =>
	res.status(200).json(await Employee.find()),
)

employeeRouter.post('/employees', async (req, res) => {
	const createRequest: CreateEmployeeRequest = req.body ?? {}

	const missingKeys = checkMissingKeys(createRequest)
	if (missingKeys.length !== 0) {
		return res.status(400).json(missingFields(missingKeys))
	}

	const employee = new Employee({
		firstName: createRequest.firstName,
		lastName: createRequest.lastName,
		email: createRequest.email,
		position: createRequest.position,
		salary: createRequest.salary,
		dateOfJoining: createRequest.dateOfJoining,
		department: createRequest.department,
	})

	try {
		await employee.save()
		res.status(201).json(employee)
	} catch (err) {
		if (err instanceof mongoose.Error.ValidationError) {
			return res.status(400).json(fromMongooseValidationError(err))
		}
		throw err
	}
})

employeeRouter.get('/employees/:id', async (req, res) => {
	const { id } = req.params

	if (!mongoose.isValidObjectId(id)) {
		return res.status(400).json({ error: 'Invalid employee ID' })
	}

	const employee = await Employee.findById(id)
	if (employee === null) {
		return res.status(404).json({ error: 'Employee not found' })
	}

	res.status(200).json(employee)
})

employeeRouter.put('/employees/:id', async (req, res) => {
	const { id } = req.params
	const updateRequest: Partial<CreateEmployeeRequest> = req.body ?? {}

	if (!mongoose.isValidObjectId(id)) {
		return res.status(400).json({ error: 'Invalid employee ID' })
	}

	const keysToUpdate = employeeKeys.filter(
		(key) => updateRequest[key] !== undefined,
	)
	if (keysToUpdate.length === 0) {
		return res.status(400).json({
			error: `Request must include at least one of the following keys: ${employeeKeys}`,
		})
	}

	const employee = await Employee.findById(id)
	if (employee === null) {
		return res.status(404).json({ error: 'Employee not found' })
	}

	for (const key of keysToUpdate) {
		employee.set(key, updateRequest[key])
	}

	try {
		await employee.save()
		res.status(200).json(employee)
	} catch (err) {
		if (err instanceof mongoose.Error.ValidationError) {
			return res.status(400).json(fromMongooseValidationError(err))
		}
		throw err
	}
})

employeeRouter.delete('/employees', async (req, res) => {
	const { eid } = req.query

	if (typeof eid !== 'string' || !mongoose.isValidObjectId(eid)) {
		return res.status(400).json({ error: 'Invalid employee ID' })
	}

	const employee = await Employee.findByIdAndDelete(eid)
	if (employee === null) {
		return res.status(404).json({ error: 'Employee not found' })
	}

	res.sendStatus(204)
})

export default employeeRouter
