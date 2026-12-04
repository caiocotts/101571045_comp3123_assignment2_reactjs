import Alert, { type AlertColor } from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useState,
} from 'react'

type Notify = (message: string, severity?: AlertColor) => void

type Notice = { id: number; message: string; severity: AlertColor }

const NotificationContext = createContext<Notify>(() => {})

export function NotificationProvider({ children }: { children: ReactNode }) {
	const [notice, setNotice] = useState<Notice | null>(null)
	const [open, setOpen] = useState(false)

	const notify = useCallback<Notify>((message, severity = 'success') => {
		setNotice({ id: Date.now(), message, severity })
		setOpen(true)
	}, [])

	const close = (_event?: unknown, reason?: string) => {
		if (reason !== 'clickaway') setOpen(false)
	}

	return (
		<NotificationContext value={notify}>
			{children}
			<Snackbar
				key={notice?.id}
				open={open}
				autoHideDuration={4000}
				onClose={close}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
			>
				<Alert
					onClose={close}
					severity={notice?.severity}
					variant="filled"
					sx={{ width: '100%' }}
				>
					{notice?.message}
				</Alert>
			</Snackbar>
		</NotificationContext>
	)
}

export const useNotify = () => useContext(NotificationContext)
