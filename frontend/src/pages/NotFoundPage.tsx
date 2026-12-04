import TravelExploreIcon from '@mui/icons-material/TravelExplore'
import Button from '@mui/material/Button'
import { Link as RouterLink } from 'react-router-dom'
import { MessageView } from '../components/StatusViews.tsx'
import { useAuth } from '../context/AuthContext.tsx'

export default function NotFoundPage() {
	const { user } = useAuth()
	return (
		<MessageView
			icon={<TravelExploreIcon />}
			title="Page not found"
			message="The page you are looking for does not exist."
			action={
				<Button
					component={RouterLink}
					to={user ? '/employees' : '/login'}
					variant="contained"
				>
					{user ? 'Go to employees' : 'Go to login'}
				</Button>
			}
		/>
	)
}
