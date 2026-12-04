import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import GroupsIcon from '@mui/icons-material/Groups'
import AddIcon from '@mui/icons-material/PersonAddAlt1'
import SearchIcon from '@mui/icons-material/Search'
import SearchOffIcon from '@mui/icons-material/SearchOff'
import ViewIcon from '@mui/icons-material/VisibilityOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import type { Theme } from '@mui/material/styles'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useMemo, useState } from 'react'
import {
	Link as RouterLink,
	useNavigate,
	useSearchParams,
} from 'react-router-dom'
import {
	deleteEmployee,
	type Employee,
	listEmployees,
	searchEmployees,
} from '../api/employees.ts'
import { messageOf } from '../api/errors.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import EmployeeAvatar from '../components/EmployeeAvatar.tsx'
import {
	ErrorView,
	LoadingView,
	MessageView,
} from '../components/StatusViews.tsx'
import { useNotify } from '../context/NotificationContext.tsx'
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts'
import { formatDate, formatSalary, fullName } from '../utils/format.ts'

type State =
	| { status: 'loading'; employees?: Employee[] }
	| { status: 'error'; message: string }
	| { status: 'ready'; employees: Employee[] }

const hideOnMobile = { display: { xs: 'none', md: 'table-cell' } }
const hideOnPhone = { display: { xs: 'none', sm: 'table-cell' } }

export default function EmployeeListPage() {
	const notify = useNotify()
	const navigate = useNavigate()
	const compact = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
	const [params, setParams] = useSearchParams()
	const [department, setDepartment] = useState(params.get('department') ?? '')
	const [position, setPosition] = useState(params.get('position') ?? '')
	const search = useDebouncedValue({
		department: department.trim(),
		position: position.trim(),
	})
	const searching = Boolean(search.department || search.position)

	const [state, setState] = useState<State>({ status: 'loading' })
	const [reload, setReload] = useState(0)
	const [pendingDelete, setPendingDelete] = useState<Employee | null>(null)
	const [deleting, setDeleting] = useState(false)

	useEffect(() => {
		const next = new URLSearchParams()
		if (search.department) next.set('department', search.department)
		if (search.position) next.set('position', search.position)
		setParams(next, { replace: true })
	}, [search.department, search.position, setParams])

	const request = useMemo(
		() => ({
			department: search.department,
			position: search.position,
			reload,
		}),
		[search.department, search.position, reload],
	)

	useEffect(() => {
		const controller = new AbortController()
		setState((s) => ({
			status: 'loading',
			employees: s.status === 'ready' ? s.employees : undefined,
		}))
		const pending =
			request.department || request.position
				? searchEmployees(request, controller.signal)
				: listEmployees(controller.signal)
		pending
			.then((employees) => setState({ status: 'ready', employees }))
			.catch((err) => {
				if (!controller.signal.aborted) {
					setState({ status: 'error', message: messageOf(err) })
				}
			})
		return () => controller.abort()
	}, [request])

	const clearSearch = () => {
		setDepartment('')
		setPosition('')
	}

	const confirmDelete = async () => {
		if (!pendingDelete) return
		setDeleting(true)
		try {
			await deleteEmployee(pendingDelete._id)
			notify(`${fullName(pendingDelete)} was deleted`)
			setPendingDelete(null)
			setReload((n) => n + 1)
		} catch (err) {
			notify(messageOf(err), 'error')
		} finally {
			setDeleting(false)
		}
	}

	const employees = state.status === 'error' ? undefined : state.employees

	return (
		<Stack spacing={3}>
			<Stack
				direction={{ xs: 'column', sm: 'row' }}
				spacing={2}
				sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' } }}
			>
				<Box>
					<Typography variant="h4" component="h1">
						Employees
					</Typography>
					<Typography color="text.secondary">
						{employees
							? searching
								? `${employees.length} matching ${employees.length === 1 ? 'employee' : 'employees'}`
								: `${employees.length} ${employees.length === 1 ? 'employee' : 'employees'} in your directory`
							: 'Your employee directory'}
					</Typography>
				</Box>
				<Button
					component={RouterLink}
					to="/employees/add"
					variant="contained"
					startIcon={<AddIcon />}
				>
					Add employee
				</Button>
			</Stack>

			<Card component="section" aria-label="Search employees" sx={{ p: 2 }}>
				<Stack
					direction={{ xs: 'column', md: 'row' }}
					spacing={2}
					sx={{ alignItems: { md: 'center' } }}
				>
					<TextField
						id="search-department"
						label="Department"
						placeholder="e.g. Engineering"
						size="small"
						value={department}
						onChange={(e) => setDepartment(e.target.value)}
						slotProps={{
							input: {
								startAdornment: (
									<InputAdornment position="start">
										<SearchIcon fontSize="small" />
									</InputAdornment>
								),
							},
						}}
					/>
					<TextField
						id="search-position"
						label="Position"
						placeholder="e.g. Developer"
						size="small"
						value={position}
						onChange={(e) => setPosition(e.target.value)}
						slotProps={{
							input: {
								startAdornment: (
									<InputAdornment position="start">
										<SearchIcon fontSize="small" />
									</InputAdornment>
								),
							},
						}}
					/>
					<Button
						onClick={clearSearch}
						disabled={!department && !position}
						sx={{ flexShrink: 0 }}
					>
						Clear search
					</Button>
				</Stack>
				{searching && (
					<Stack
						direction="row"
						spacing={1}
						sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}
					>
						<Typography
							variant="body2"
							color="text.secondary"
							sx={{ alignSelf: 'center' }}
						>
							Showing results for
						</Typography>
						{search.department && (
							<Chip
								size="small"
								label={`Department: ${search.department}`}
								onDelete={() => setDepartment('')}
							/>
						)}
						{search.position && (
							<Chip
								size="small"
								label={`Position: ${search.position}`}
								onDelete={() => setPosition('')}
							/>
						)}
					</Stack>
				)}
			</Card>

			<Card sx={{ position: 'relative' }}>
				{state.status === 'loading' && employees && (
					<LinearProgress
						sx={{ position: 'absolute', top: 0, left: 0, right: 0 }}
					/>
				)}
				{state.status === 'error' ? (
					<ErrorView
						message={state.message}
						onRetry={() => setReload((n) => n + 1)}
					/>
				) : !employees ? (
					<LoadingView label="Loading employees…" />
				) : employees.length === 0 ? (
					searching ? (
						<MessageView
							icon={<SearchOffIcon />}
							title="No matching employees"
							message="No one in your directory matches that department or position."
							action={<Button onClick={clearSearch}>Clear search</Button>}
						/>
					) : (
						<MessageView
							icon={<GroupsIcon />}
							title="No employees yet"
							message="Add your first employee to start building your directory."
							action={
								<Button
									component={RouterLink}
									to="/employees/add"
									variant="contained"
									startIcon={<AddIcon />}
								>
									Add employee
								</Button>
							}
						/>
					)
				) : (
					<TableContainer>
						<Table aria-label="Employees" size={compact ? 'small' : 'medium'}>
							<TableHead>
								<TableRow>
									<TableCell>Name</TableCell>
									<TableCell sx={hideOnPhone}>Position</TableCell>
									<TableCell sx={hideOnPhone}>Department</TableCell>
									<TableCell sx={hideOnMobile}>Joined</TableCell>
									<TableCell sx={hideOnMobile} align="right">
										Salary
									</TableCell>
									<TableCell align="right">Actions</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{employees.map((employee) => (
									<TableRow
										key={employee._id}
										hover
										sx={{ cursor: 'pointer' }}
										onClick={() => navigate(`/employees/${employee._id}`)}
									>
										<TableCell>
											<Stack
												direction="row"
												spacing={1.5}
												sx={{ alignItems: 'center' }}
											>
												<EmployeeAvatar employee={employee} />
												<Box
													sx={{
														minWidth: 0,
														maxWidth: { xs: 150, sm: 'none' },
													}}
												>
													<Typography sx={{ fontWeight: 600 }} noWrap>
														{fullName(employee)}
													</Typography>
													<Typography
														variant="body2"
														color="text.secondary"
														noWrap
														sx={{ display: { xs: 'none', sm: 'block' } }}
													>
														{employee.email}
													</Typography>
													<Typography
														variant="body2"
														color="text.secondary"
														noWrap
														sx={{ display: { sm: 'none' } }}
													>
														{employee.position}
													</Typography>
												</Box>
											</Stack>
										</TableCell>
										<TableCell sx={hideOnPhone}>{employee.position}</TableCell>
										<TableCell sx={hideOnPhone}>
											<Chip
												label={employee.department}
												size="small"
												variant="outlined"
											/>
										</TableCell>
										<TableCell sx={hideOnMobile}>
											{formatDate(employee.dateOfJoining)}
										</TableCell>
										<TableCell sx={hideOnMobile} align="right">
											{formatSalary(employee.salary)}
										</TableCell>
										<TableCell
											align="right"
											sx={{ whiteSpace: 'nowrap' }}
											onClick={(e) => e.stopPropagation()}
										>
											<Tooltip title="View">
												<IconButton
													size={compact ? 'small' : 'medium'}
													component={RouterLink}
													to={`/employees/${employee._id}`}
													aria-label={`View ${fullName(employee)}`}
												>
													<ViewIcon />
												</IconButton>
											</Tooltip>
											<Tooltip title="Edit">
												<IconButton
													size={compact ? 'small' : 'medium'}
													component={RouterLink}
													to={`/employees/${employee._id}/edit`}
													aria-label={`Edit ${fullName(employee)}`}
												>
													<EditIcon />
												</IconButton>
											</Tooltip>
											<Tooltip title="Delete">
												<IconButton
													size={compact ? 'small' : 'medium'}
													color="error"
													onClick={() => setPendingDelete(employee)}
													aria-label={`Delete ${fullName(employee)}`}
												>
													<DeleteIcon />
												</IconButton>
											</Tooltip>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				)}
			</Card>

			<ConfirmDialog
				open={pendingDelete !== null}
				title="Delete employee?"
				message={
					pendingDelete
						? `${fullName(pendingDelete)} will be removed permanently. This cannot be undone.`
						: ''
				}
				confirmLabel="Delete"
				busy={deleting}
				onConfirm={confirmDelete}
				onClose={() => setPendingDelete(null)}
			/>
		</Stack>
	)
}
