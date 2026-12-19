import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingDots from './LoadingDots'

export default function RequireAuth() {
    const { user, loading } = useAuth()
    const location = useLocation()

    if (loading) return <LoadingDots className="py-60" />
    if (!user) {
        const next = encodeURIComponent(location.pathname + location.search)
        return <Navigate to={`/login?next=${next}`} replace />
    }
    return <Outlet />
}
