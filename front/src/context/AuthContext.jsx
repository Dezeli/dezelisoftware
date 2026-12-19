// front/src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from 'react'
import axiosInstance from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const init = async () => {
            try {
                await axiosInstance.get('/auth/csrf')
                const response = await axiosInstance.get('/auth/me')
                setUser(response.data)
            } catch {
                setUser(null)
            } finally {
                setLoading(false)
            }
        }
        init()
    }, [])

    const login = async (username, password) => {
        const response = await axiosInstance.post('/auth/login', { username, password })
        // 로그인하면 Django가 CSRF 토큰을 새로 발급하므로 다시 받아둔다
        await axiosInstance.get('/auth/csrf')
        setUser(response.data)
    }

    const logout = async () => {
        await axiosInstance.post('/auth/logout')
        await axiosInstance.get('/auth/csrf')
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext)
}
