import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

export function LoadingView({ label = 'Loading…' }: { label?: string }) {
	return (
		<Box
			role="status"
			sx={{ display: 'grid', placeItems: 'center', gap: 2, py: 8 }}
		>
			<CircularProgress />
			<Typography color="text.secondary">{label}</Typography>
		</Box>
	)
}

type MessageProps = {
	icon?: ReactNode
	title: string
	message?: string
	action?: ReactNode
}

export function MessageView({ icon, title, message, action }: MessageProps) {
	return (
		<Box sx={{ textAlign: 'center', py: 8, px: 2 }}>
			{icon && (
				<Box sx={{ color: 'text.disabled', mb: 1, '& svg': { fontSize: 48 } }}>
					{icon}
				</Box>
			)}
			<Typography variant="h6" component="p" gutterBottom>
				{title}
			</Typography>
			{message && (
				<Typography color="text.secondary" sx={{ mb: 3 }}>
					{message}
				</Typography>
			)}
			{action}
		</Box>
	)
}

export function ErrorView({
	message,
	onRetry,
}: {
	message: string
	onRetry?: () => void
}) {
	return (
		<MessageView
			title="Something went wrong"
			message={message}
			action={
				onRetry && (
					<Button variant="outlined" onClick={onRetry}>
						Try again
					</Button>
				)
			}
		/>
	)
}
