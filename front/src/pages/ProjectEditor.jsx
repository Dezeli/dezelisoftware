// front/src/pages/ProjectEditor.jsx
import { useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axiosInstance from '../api/axios'
import useDraftForm from '../hooks/useDraftForm'
import LoadingDots from '../components/LoadingDots'
import MarkdownField from '../components/MarkdownField'
import ChipSelect from '../components/ChipSelect'
import DraftStatus from '../components/DraftStatus'
import EditorHeader from '../components/EditorHeader'
import ImageInput from '../components/ImageInput'
import SaveBar from '../components/SaveBar'
import PublicToggle from '../components/PublicToggle'

const inputClass = "w-full px-4 py-3 bg-zinc-900/60 border-2 border-zinc-800 focus:border-emerald-500/60 outline-none rounded-xl text-base text-zinc-100 transition-colors [color-scheme:dark]"
const labelClass = "text-sm font-bold text-zinc-400 font-['NanumBarunPen']"
const sameImage = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

export default function ProjectEditor() {
    const { id } = useParams()
    const navigate = useNavigate()

    const { form, original, update, hasDraft, discard, clear, loadError } = useDraftForm(`draft:project:${id || 'new'}`, async () => {
        if (!id) {
            return { title: '', description: '', github_url: '', is_public: true, order: 0, start_date: '', end_date: '', tech_stack_ids: [], thumbnail: null }
        }
        const { data } = await axiosInstance.get(`/projects/${id}`)
        return {
            title: data.title,
            description: data.description,
            github_url: data.github_url ?? '',
            is_public: data.is_public,
            order: data.order,
            start_date: data.start_date ?? '',
            end_date: data.end_date ?? '',
            tech_stack_ids: data.tech_stacks.map(s => s.id),
            thumbnail: data.thumbnail ? { url: data.thumbnail } : null,
        }
    })

    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const save = useCallback(async () => {
        setSaving(true)
        setError('')
        try {
            const payload = {
                title: form.title,
                description: form.description,
                github_url: form.github_url.trim() || null,
                is_public: form.is_public,
                order: Number(form.order) || 0,
                start_date: form.start_date || null,
                end_date: form.end_date || null,
                tech_stack_ids: form.tech_stack_ids,
            }
            if (!sameImage(form.thumbnail, original.thumbnail)) payload.thumbnail = form.thumbnail?.path ?? null
            const response = id
                ? await axiosInstance.put(`/projects/${id}`, payload)
                : await axiosInstance.post('/projects', payload)
            clear()
            navigate(`/projects/${response.data.id}`, { replace: true })
        } catch (err) {
            setError(err?.message || '저장에 실패했습니다.')
            setSaving(false)
        }
    }, [form, original, id, clear, navigate])

    if (!form) return loadError
        ? <div className="flex items-center justify-center py-40 text-red-400 text-sm font-mono">{loadError}</div>
        : <LoadingDots className="py-60" />

    const canSave = form.title.trim() && form.description.trim()

    return (
        <div className="w-full space-y-10 font-['Pretendard']">
            <EditorHeader
                backTo={id ? `/projects/${id}` : '/projects'}
                backLabel="Projects"
                title={id ? '프로젝트 수정' : '프로젝트 추가'}
            />

            <input
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                autoComplete="off"
                aria-label="제목"
                className="w-full bg-transparent border-b border-zinc-800/60 focus:border-emerald-500/60 outline-none pb-4 text-3xl md:text-5xl font-bold text-white font-['NanumBarunPen'] leading-[1.2] tracking-tight transition-colors"
            />

            <div className="grid grid-cols-1 md:grid-cols-[1fr_16rem] gap-8">
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <label className="block space-y-2">
                            <span className={labelClass}>시작일</span>
                            <input type="date" value={form.start_date} onChange={(e) => update({ start_date: e.target.value })} className={inputClass} />
                        </label>
                        <label className="block space-y-2">
                            <span className={labelClass}>종료일</span>
                            <input type="date" value={form.end_date} onChange={(e) => update({ end_date: e.target.value })} className={inputClass} />
                        </label>
                    </div>
                    <label className="block space-y-2">
                        <span className={labelClass}>GitHub</span>
                        <input type="url" value={form.github_url} onChange={(e) => update({ github_url: e.target.value })} autoComplete="off" className={inputClass} />
                    </label>
                    <div className="flex items-end justify-between gap-4">
                        <label className="block space-y-2 w-28">
                            <span className={labelClass}>순서</span>
                            <input type="number" value={form.order} onChange={(e) => update({ order: e.target.value })} className={inputClass} />
                        </label>
                        <div className="pb-2">
                            <PublicToggle value={form.is_public} onChange={(v) => update({ is_public: v })} />
                        </div>
                    </div>
                </div>
                <ImageInput label="썸네일" value={form.thumbnail} onChange={(v) => update({ thumbnail: v })} />
            </div>

            <ChipSelect label="기술 스택" endpoint="/skills" multiple selected={form.tech_stack_ids} onChange={(ids) => update({ tech_stack_ids: ids })} />

            <MarkdownField
                label="설명"
                value={form.description}
                onChange={(description) => update({ description })}
                aside={<DraftStatus hasDraft={hasDraft} onDiscard={discard} />}
            />

            <SaveBar onSave={save} disabled={!canSave} saving={saving} error={error} />
        </div>
    )
}
