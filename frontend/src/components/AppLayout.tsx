import GroupsIcon from '@mui/icons-material/Groups'
import LogoutIcon from '@mui/icons-material/Logout'
import AddIcon from '@mui/icons-material/PersonAddAlt1'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import IconButton from '@mui/material/IconButton'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { NavLink, Outlet, Link as RouterLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.tsx'

const navSx = {
	color: 'inherit',
	opacity: 0.85,
	'&.active': { opacity: 1, bgcolor: 'rgba(255,255,255,0.14)' },
}

export default function AppLayout() {
	const { user, logout } = useAuth()

	return (
		<Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
			<AppBar position="sticky" elevation={0}>
				<Container maxWidth="lg">
					<Toolbar disableGutters sx={{ gap: 1 }}>
						<Typography
							component={RouterLink}
							to={user ? '/employees' : '/login'}
							variant="h6"
							sx={{
								color: 'inherit',
								textDecoration: 'none',
								fontWeight: 800,
								letterSpacing: '-0.02em',
								mr: 2,
							}}
						>
							Staffbook
						</Typography>

						{user ? (
							<>
								<Button
									component={NavLink}
									to="/employees"
									end
									startIcon={<GroupsIcon />}
									sx={{ ...navSx, display: { xs: 'none', sm: 'inline-flex' } }}
								>
									Employees
								</Button>
								<Button
									component={NavLink}
									to="/employees/add"
									startIcon={<AddIcon />}
									sx={{ ...navSx, display: { xs: 'none', sm: 'inline-flex' } }}
								>
									Add employee
								</Button>
								<Box sx={{ flexGrow: 1 }} />
								<Typography
									variant="body2"
									sx={{ display: { xs: 'none', md: 'block' }, opacity: 0.85 }}
								>
									Signed in as <strong>{user.username}</strong>
								</Typography>
								<Tooltip title="Add employee">
									<IconButton
										component={RouterLink}
										to="/employees/add"
										color="inherit"
										aria-label="Add employee"
										sx={{ display: { sm: 'none' } }}
									>
										<AddIcon />
									</IconButton>
								</Tooltip>
								<Button
									color="inherit"
									variant="outlined"
									startIcon={<LogoutIcon />}
									onClick={() => logout()}
									sx={{ borderColor: 'rgba(255,255,255,0.4)' }}
								>
									Log out
								</Button>
							</>
						) : (
							<>
								<Box sx={{ flexGrow: 1 }} />
								<Button component={NavLink} to="/login" sx={navSx}>
									Log in
								</Button>
								<Button component={NavLink} to="/signup" sx={navSx}>
									Sign up
								</Button>
							</>
						)}
					</Toolbar>
				</Container>
			</AppBar>

			<Container
				component="main"
				maxWidth="lg"
				sx={{ py: { xs: 3, md: 5 }, flexGrow: 1 }}
			>
				<Outlet />
			</Container>
		</Box>
	)
}
