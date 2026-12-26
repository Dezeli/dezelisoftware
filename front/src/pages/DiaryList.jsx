// front/src/pages/DiaryList.jsx
import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axiosInstance from '../api/axios'
import LoadingDots from '../components/LoadingDots'
import Pagination from '../components/Pagination'
import ActivityCalendar from '../components/ActivityCalendar'

export default function DiaryList() {
    const [searchParams, setSearchParams] = useSearchParams()
    const page = Number(searchParams.get('page')) || 1
    const [diaries, setDiaries] = useState([])
    const [totalCount, setTotalCount] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        const fetchDiaries = async () => {
            setLoading(true)
            try {
                const response = await axiosInstance.get(`/diaries?page=${page}`)
                const data = response.data || response
                setDiaries(data.items || [])
                setTotalCount(data.count || 0)
            } catch {
                setError('일기 목록을 불러오는데 실패했습니다.')
            } finally {
                setLoading(false)
            }
        }
        fetchDiaries()
    }, [page])

    const totalPages = Math.max(1, Math.ceil(totalCount / 9))

    if (error) return (
        <div className="flex items-center justify-center py-40 text-red-400 text-sm font-mono font-['Pretendard']">
            {error}
        </div>
    )

    return (
        <div className="space-y-6 font-['Pretendard']">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-500/50" />
                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest font-['NanumBarunPen']">Diary</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white font-['NanumBarunPen']">
                        일기장
                    </h1>
                </div>

                <Link
                    to="/diary/write"
                    className="self-start md:self-auto px-4 py-2 bg-emerald-500 border-2 border-emerald-500 text-zinc-950 rounded-xl text-base font-bold font-['NanumBarunPen'] hover:bg-emerald-400 transition-all"
                >
                    일기 쓰기
                </Link>
            </div>

            <ActivityCalendar kind="diary" itemPath={(id) => `/diary/${id}`} strongAt={1000} />

            <div className="flex justify-end py-3 border-b border-zinc-800/50 font-['NanumBarunPen']">
                <div className="text-base font-bold text-zinc-400 px-1">
                    일기 총 <span className="text-emerald-400">{diaries.length}</span> / {totalCount}
                </div>
            </div>

            {loading ? <LoadingDots /> : (
                <div className="divide-y divide-zinc-800/60 border-b border-zinc-800/60">
                    {diaries.map((diary) => (
                        <Link
                            key={diary.id}
                            to={`/diary/${diary.id}`}
                            className="group flex items-center justify-between gap-4 py-5 hover:bg-zinc-800/60 -mx-4 px-4 rounded-2xl transition-all duration-300"
                        >
                            <div className="flex items-center gap-6 min-w-0 flex-1">
                                <span className="hidden sm:block w-24 shrink-0 text-[11px] font-mono text-zinc-500 group-hover:text-cyan-400 transition-colors">
                                    {new Date(diary.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })}
                                </span>
                                <span className="text-base md:text-lg font-semibold text-zinc-200 group-hover:text-white truncate transition-colors">
                                    {diary.title}
                                </span>
                            </div>
                            <span className="text-zinc-800 group-hover:text-emerald-400 transition-all group-hover:translate-x-1">
                                →
                            </span>
                        </Link>
                    ))}
                </div>
            )}

            {!loading && <Pagination page={page} totalPages={totalPages} onChange={(p) => setSearchParams({ page: p })} />}
        </div>
    )
}
