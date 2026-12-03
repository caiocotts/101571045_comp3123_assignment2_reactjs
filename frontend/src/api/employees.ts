import api from './client.ts'

export type Employee = {
	_id: string
	firstName: string
	lastName: string
	email: string
	position: string
	salary: number
	dateOfJoining: string
	department: string
	profilePicture: string | null
	createdAt: string
	updatedAt: string
}

export type EmployeeFields = Pick<
	Employee,
	'firstName' | 'lastName' | 'email' | 'position' | 'department'
> & { salary: string; dateOfJoining: string }

export type EmployeeSearch = { department: string; position: string }

export type PictureChange =
	| { kind: 'keep' }
	| { kind: 'replace'; file: File }
	| { kind: 'remove' }

const toFormData = (fields: EmployeeFields, picture: PictureChange) => {
	const form = new FormData()
	for (const [key, value] of Object.entries(fields)) {
		form.append(key, value.trim())
	}
	if (picture.kind === 'replace') {
		form.append('profilePicture', picture.file)
	} else if (picture.kind === 'remove') {
		form.append('removePicture', 'true')
	}
	return form
}

export const listEmployees = async (signal?: AbortSignal) =>
	(await api.get<Employee[]>('/emp/employees', { signal })).data

export const searchEmployees = async (
	{ department, position }: EmployeeSearch,
	signal?: AbortSignal,
) => {
	const params: Partial<EmployeeSearch> = {}
	if (department.trim()) params.department = department.trim()
	if (position.trim()) params.position = position.trim()
	return (
		await api.get<Employee[]>('/emp/employees/search', { params, signal })
	).data
}

export const getEmployee = async (id: string, signal?: AbortSignal) =>
	(
		await api.get<Employee>(`/emp/employees/${encodeURIComponent(id)}`, {
			signal,
		})
	).data

export const createEmployee = async (
	fields: EmployeeFields,
	picture: PictureChange,
) =>
	(await api.post<Employee>('/emp/employees', toFormData(fields, picture))).data

export const updateEmployee = async (
	id: string,
	fields: EmployeeFields,
	picture: PictureChange,
) =>
	(
		await api.put<Employee>(
			`/emp/employees/${encodeURIComponent(id)}`,
			toFormData(fields, picture),
		)
	).data

export const deleteEmployee = async (id: string) => {
	await api.delete('/emp/employees', { params: { eid: id } })
}
