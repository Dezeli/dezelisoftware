// front/src/pages/DiaryDetail.jsx
import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import axiosInstance from '../api/axios'
import MarkdownRenderer from '../components/MarkdownRenderer'
import LoadingDots from '../components/LoadingDots'
import OwnerActions from '../components/OwnerActions'

const formatDate = (value) => new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })

export default function DiaryDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [diary, setDiary] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        const fetchDiary = async () => {
            setLoading(true)
            try {
                const response = await axiosInstance.get(`/diaries/${id}`)
                setDiary(response.data || response)
            } catch {
                setError('일기를 불러오는데 실패했습니다.')
            } finally {
                setLoading(false)
            }
        }
        fetchDiary()
        window.scrollTo(0, 0)
    }, [id])

    if (loading) return <LoadingDots className="py-60" />

    if (error) return (
        <div className="flex items-center justify-center py-40 text-red-400 text-sm font-mono font-['Pretendard']">
            {error}
        </div>
    )

    if (!diary) return null

    const prev = diary.previous_diaries?.[0]
    const next = diary.next_diaries?.[0]

    return (
        <div className="w-full space-y-12 font-['Pretendard']">
            <div className="flex items-center justify-between">
                <button
                    onClick={() => navigate('/diary')}
                    className="flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-white transition-all font-['NanumBarunPen'] group"
                >
                    <span className="group-hover:-translate-x-1 transition-transform">←</span>
                    Back to Diary
                </button>
                <OwnerActions editTo={`/diary/${diary.id}/edit`} deleteUrl={`/diaries/${diary.id}`} afterDelete="/diary" />
            </div>

            <header className="space-y-6">
                <div className="flex items-center justify-between border-b border-zinc-800/60 pb-4">
                    <span className="px-3 py-0.5 bg-zinc-900 border border-zinc-800 text-cyan-400 rounded-md text-[10px] font-mono uppercase tracking-widest">
                        Diary
                    </span>
                    <span className="text-[11px] font-mono text-zinc-500 uppercase">
                        {formatDate(diary.created_at)}
                    </span>
                </div>

                <h1 className="text-3xl md:text-5xl font-bold text-white font-['NanumBarunPen'] leading-[1.2] tracking-tight">
                    {diary.title}
                </h1>
            </header>

            <article className="mt-4 markdown-body">
                <MarkdownRenderer content={diary.content} />
            </article>

            {(prev || next) && (
                <div className="pt-12 space-y-8">
                    <div className="h-px bg-zinc-800/60" />
                    <nav className="grid grid-cols-1 sm:grid-cols-2 gap-6 font-['NanumBarunPen']">
                        {prev ? (
                            <Link to={`/diary/${prev.id}`} className="group block p-6 bg-zinc-900/40 border-2 border-zinc-800 hover:border-emerald-500/40 rounded-3xl transition-all">
                                <div className="flex justify-between items-center mb-1.5">
                                    <p className="text-[13px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1.5">
                                        <span className="text-lg group-hover:-translate-x-1 transition-transform">←</span>
                                        PREVIOUS
                                    </p>
                                    <span className="text-[10px] font-mono text-zinc-600">{formatDate(prev.created_at)}</span>
                                </div>
                                <h4 className="text-xl font-bold text-zinc-200 group-hover:text-white leading-snug font-['Pretendard']">{prev.title}</h4>
                            </Link>
                        ) : <div />}

                        {next ? (
                            <Link to={`/diary/${next.id}`} className="group block p-6 bg-zinc-900/40 border-2 border-zinc-800 hover:border-cyan-500/40 rounded-3xl transition-all">
                                <div className="flex justify-between items-center mb-1.5 flex-row-reverse">
                                    <p className="text-[13px] font-black text-cyan-500 uppercase tracking-widest flex items-center gap-1.5">
                                        NEXT
                                        <span className="text-lg group-hover:translate-x-1 transition-transform">→</span>
                                    </p>
                                    <span className="text-[10px] font-mono text-zinc-600">{formatDate(next.created_at)}</span>
                                </div>
                                <h4 className="text-xl font-bold text-zinc-200 group-hover:text-white leading-snug font-['Pretendard']">{next.title}</h4>
                            </Link>
                        ) : <div />}
                    </nav>
                </div>
            )}
        </div>
    )
}
