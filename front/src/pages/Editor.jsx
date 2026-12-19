// front/src/pages/Editor.jsx
import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axiosInstance from '../api/axios'
import useDraftForm from '../hooks/useDraftForm'
import LoadingDots from '../components/LoadingDots'
import RichEditor from '../components/RichEditor'
import ChipSelect from '../components/ChipSelect'
import DraftStatus from '../components/DraftStatus'
import EditorHeader from '../components/EditorHeader'
import SaveBar from '../components/SaveBar'
import PublicToggle from '../components/PublicToggle'

// kind: 'post' | 'diary'
const CONFIG = {
    post: { label: 'Blog', heading: '블로그 글', api: '/posts', path: '/posts' },
    diary: { label: 'Diary', heading: '일기', api: '/diaries', path: '/diary' },
}

const today = () => new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })

export default function Editor({ kind }) {
    const { id } = useParams()
    const navigate = useNavigate()
    const config = CONFIG[kind]

    const { form, update, hasDraft, discard, clear, loadError } = useDraftForm(`draft:${kind}:${id || 'new'}`, async () => {
        if (!id) return { title: kind === 'diary' ? today() : '', content: '', category_id: null, is_published: true }
        const { data } = await axiosInstance.get(`${config.api}/${id}`)
        return {
            title: data.title,
            content: data.content,
            category_id: data.category?.id ?? null,
            is_published: data.is_published ?? true,
        }
    })

    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const canSave = form && form.title.trim() && form.content.trim() && (kind === 'diary' || form.category_id)

    const save = useCallback(async () => {
        setSaving(true)
        setError('')
        try {
            const payload = kind === 'post'
                ? { title: form.title, content: form.content, category_id: form.category_id, is_published: form.is_published }
                : { title: form.title, content: form.content }
            const response = id
                ? await axiosInstance.put(`${config.api}/${id}`, payload)
                : await axiosInstance.post(config.api, payload)
            clear()
            navigate(`${config.path}/${response.data.id}`, { replace: true })
        } catch (err) {
            setError(err?.message || '저장에 실패했습니다.')
            setSaving(false)
        }
    }, [kind, form, id, config, clear, navigate])

    if (!form) return loadError
        ? <div className="flex items-center justify-center py-40 text-red-400 text-sm font-mono">{loadError}</div>
        : <LoadingDots className="py-60" />

    return (
        <div className="w-full space-y-8 font-['Pretendard']">
            <EditorHeader
                backTo={id ? `${config.path}/${id}` : config.path}
                backLabel={config.label}
                title={id ? `${config.heading} 수정` : `${config.heading} 쓰기`}
            />

            <input
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                autoComplete="off"
                aria-label="제목"
                className="w-full bg-transparent border-b border-zinc-800/60 focus:border-emerald-500/60 outline-none pb-4 text-3xl md:text-5xl font-bold text-white font-['NanumBarunPen'] leading-[1.2] tracking-tight transition-colors"
            />

            {kind === 'post' && (
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="flex-1">
                        <ChipSelect
                            label="카테고리"
                            endpoint="/categories"
                            selected={form.category_id ? [form.category_id] : []}
                            onChange={(ids) => update({ category_id: ids[0] ?? null })}
                        />
                    </div>
                    <PublicToggle value={form.is_published} onChange={(v) => update({ is_published: v })} />
                </div>
            )}

            <RichEditor
                value={form.content}
                onChange={(content) => update({ content })}
                showCount={kind === 'diary'}
                aside={<DraftStatus hasDraft={hasDraft} onDiscard={discard} />}
            />

            <SaveBar onSave={save} disabled={!canSave} saving={saving} error={error} />
        </div>
    )
}
