import PhotoCameraIcon from '@mui/icons-material/PhotoCamera'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import FormHelperText from '@mui/material/FormHelperText'
import Grid from '@mui/material/Grid'
import InputAdornment from '@mui/material/InputAdornment'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import {
	type ChangeEvent,
	type FormEvent,
	useEffect,
	useRef,
	useState,
} from 'react'
import { assetUrl } from '../api/client.ts'
import type { EmployeeFields, PictureChange } from '../api/employees.ts'
import { type FieldErrors, fieldErrorsOf, messageOf } from '../api/errors.ts'
import { pictureProblem, validateEmployee } from '../utils/validation.ts'
import EmployeeAvatar from './EmployeeAvatar.tsx'

export const emptyEmployee: EmployeeFields = {
	firstName: '',
	lastName: '',
	email: '',
	position: '',
	department: '',
	salary: '',
	dateOfJoining: '',
}

const withPictureError = (errors: FieldErrors, current: FieldErrors) =>
	current.profilePicture
		? { ...errors, profilePicture: current.profilePicture }
		: errors

type Props = {
	initialValues?: EmployeeFields
	initialPicture?: string | null
	submitLabel: string
	onSubmit: (values: EmployeeFields, picture: PictureChange) => Promise<void>
	onCancel: () => void
}

const fields: {
	name: keyof EmployeeFields
	label: string
	type?: string
	autoComplete?: string
}[] = [
	{ name: 'firstName', label: 'First name', autoComplete: 'off' },
	{ name: 'lastName', label: 'Last name', autoComplete: 'off' },
	{ name: 'email', label: 'Email', type: 'email', autoComplete: 'off' },
	{ name: 'position', label: 'Position' },
	{ name: 'department', label: 'Department' },
	{ name: 'salary', label: 'Salary (CAD / year)', type: 'number' },
	{ name: 'dateOfJoining', label: 'Date of joining', type: 'date' },
]

export default function EmployeeForm({
	initialValues = emptyEmployee,
	initialPicture = null,
	submitLabel,
	onSubmit,
	onCancel,
}: Props) {
	const [values, setValues] = useState(initialValues)
	const [errors, setErrors] = useState<FieldErrors>({})
	const [touched, setTouched] = useState<
		Partial<Record<keyof EmployeeFields, boolean>>
	>({})
	const [picture, setPicture] = useState<PictureChange>({ kind: 'keep' })
	const [preview, setPreview] = useState<string | undefined>()
	const [formError, setFormError] = useState('')
	const [submitting, setSubmitting] = useState(false)
	const fileInput = useRef<HTMLInputElement>(null)

	useEffect(() => {
		if (picture.kind !== 'replace') {
			setPreview(undefined)
			return
		}
		const url = URL.createObjectURL(picture.file)
		setPreview(url)
		return () => URL.revokeObjectURL(url)
	}, [picture])

	const showError = (name: string) =>
		touched[name as keyof EmployeeFields] ? errors[name] : undefined

	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		const next = { ...values, [event.target.name]: event.target.value }
		setValues(next)
		const nextErrors = validateEmployee(next)
		setErrors((current) => withPictureError(nextErrors, current))
		if (Object.keys(nextErrors).length === 0) {
			setFormError('')
		}
	}

	const handleBlur = (name: keyof EmployeeFields) => {
		setTouched((t) => ({ ...t, [name]: true }))
		setErrors((current) => withPictureError(validateEmployee(values), current))
	}

	const handlePicture = (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file) return
		const problem = pictureProblem(file)
		if (problem) {
			setErrors((e) => ({ ...e, profilePicture: problem }))
			return
		}
		setErrors(({ profilePicture: _, ...rest }) => rest)
		setPicture({ kind: 'replace', file })
	}

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault()
		const clientErrors = validateEmployee(values)
		setTouched(Object.fromEntries(fields.map((f) => [f.name, true])))
		setErrors(clientErrors)
		if (Object.keys(clientErrors).length !== 0) {
			setFormError('Please fix the highlighted fields.')
			return
		}

		setFormError('')
		setSubmitting(true)
		try {
			await onSubmit(values, picture)
		} catch (err) {
			setErrors(fieldErrorsOf(err))
			setFormError(messageOf(err))
			setSubmitting(false)
		}
	}

	const existingPicture =
		picture.kind === 'keep' ? assetUrl(initialPicture) : undefined
	const avatarSrc = preview ?? existingPicture
	const hasPicture = Boolean(avatarSrc)

	return (
		<Box component="form" noValidate onSubmit={handleSubmit}>
			<Card>
				<CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
					{formError && (
						<Alert severity="error" sx={{ mb: 3 }}>
							{formError}
						</Alert>
					)}

					<Stack
						direction={{ xs: 'column', sm: 'row' }}
						spacing={3}
						sx={{ alignItems: { sm: 'center' }, mb: 4 }}
					>
						<EmployeeAvatar
							employee={{
								firstName: values.firstName || '?',
								lastName: values.lastName,
								profilePicture: null,
							}}
							src={avatarSrc}
							size={96}
						/>
						<Box>
							<Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
								Profile picture
							</Typography>
							<Typography
								variant="body2"
								color="text.secondary"
								sx={{ mb: 1.5 }}
							>
								JPEG, PNG or WebP, up to 2 MB. Optional.
							</Typography>
							<Stack direction="row" spacing={1}>
								<Button
									variant="outlined"
									startIcon={<PhotoCameraIcon />}
									onClick={() => fileInput.current?.click()}
								>
									{hasPicture ? 'Change picture' : 'Choose picture'}
								</Button>
								{hasPicture && (
									<Button
										color="error"
										onClick={() =>
											setPicture(
												initialPicture ? { kind: 'remove' } : { kind: 'keep' },
											)
										}
									>
										Remove
									</Button>
								)}
								{picture.kind !== 'keep' && initialPicture && (
									<Button onClick={() => setPicture({ kind: 'keep' })}>
										Undo
									</Button>
								)}
							</Stack>
							<input
								ref={fileInput}
								type="file"
								hidden
								accept="image/jpeg,image/png,image/webp"
								onChange={handlePicture}
								aria-label="Profile picture file"
							/>
							{errors.profilePicture && (
								<FormHelperText error>{errors.profilePicture}</FormHelperText>
							)}
						</Box>
					</Stack>

					<Grid container spacing={2.5}>
						{fields.map(({ name, label, type, autoComplete }) => (
							<Grid key={name} size={{ xs: 12, sm: name === 'email' ? 12 : 6 }}>
								<TextField
									id={name}
									name={name}
									label={label}
									type={type}
									required
									autoComplete={autoComplete}
									value={values[name]}
									onChange={handleChange}
									onBlur={() => handleBlur(name)}
									error={Boolean(showError(name))}
									helperText={showError(name) ?? ' '}
									slotProps={{
										inputLabel: type === 'date' ? { shrink: true } : undefined,
										htmlInput:
											type === 'number' ? { min: 0, step: 500 } : undefined,
										input:
											name === 'salary'
												? {
														startAdornment: (
															<InputAdornment position="start">
																$
															</InputAdornment>
														),
													}
												: undefined,
									}}
								/>
							</Grid>
						))}
					</Grid>

					<Stack
						direction="row"
						spacing={1.5}
						sx={{ justifyContent: 'flex-end', mt: 2 }}
					>
						<Button onClick={onCancel} disabled={submitting}>
							Cancel
						</Button>
						<Button type="submit" variant="contained" loading={submitting}>
							{submitLabel}
						</Button>
					</Stack>
				</CardContent>
			</Card>
		</Box>
	)
}
