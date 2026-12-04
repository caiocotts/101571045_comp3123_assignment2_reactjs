import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import PersonOffIcon from '@mui/icons-material/PersonOff'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { deleteEmployee } from '../api/employees.ts'
import { messageOf } from '../api/errors.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import EmployeeAvatar from '../components/EmployeeAvatar.tsx'
import {
	ErrorView,
	LoadingView,
	MessageView,
} from '../components/StatusViews.tsx'
import { useNotify } from '../context/NotificationContext.tsx'
import { useEmployee } from '../hooks/useEmployee.ts'
import { formatDate, formatSalary, fullName } from '../utils/format.ts'

function Detail({ label, value }: { label: string; value: string }) {
	return (
		<Box>
			<Typography variant="overline" color="text.secondary">
				{label}
			</Typography>
			<Typography sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
				{value}
			</Typography>
		</Box>
	)
}

export function BackToList() {
	return (
		<Button
			component={RouterLink}
			to="/employees"
			startIcon={<ArrowBackIcon />}
			sx={{ alignSelf: 'flex-start' }}
		>
			All employees
		</Button>
	)
}

export function EmployeeNotFound() {
	return (
		<MessageView
			icon={<PersonOffIcon />}
			title="Employee not found"
			message="This employee does not exist, or you do not have access to it."
			action={
				<Button component={RouterLink} to="/employees" variant="contained">
					Back to employees
				</Button>
			}
		/>
	)
}

export default function EmployeeDetailsPage() {
	const { id = '' } = useParams()
	const { state, retry } = useEmployee(id)
	const navigate = useNavigate()
	const notify = useNotify()
	const [confirming, setConfirming] = useState(false)
	const [deleting, setDeleting] = useState(false)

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
	const handleDelete = async () => {
		setDeleting(true)
		try {
			await deleteEmployee(employee._id)
			notify(`${fullName(employee)} was deleted`)
			navigate('/employees', { replace: true })
		} catch (err) {
			notify(messageOf(err), 'error')
			setDeleting(false)
			setConfirming(false)
		}
	}

	return (
		<Stack spacing={2}>
			<BackToList />
			<Card>
				<CardContent sx={{ p: { xs: 3, sm: 4 } }}>
					<Stack
						direction={{ xs: 'column', sm: 'row' }}
						spacing={3}
						sx={{ alignItems: { sm: 'center' } }}
					>
						<EmployeeAvatar employee={employee} size={112} />
						<Box sx={{ flexGrow: 1 }}>
							<Typography variant="h4" component="h1">
								{fullName(employee)}
							</Typography>
							<Typography color="text.secondary" sx={{ mb: 1 }}>
								{employee.position}
							</Typography>
							<Chip
								label={employee.department}
								color="primary"
								variant="outlined"
								size="small"
							/>
						</Box>
						<Stack direction="row" spacing={1}>
							<Button
								component={RouterLink}
								to={`/employees/${employee._id}/edit`}
								variant="contained"
								startIcon={<EditIcon />}
							>
								Edit
							</Button>
							<Button
								color="error"
								variant="outlined"
								startIcon={<DeleteIcon />}
								onClick={() => setConfirming(true)}
							>
								Delete
							</Button>
						</Stack>
					</Stack>

					<Divider sx={{ my: 3 }} />

					<Grid container spacing={3}>
						<Grid size={{ xs: 12, sm: 6 }}>
							<Detail label="Email" value={employee.email} />
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<Detail label="Department" value={employee.department} />
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<Detail label="Position" value={employee.position} />
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<Detail
								label="Salary"
								value={`${formatSalary(employee.salary)} / year`}
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<Detail
								label="Date of joining"
								value={formatDate(employee.dateOfJoining)}
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<Detail
								label="Last updated"
								value={formatDate(employee.updatedAt)}
							/>
						</Grid>
					</Grid>
				</CardContent>
			</Card>

			<ConfirmDialog
				open={confirming}
				title="Delete employee?"
				message={`${fullName(employee)} will be removed permanently. This cannot be undone.`}
				confirmLabel="Delete"
				busy={deleting}
				onConfirm={handleDelete}
				onClose={() => setConfirming(false)}
			/>
		</Stack>
	)
}
