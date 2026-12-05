import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useNavigate, useParams } from 'react-router-dom'
import { updateEmployee } from '../api/employees.ts'
import EmployeeForm from '../components/EmployeeForm.tsx'
import { ErrorView, LoadingView } from '../components/StatusViews.tsx'
import { useNotify } from '../context/NotificationContext.tsx'
import { useEmployee } from '../hooks/useEmployee.ts'
import { fullName, toDateInput } from '../utils/format.ts'
import { BackToList, EmployeeNotFound } from './EmployeeDetailsPage.tsx'

export default function EditEmployeePage() {
	const { id = '' } = useParams()
	const { state, retry } = useEmployee(id)
	const navigate = useNavigate()
	const notify = useNotify()

	if (state.status === 'loading')
		return <LoadingView label="Loading employee…" />
	if (state.status === 'error') {
		return state.notFound ? (
			<EmployeeNotFound />
		) : (
			<ErrorView message={state.message} onRetry={retry} />
		)
	}

	const { employee } = state
	return (
		<Stack spacing={2}>
			<BackToList />
			<div>
				<Typography variant="h4" component="h1">
					Edit {fullName(employee)}
				</Typography>
				<Typography color="text.secondary">
					Update the details below and save your changes.
				</Typography>
			</div>
			<EmployeeForm
				initialValues={{
					firstName: employee.firstName,
					lastName: employee.lastName,
					email: employee.email,
					position: employee.position,
					department: employee.department,
					salary: String(employee.salary),
					dateOfJoining: toDateInput(employee.dateOfJoining),
				}}
				initialPicture={employee.profilePicture}
				submitLabel="Save changes"
				onCancel={() => navigate(`/employees/${employee._id}`)}
				onSubmit={async (values, picture) => {
					const updated = await updateEmployee(employee._id, values, picture)
					notify(`${fullName(updated)} was updated`)
					navigate(`/employees/${updated._id}`, { replace: true })
				}}
			/>
		</Stack>
	)
}
