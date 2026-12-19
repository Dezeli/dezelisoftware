// front/src/pages/Editor.jsx
import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axiosInstance from '../api/axios'
import MarkdownRenderer from '../components/MarkdownRenderer'
import LoadingDots from '../components/LoadingDots'

// kind: 'post' | 'diary'
const CONFIG = {
    post: { label: 'Blog', heading: '블로그 글', api: '/posts', path: '/posts' },
    diary: { label: 'Diary', heading: '일기', api: '/diaries', path: '/diary' },
}

const today = () => new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })

const readDraft = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key))
    } catch {
        return null
    }
}

export default function Editor({ kind }) {
    const { id } = useParams()
    const navigate = useNavigate()
    const config = CONFIG[kind]
    const draftKey = `draft:${kind}:${id || 'new'}`

    const [form, setForm] = useState(null)
    const [hasDraft, setHasDraft] = useState(false)
    const [categories, setCategories] = useState([])
    const [tab, setTab] = useState('write')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const load = async () => {
            try {
                if (kind === 'post') {
                    const response = await axiosInstance.get('/categories')
                    setCategories(response.data || [])
                }

                let initial = { title: kind === 'diary' ? today() : '', content: '', category_id: null, is_published: true }
                if (id) {
                    const response = await axiosInstance.get(`${config.api}/${id}`)
                    const data = response.data
                    initial = {
                        title: data.title,
                        content: data.content,
                        category_id: data.category?.id ?? null,
                        is_published: data.is_published ?? true,
                    }
                }

                const draft = readDraft(draftKey)
                if (draft) {
                    setHasDraft(true)
                    setForm({ ...initial, ...draft, original: initial })
                } else {
                    setForm({ ...initial, original: initial })
                }
            } catch {
                setError('글을 불러오지 못했습니다.')
            }
        }
        load()
    }, [kind, id, config.api, draftKey])

    const update = (patch) => {
        setForm(prev => {
            const next = { ...prev, ...patch }
            const fields = { ...next }
            delete fields.original
            try {
                localStorage.setItem(draftKey, JSON.stringify(fields))
            } catch {
                // 저장 공간을 못 쓰는 환경에서는 임시 저장 없이 진행
            }
            return next
        })
        setHasDraft(true)
    }

    const discardDraft = () => {
        try {
            localStorage.removeItem(draftKey)
        } catch { /* empty */ }
        setForm(prev => ({ ...prev.original, original: prev.original }))
        setHasDraft(false)
    }

    const canSave = form && form.title.trim() && form.content.trim() && (kind === 'diary' || form.category_id)

    const save = useCallback(async () => {
        if (!canSave || saving) return
        setSaving(true)
        setError('')
        try {
            const payload = kind === 'post'
                ? { title: form.title, content: form.content, category_id: form.category_id, is_published: form.is_published }
                : { title: form.title, content: form.content }
            const response = id
                ? await axiosInstance.put(`${config.api}/${id}`, payload)
                : await axiosInstance.post(config.api, payload)
            try {
                localStorage.removeItem(draftKey)
            } catch { /* empty */ }
            navigate(`${config.path}/${response.data.id}`, { replace: true })
        } catch (err) {
            setError(err?.message || '저장에 실패했습니다.')
            setSaving(false)
        }
    }, [canSave, saving, kind, form, id, config, draftKey, navigate])

    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 's') {
                e.preventDefault()
                save()
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [save])

    if (!form) return error
        ? <div className="flex items-center justify-center py-40 text-red-400 text-sm font-mono">{error}</div>
        : <LoadingDots className="py-60" />

    return (
        <div className="w-full space-y-8 font-['Pretendard']">
            <div className="flex items-center justify-between font-['NanumBarunPen']">
                <button
                    onClick={() => navigate(id ? `${config.path}/${id}` : config.path)}
                    className="flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-white transition-all group"
                >
                    <span className="group-hover:-translate-x-1 transition-transform">←</span>
                    Back to {config.label}
                </button>
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-500/50" />
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
                        {id ? `${config.heading} 수정` : `${config.heading} 쓰기`}
                    </span>
                </div>
            </div>

            <input
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                autoComplete="off"
                aria-label="제목"
                className="w-full bg-transparent border-b border-zinc-800/60 focus:border-emerald-500/60 outline-none pb-4 text-3xl md:text-5xl font-bold text-white font-['NanumBarunPen'] leading-[1.2] tracking-tight transition-colors"
            />

            {kind === 'post' && (
                <div className="flex flex-wrap items-center justify-between gap-4 font-['NanumBarunPen']">
                    <div className="flex flex-wrap gap-2">
                        {categories.map(category => (
                            <button
                                key={category.id}
                                onClick={() => update({ category_id: category.id })}
                                className={`px-4 py-1 rounded-xl text-base font-bold transition-all border-2
                                    ${form.category_id === category.id
                                        ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                                        : 'border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300 bg-transparent'
                                    }`}
                            >
                                {category.name}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={() => update({ is_published: !form.is_published })}
                        className={`flex items-center gap-2 px-4 py-1 rounded-xl text-base font-bold transition-all border-2
                            ${form.is_published
                                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                                : 'border-zinc-700 text-zinc-400 bg-zinc-900'
                            }`}
                    >
                        <span className={`w-2 h-2 rounded-full ${form.is_published ? 'bg-emerald-400' : 'border border-zinc-500'}`} />
                        {form.is_published ? '공개' : '비공개'}
                    </button>
                </div>
            )}

            <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800/60 font-['NanumBarunPen']">
                    <div className="flex gap-1">
                        {[['write', '작성'], ['preview', '미리보기']].map(([key, label]) => (
                            <button
                                key={key}
                                onClick={() => setTab(key)}
                                className={`px-4 py-2 -mb-px text-sm font-bold border-b-2 transition-all
                                    ${tab === key ? 'border-emerald-400 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    {hasDraft && (
                        <div className="flex items-center gap-3 text-xs text-zinc-500">
                            <span>임시 저장됨</span>
                            <button onClick={discardDraft} className="text-zinc-400 hover:text-white underline underline-offset-4">
                                되돌리기
                            </button>
                        </div>
                    )}
                </div>

                {/* 탭을 바꿔도 입력 위치가 사라지지 않도록 textarea는 숨기기만 한다 */}
                <textarea
                    value={form.content}
                    onChange={(e) => update({ content: e.target.value })}
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="본문"
                    className={`${tab === 'write' ? 'block' : 'hidden'} w-full min-h-[60vh] p-6 bg-zinc-900/60 border-2 border-zinc-800 focus:border-zinc-700 outline-none rounded-2xl text-lg leading-relaxed text-zinc-200 font-['Pretendard'] resize-y transition-colors`}
                />
                {tab === 'preview' && (
                    <article className="min-h-[60vh] markdown-body">
                        <MarkdownRenderer content={form.content} />
                    </article>
                )}
            </div>

            <div className="flex items-center justify-between gap-4 font-['NanumBarunPen']">
                <span className="min-h-[1.5rem] text-sm text-red-400 font-['Pretendard']">{error}</span>
                <button
                    onClick={save}
                    disabled={!canSave || saving}
                    className="px-6 py-2 bg-emerald-500 border-2 border-emerald-500 text-zinc-950 rounded-xl text-base font-bold hover:bg-emerald-400 disabled:opacity-30 transition-all"
                >
                    {saving ? '저장 중…' : '저장'}
                </button>
            </div>
        </div>
    )
}
