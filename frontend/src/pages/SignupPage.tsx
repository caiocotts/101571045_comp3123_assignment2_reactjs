import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type ChangeEvent, type FormEvent, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { signup } from '../api/auth.ts'
import {
	type FieldErrors,
	fieldErrorsOf,
	messageOf,
	statusOf,
} from '../api/errors.ts'
import AuthCard from '../components/AuthCard.tsx'
import PasswordField from '../components/PasswordField.tsx'
import { validateSignup } from '../utils/validation.ts'

const empty = { username: '', email: '', password: '', confirmPassword: '' }

export default function SignupPage() {
	const navigate = useNavigate()
	const [values, setValues] = useState(empty)
	const [errors, setErrors] = useState<FieldErrors>({})
	const [touched, setTouched] = useState<Record<string, boolean>>({})
	const [formError, setFormError] = useState('')
	const [submitting, setSubmitting] = useState(false)

	const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
		const next = { ...values, [event.target.name]: event.target.value }
		setValues(next)
		const nextErrors = validateSignup(next)
		setErrors(nextErrors)
		if (Object.keys(nextErrors).length === 0) {
			setFormError('')
		}
	}

	const touch = (name: string) => {
		setTouched((t) => ({ ...t, [name]: true }))
		setErrors(validateSignup(values))
	}

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault()
		const clientErrors = validateSignup(values)
		setErrors(clientErrors)
		setTouched({
			username: true,
			email: true,
			password: true,
			confirmPassword: true,
		})
		setFormError('')
		if (Object.keys(clientErrors).length !== 0) return

		setSubmitting(true)
		try {
			const user = await signup({
				username: values.username.trim(),
				email: values.email.trim(),
				password: values.password,
			})
			navigate('/login', { state: { signedUp: user.username } })
		} catch (err) {
			const fields = fieldErrorsOf(err)
			if (statusOf(err) === 409) {
				const field = /email/i.test(messageOf(err)) ? 'email' : 'username'
				fields[field] = `This ${field} is already taken`
			}
			setErrors(fields)
			setFormError(
				statusOf(err) === 409
					? 'An account with that username or email already exists.'
					: messageOf(err, 'Could not create the account. Please try again.'),
			)
			setSubmitting(false)
		}
	}

	const fieldProps = (name: keyof typeof empty) => ({
		id: name,
		name,
		required: true,
		fullWidth: true,
		value: values[name],
		onChange: handleChange,
		onBlur: () => touch(name),
		error: Boolean(touched[name] && errors[name]),
		helperText: touched[name] ? errors[name] : undefined,
	})

	return (
		<AuthCard
			title="Create an account"
			subtitle="Sign up to start managing employees."
		>
			<Stack component="form" noValidate spacing={2} onSubmit={handleSubmit}>
				{formError && <Alert severity="error">{formError}</Alert>}
				<TextField
					{...fieldProps('username')}
					label="Username"
					autoComplete="username"
					autoFocus
					helperText={
						(touched.username && errors.username) ||
						'3–30 letters, numbers, ".", "_" or "-"'
					}
				/>
				<TextField
					{...fieldProps('email')}
					label="Email"
					type="email"
					autoComplete="email"
				/>
				<PasswordField
					{...fieldProps('password')}
					label="Password"
					autoComplete="new-password"
					helperText={
						(touched.password && errors.password) || 'At least 8 characters'
					}
				/>
				<PasswordField
					{...fieldProps('confirmPassword')}
					label="Confirm password"
					autoComplete="new-password"
				/>
				<Button
					type="submit"
					variant="contained"
					size="large"
					loading={submitting}
				>
					Sign up
				</Button>
				<Typography
					variant="body2"
					color="text.secondary"
					sx={{ textAlign: 'center' }}
				>
					Already have an account?{' '}
					<Link component={RouterLink} to="/login">
						Log in
					</Link>
				</Typography>
			</Stack>
		</AuthCard>
	)
}
