// front/src/pages/Login.jsx
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
    const { user, login } = useAuth()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const next = searchParams.get('next') || '/'

    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    if (user && !submitting) return <Navigate to={next} replace />

    const handleSubmit = async (e) => {
        e.preventDefault()
        setSubmitting(true)
        setError('')
        try {
            await login(username, password)
            navigate(next, { replace: true })
        } catch (err) {
            setError(err?.message || '로그인에 실패했습니다.')
            setSubmitting(false)
        }
    }

    const inputClass = "w-full px-4 py-3 bg-zinc-900/60 border-2 border-zinc-800 focus:border-emerald-500/60 outline-none rounded-xl text-base text-zinc-100 transition-colors"

    return (
        <div className="max-w-sm mx-auto py-16 space-y-10 font-['Pretendard']">
            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-500/50" />
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest font-['NanumBarunPen']">Login</span>
                </div>
                <h1 className="text-4xl font-bold tracking-tight text-white font-['NanumBarunPen']">로그인</h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block space-y-2">
                    <span className="text-sm font-bold text-zinc-400 font-['NanumBarunPen']">아이디</span>
                    <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus className={inputClass} />
                </label>
                <label className="block space-y-2">
                    <span className="text-sm font-bold text-zinc-400 font-['NanumBarunPen']">비밀번호</span>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={inputClass} />
                </label>
                <p className="min-h-[1.5rem] text-sm text-red-400">{error}</p>
                <button
                    type="submit"
                    disabled={!username || !password || submitting}
                    className="w-full py-3 bg-emerald-500 border-2 border-emerald-500 text-zinc-950 rounded-xl text-base font-bold font-['NanumBarunPen'] hover:bg-emerald-400 disabled:opacity-30 transition-all"
                >
                    {submitting ? '로그인 중…' : '로그인'}
                </button>
            </form>
        </div>
    )
}
