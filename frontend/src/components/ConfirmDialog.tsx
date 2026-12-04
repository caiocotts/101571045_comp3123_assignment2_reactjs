import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'

type Props = {
	open: boolean
	title: string
	message: string
	confirmLabel: string
	busy?: boolean
	onConfirm: () => void
	onClose: () => void
}

export default function ConfirmDialog({
	open,
	title,
	message,
	confirmLabel,
	busy = false,
	onConfirm,
	onClose,
}: Props) {
	return (
		<Dialog
			open={open}
			onClose={busy ? undefined : onClose}
			aria-labelledby="confirm-title"
			aria-describedby="confirm-message"
		>
			<DialogTitle id="confirm-title">{title}</DialogTitle>
			<DialogContent>
				<DialogContentText id="confirm-message">{message}</DialogContentText>
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={onClose} disabled={busy}>
					Cancel
				</Button>
				<Button
					onClick={onConfirm}
					color="error"
					variant="contained"
					loading={busy}
				>
					{confirmLabel}
				</Button>
			</DialogActions>
		</Dialog>
	)
}
