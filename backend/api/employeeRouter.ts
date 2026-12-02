import express, { type Request, type Response } from 'express'
import mongoose from 'mongoose'
import { currentUserId } from '../middleware/auth.ts'
import pictureUpload from '../middleware/upload.ts'
import { Employee } from '../model/index.ts'
import { pictureUrl, removePicture } from '../services/pictures.ts'
import {
	type FieldErrors,
	fromMongooseValidationError,
	missingFields,
	validationFailed,
} from './validation.ts'

type EmployeeFields = {
	firstName: string
	lastName: string
	email: string
	position: string
	salary: number | string
	dateOfJoining: string
	department: string
}

type EmployeeDocument = InstanceType<typeof Employee>

const employeeRouter = express.Router()

const employeeKeys: (keyof EmployeeFields)[] = [
	'firstName',
	'lastName',
	'email',
	'position',
	'salary',
	'dateOfJoining',
	'department',
]

const searchKeys = ['department', 'position'] as const
const MAX_SEARCH_LENGTH = 100
const listOrder = { lastName: 1, firstName: 1 } as const

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const isTrue = (value: unknown) => value === true || value === 'true'

const uploadedPicture = (req: Request) =>
	req.file ? pictureUrl(req.file.filename) : undefined

const findOwned = (res: Response, id: unknown) =>
	typeof id === 'string' && mongoose.isValidObjectId(id)
		? Employee.findOne({ _id: id, owner: currentUserId(res) })
		: null

const invalidId = (res: Response) =>
	res.status(400).json({ error: 'Invalid employee ID' })

const notFound = (res: Response) =>
	res.status(404).json({ error: 'Employee not found' })

const trySave = async (
	req: Request,
	res: Response,
	employee: EmployeeDocument,
) => {
	try {
		await employee.save()
		return true
	} catch (err) {
		await removePicture(uploadedPicture(req))
		if (err instanceof mongoose.Error.ValidationError) {
			res.status(400).json(fromMongooseValidationError(err))
			return false
		}
		throw err
	}
}

employeeRouter.get('/employees', async (_req, res) => {
	res
		.status(200)
		.json(await Employee.find({ owner: currentUserId(res) }).sort(listOrder))
})

employeeRouter.get('/employees/search', async (req, res) => {
	const filter: Record<string, unknown> = { owner: currentUserId(res) }
	const errors: FieldErrors = {}

	for (const key of searchKeys) {
		const value = req.query[key]
		if (value === undefined) {
			continue
		}
		if (typeof value !== 'string') {
			errors[key] = `${key} must be a single value`
			continue
		}
		const term = value.trim()
		if (term.length > MAX_SEARCH_LENGTH) {
			errors[key] = `${key} must be at most ${MAX_SEARCH_LENGTH} characters`
		} else if (term !== '') {
			filter[key] = { $regex: escapeRegex(term), $options: 'i' }
		}
	}

	if (Object.keys(errors).length !== 0) {
		return res.status(400).json(validationFailed(errors))
	}
	if (!searchKeys.some((key) => key in filter)) {
		const message = 'Provide a department and/or position to search for'
		return res
			.status(400)
			.json(validationFailed({ department: message, position: message }))
	}

	res.status(200).json(await Employee.find(filter).sort(listOrder))
})

employeeRouter.get('/employees/:id', async (req, res) => {
	const { id } = req.params
	if (!mongoose.isValidObjectId(id)) {
		return invalidId(res)
	}

	const employee = await findOwned(res, id)
	if (employee === null) {
		return notFound(res)
	}

	res.status(200).json(employee)
})

employeeRouter.post('/employees', pictureUpload, async (req, res) => {
	const body: Partial<EmployeeFields> = req.body ?? {}

	const missingKeys = employeeKeys.filter((key) => body[key] === undefined)
	if (missingKeys.length !== 0) {
		await removePicture(uploadedPicture(req))
		return res.status(400).json(missingFields(missingKeys))
	}

	const employee = new Employee({
		owner: currentUserId(res),
		firstName: body.firstName,
		lastName: body.lastName,
		email: body.email,
		position: body.position,
		salary: body.salary,
		dateOfJoining: body.dateOfJoining,
		department: body.department,
		profilePicture: uploadedPicture(req) ?? null,
	})

	if (await trySave(req, res, employee)) {
		res.status(201).json(employee)
	}
})

employeeRouter.put('/employees/:id', pictureUpload, async (req, res) => {
	const { id } = req.params
	const body: Partial<EmployeeFields> & { removePicture?: unknown } =
		req.body ?? {}
	const newPicture = uploadedPicture(req)
	const clearPicture = isTrue(body.removePicture)

	if (!mongoose.isValidObjectId(id)) {
		await removePicture(newPicture)
		return invalidId(res)
	}

	const keysToUpdate = employeeKeys.filter((key) => body[key] !== undefined)
	if (keysToUpdate.length === 0 && !newPicture && !clearPicture) {
		return res.status(400).json({
			error: `Request must include at least one of: ${employeeKeys.join(', ')}, profilePicture, removePicture`,
		})
	}

	const employee = await findOwned(res, id)
	if (employee === null) {
		await removePicture(newPicture)
		return notFound(res)
	}

	for (const key of keysToUpdate) {
		employee.set(key, body[key])
	}
	const oldPicture = employee.profilePicture
	if (newPicture || clearPicture) {
		employee.profilePicture = newPicture ?? null
	}

	if (!(await trySave(req, res, employee))) {
		return
	}
	if (oldPicture !== employee.profilePicture) {
		await removePicture(oldPicture)
	}
	res.status(200).json(employee)
})

employeeRouter.delete('/employees', async (req, res) => {
	const { eid } = req.query
	if (typeof eid !== 'string' || !mongoose.isValidObjectId(eid)) {
		return invalidId(res)
	}

	const employee = await Employee.findOneAndDelete({
		_id: eid,
		owner: currentUserId(res),
	})
	if (employee === null) {
		return notFound(res)
	}

	await removePicture(employee.profilePicture)
	res.sendStatus(204)
})

export default employeeRouter
