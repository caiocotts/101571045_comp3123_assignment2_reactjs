import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { login as loginRequest, type User } from '../api/auth.ts'
import { setUnauthorizedHandler } from '../api/client.ts'
import { clearSession, loadSession, saveSession } from '../services/session.ts'

export type LogoutReason = 'expired' | 'signedOut'

type AuthValue = {
	user: User | null
	logoutReason: LogoutReason | null
	login: (identifier: string, password: string) => Promise<void>
	logout: (reason?: LogoutReason) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
	const navigate = useNavigate()
	const [user, setUser] = useState(() => loadSession()?.user ?? null)
	const [logoutReason, setLogoutReason] = useState<LogoutReason | null>(null)

	const login = useCallback(async (identifier: string, password: string) => {
		const session = await loginRequest(identifier, password)
		saveSession(session)
		setLogoutReason(null)
		setUser(session.user)
	}, [])

	const logout = useCallback(
		(reason: LogoutReason = 'signedOut') => {
			clearSession()
			setLogoutReason(reason)
			setUser(null)
			navigate('/login', { replace: true, state: { reason } })
		},
		[navigate],
	)

	useEffect(() => {
		setUnauthorizedHandler(() => logout('expired'))
		return () => setUnauthorizedHandler(null)
	}, [logout])

	useEffect(() => {
		const onStorage = () => setUser(loadSession()?.user ?? null)
		window.addEventListener('storage', onStorage)
		return () => window.removeEventListener('storage', onStorage)
	}, [])

	const value = useMemo(
		() => ({ user, logoutReason, login, logout }),
		[user, logoutReason, login, logout],
	)
	return <AuthContext value={value}>{children}</AuthContext>
}

export const useAuth = () => {
	const value = useContext(AuthContext)
	if (value === null) {
		throw new Error('useAuth must be used inside AuthProvider')
	}
	return value
}
