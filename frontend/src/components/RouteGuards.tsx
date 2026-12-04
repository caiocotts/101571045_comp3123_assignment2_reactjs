import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.tsx'

export function ProtectedRoute() {
	const { user, logoutReason } = useAuth()
	const location = useLocation()
	if (user === null) {
		return (
			<Navigate
				to="/login"
				replace
				state={{
					from: logoutReason === 'signedOut' ? undefined : location.pathname,
					reason: logoutReason ?? 'protected',
				}}
			/>
		)
	}
	return <Outlet />
}

export function PublicOnlyRoute() {
	const { user } = useAuth()
	return user === null ? <Outlet /> : <Navigate to="/employees" replace />
}
