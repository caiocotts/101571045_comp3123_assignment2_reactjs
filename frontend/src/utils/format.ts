import type { Employee } from '../api/employees.ts'

const dateFormat = new Intl.DateTimeFormat('en-CA', {
	dateStyle: 'medium',
	timeZone: 'UTC',
})

const salaryFormat = new Intl.NumberFormat('en-CA', {
	style: 'currency',
	currency: 'CAD',
	maximumFractionDigits: 0,
})

export const formatDate = (iso: string) => dateFormat.format(new Date(iso))

export const formatSalary = (salary: number) => salaryFormat.format(salary)

export const fullName = (e: Pick<Employee, 'firstName' | 'lastName'>) =>
	`${e.firstName} ${e.lastName}`

export const initials = (e: Pick<Employee, 'firstName' | 'lastName'>) =>
	`${e.firstName[0] ?? ''}${e.lastName[0] ?? ''}`.toUpperCase()

export const toDateInput = (iso: string) => iso.slice(0, 10)
