import { useCallback, useEffect, useMemo, useState } from 'react'
import { type Employee, getEmployee } from '../api/employees.ts'
import { messageOf, statusOf } from '../api/errors.ts'

type State =
	| { status: 'loading' }
	| { status: 'error'; message: string; notFound: boolean }
	| { status: 'ready'; employee: Employee }

export const useEmployee = (id: string) => {
	const [state, setState] = useState<State>({ status: 'loading' })
	const [attempt, setAttempt] = useState(0)

	const request = useMemo(() => ({ id, attempt }), [id, attempt])

	useEffect(() => {
		const controller = new AbortController()
		setState({ status: 'loading' })
		getEmployee(request.id, controller.signal)
			.then((employee) => setState({ status: 'ready', employee }))
			.catch((err) => {
				if (controller.signal.aborted) return
				const status = statusOf(err)
				setState({
					status: 'error',
					message: messageOf(err),
					notFound: status === 404 || status === 400,
				})
			})
		return () => controller.abort()
	}, [request])

	const retry = useCallback(() => setAttempt((n) => n + 1), [])
	return { state, retry }
}
