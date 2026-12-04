import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'

type Props = { title: string; subtitle: string; children: ReactNode }

export default function AuthCard({ title, subtitle, children }: Props) {
	return (
		<Box sx={{ display: 'grid', placeItems: 'center', py: { xs: 2, md: 6 } }}>
			<Card sx={{ width: '100%', maxWidth: 440 }}>
				<CardContent sx={{ p: { xs: 3, sm: 4 } }}>
					<Typography variant="h5" component="h1" gutterBottom>
						{title}
					</Typography>
					<Typography color="text.secondary" sx={{ mb: 3 }}>
						{subtitle}
					</Typography>
					{children}
				</CardContent>
			</Card>
		</Box>
	)
}
