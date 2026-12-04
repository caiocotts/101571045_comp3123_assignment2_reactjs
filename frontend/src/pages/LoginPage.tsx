import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import { type FieldErrors, messageOf } from '../api/errors.ts'
import AuthCard from '../components/AuthCard.tsx'
import PasswordField from '../components/PasswordField.tsx'
import { useAuth } from '../context/AuthContext.tsx'
import { useNotify } from '../context/NotificationContext.tsx'
import { validateLogin } from '../utils/validation.ts'

type LocationState = {
	from?: string
	reason?: 'expired' | 'signedOut' | 'protected'
	signedUp?: string
} | null

const notices = {
	expired: {
		severity: 'warning',
		text: 'Your session has expired. Please log in again.',
	},
	signedOut: { severity: 'info', text: 'You have been logged out.' },
	protected: { severity: 'info', text: 'Please log in to continue.' },
} as const

export default function LoginPage() {
	const { login } = useAuth()
	const notify = useNotify()
	const navigate = useNavigate()
	const state = useLocation().state as LocationState

	const [identifier, setIdentifier] = useState(state?.signedUp ?? '')
	const [password, setPassword] = useState('')
	const [errors, setErrors] = useState<FieldErrors>({})
	const [formError, setFormError] = useState('')
	const [submitting, setSubmitting] = useState(false)

	const notice = state?.signedUp
		? {
				severity: 'success' as const,
				text: 'Account created. You can log in now.',
			}
		: state?.reason && notices[state.reason]

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault()
		const clientErrors = validateLogin(identifier, password)
		setErrors(clientErrors)
		setFormError('')
		if (Object.keys(clientErrors).length !== 0) return

		setSubmitting(true)
		try {
			await login(identifier, password)
			notify('Welcome back!')
			navigate(state?.from ?? '/employees', { replace: true })
		} catch (err) {
			setFormError(messageOf(err, 'Could not log in. Please try again.'))
			setSubmitting(false)
		}
	}

	return (
		<AuthCard title="Log in" subtitle="Manage your team's employee records.">
			<Stack component="form" noValidate spacing={2} onSubmit={handleSubmit}>
				{notice && !formError && (
					<Alert severity={notice.severity}>{notice.text}</Alert>
				)}
				{formError && <Alert severity="error">{formError}</Alert>}
				<TextField
					id="identifier"
					label="Username or email"
					autoComplete="username"
					autoFocus
					required
					value={identifier}
					onChange={(e) => setIdentifier(e.target.value)}
					error={Boolean(errors.identifier)}
					helperText={errors.identifier}
				/>
				<PasswordField
					id="password"
					label="Password"
					autoComplete="current-password"
					required
					fullWidth
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					error={Boolean(errors.password)}
					helperText={errors.password}
				/>
				<Button
					type="submit"
					variant="contained"
					size="large"
					loading={submitting}
				>
					Log in
				</Button>
				<Typography
					variant="body2"
					color="text.secondary"
					sx={{ textAlign: 'center' }}
				>
					No account yet?{' '}
					<Link component={RouterLink} to="/signup">
						Sign up
					</Link>
				</Typography>
			</Stack>
		</AuthCard>
	)
}
