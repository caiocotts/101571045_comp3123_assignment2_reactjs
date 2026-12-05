import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useNavigate } from 'react-router-dom'
import { createEmployee } from '../api/employees.ts'
import EmployeeForm from '../components/EmployeeForm.tsx'
import { useNotify } from '../context/NotificationContext.tsx'
import { fullName } from '../utils/format.ts'
import { BackToList } from './EmployeeDetailsPage.tsx'

export default function AddEmployeePage() {
	const navigate = useNavigate()
	const notify = useNotify()

	return (
		<Stack spacing={2}>
			<BackToList />
			<div>
				<Typography variant="h4" component="h1">
					Add employee
				</Typography>
				<Typography color="text.secondary">
					All fields except the picture are required.
				</Typography>
			</div>
			<EmployeeForm
				submitLabel="Add employee"
				onCancel={() => navigate('/employees')}
				onSubmit={async (values, picture) => {
					const employee = await createEmployee(values, picture)
					notify(`${fullName(employee)} was added`)
					navigate(`/employees/${employee._id}`, { replace: true })
				}}
			/>
		</Stack>
	)
}
