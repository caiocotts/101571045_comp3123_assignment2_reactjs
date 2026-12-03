import type { SignupRequest } from '../api/auth.ts'
import type { EmployeeFields } from '../api/employees.ts'
import type { FieldErrors } from '../api/errors.ts'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME = /^[a-zA-Z0-9_.-]+$/

export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_PICTURE_BYTES = 2 * 1024 * 1024

const required = (value: string, label: string) =>
	value.trim() === '' ? `${label} is required` : ''

const maxLength = (value: string, label: string, max: number) =>
	value.trim().length > max ? `${label} must be at most ${max} characters` : ''

const email = (value: string) =>
	required(value, 'Email') ||
	(EMAIL.test(value.trim()) ? '' : 'Enter a valid email address')

const compact = (errors: FieldErrors) =>
	Object.fromEntries(Object.entries(errors).filter(([, v]) => v !== ''))

export const passwordProblem = (password: string) => {
	if (password.length < 8) return 'Password must be at least 8 characters'
	if (new TextEncoder().encode(password).length > 72)
		return 'Password must not be longer than 72 bytes'
	return ''
}

export const validateLogin = (identifier: string, password: string) =>
	compact({
		identifier: required(identifier, 'Username or email'),
		password: required(password, 'Password'),
	})

export const validateSignup = (
	values: SignupRequest & { confirmPassword: string },
) =>
	compact({
		username:
			required(values.username, 'Username') ||
			(values.username.trim().length < 3
				? 'Username must be at least 3 characters'
				: '') ||
			maxLength(values.username, 'Username', 30) ||
			(USERNAME.test(values.username.trim())
				? ''
				: 'Use only letters, numbers, ".", "_" and "-"'),
		email: email(values.email),
		password: passwordProblem(values.password),
		confirmPassword:
			values.confirmPassword === values.password
				? ''
				: 'Passwords do not match',
	})

export const validateEmployee = (values: EmployeeFields) => {
	const salary = Number(values.salary)
	return compact({
		firstName:
			required(values.firstName, 'First name') ||
			maxLength(values.firstName, 'First name', 50),
		lastName:
			required(values.lastName, 'Last name') ||
			maxLength(values.lastName, 'Last name', 50),
		email: email(values.email) || maxLength(values.email, 'Email', 254),
		position:
			required(values.position, 'Position') ||
			maxLength(values.position, 'Position', 100),
		department:
			required(values.department, 'Department') ||
			maxLength(values.department, 'Department', 100),
		salary:
			required(values.salary, 'Salary') ||
			(Number.isFinite(salary) ? '' : 'Salary must be a number') ||
			(salary < 0 ? 'Salary must not be negative' : ''),
		dateOfJoining:
			required(values.dateOfJoining, 'Date of joining') ||
			(Number.isNaN(Date.parse(values.dateOfJoining))
				? 'Enter a valid date'
				: ''),
	})
}

export const pictureProblem = (file: File) => {
	if (!PICTURE_TYPES.includes(file.type)) {
		return 'Choose a JPEG, PNG or WebP image'
	}
	if (file.size > MAX_PICTURE_BYTES) {
		return 'The picture must be 2 MB or smaller'
	}
	return ''
}
