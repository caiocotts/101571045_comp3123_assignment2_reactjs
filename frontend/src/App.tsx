import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.tsx'
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards.tsx'
import AddEmployeePage from './pages/AddEmployeePage.tsx'
import EditEmployeePage from './pages/EditEmployeePage.tsx'
import EmployeeDetailsPage from './pages/EmployeeDetailsPage.tsx'
import EmployeeListPage from './pages/EmployeeListPage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import SignupPage from './pages/SignupPage.tsx'

export default function App() {
	return (
		<Routes>
			<Route element={<AppLayout />}>
				<Route index element={<Navigate to="/employees" replace />} />
				<Route element={<PublicOnlyRoute />}>
					<Route path="login" element={<LoginPage />} />
					<Route path="signup" element={<SignupPage />} />
				</Route>
				<Route element={<ProtectedRoute />}>
					<Route path="employees" element={<EmployeeListPage />} />
					<Route path="employees/add" element={<AddEmployeePage />} />
					<Route path="employees/:id" element={<EmployeeDetailsPage />} />
					<Route path="employees/:id/edit" element={<EditEmployeePage />} />
				</Route>
				<Route path="*" element={<NotFoundPage />} />
			</Route>
		</Routes>
	)
}
