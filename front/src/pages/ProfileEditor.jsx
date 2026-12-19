// front/src/pages/ProfileEditor.jsx
import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import axiosInstance from '../api/axios'
import useDraftForm from '../hooks/useDraftForm'
import LoadingDots from '../components/LoadingDots'
import MarkdownField from '../components/MarkdownField'
import ChipSelect from '../components/ChipSelect'
import DraftStatus from '../components/DraftStatus'
import EditorHeader from '../components/EditorHeader'
import ImageInput from '../components/ImageInput'
import SaveBar from '../components/SaveBar'

const inputClass = "w-full px-4 py-3 bg-zinc-900/60 border-2 border-zinc-800 focus:border-emerald-500/60 outline-none rounded-xl text-base text-zinc-100 transition-colors"
const labelClass = "text-sm font-bold text-zinc-400 font-['NanumBarunPen']"
const sameImage = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

export default function ProfileEditor() {
    const navigate = useNavigate()
    const { form, original, update, hasDraft, discard, clear, loadError } = useDraftForm('draft:profile', async () => {
        const { data } = await axiosInstance.get('/profile')
        return {
            name: data?.name ?? '',
            slogan: data?.slogan ?? '',
            contact_email: data?.contact_email ?? '',
            introduction: data?.introduction ?? '',
            skill_ids: data?.skills?.map(s => s.id) ?? [],
            profile_image: data?.profile_image ? { url: data.profile_image } : null,
            logo_image: data?.logo_image ? { url: data.logo_image } : null,
        }
    })

    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const save = useCallback(async () => {
        setSaving(true)
        setError('')
        try {
            const payload = {
                name: form.name,
                slogan: form.slogan,
                contact_email: form.contact_email,
                introduction: form.introduction,
                skill_ids: form.skill_ids,
            }
            // 이미지는 바뀐 경우에만 보낸다 (새 이미지 path 또는 제거 시 null)
            for (const field of ['profile_image', 'logo_image']) {
                if (!sameImage(form[field], original[field])) payload[field] = form[field]?.path ?? null
            }
            await axiosInstance.put('/profile', payload)
            clear()
            navigate('/', { replace: true })
        } catch (err) {
            setError(err?.message || '저장에 실패했습니다.')
            setSaving(false)
        }
    }, [form, original, clear, navigate])

    if (!form) return loadError
        ? <div className="flex items-center justify-center py-40 text-red-400 text-sm font-mono">{loadError}</div>
        : <LoadingDots className="py-60" />

    const canSave = form.name.trim() && form.contact_email.trim()

    return (
        <div className="w-full space-y-10 font-['Pretendard']">
            <div className="flex items-center justify-between gap-4">
                <div className="flex-1"><EditorHeader backTo="/" backLabel="Home" title="프로필 수정" /></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_12rem] gap-8">
                <div className="space-y-4">
                    <label className="block space-y-2">
                        <span className={labelClass}>이름</span>
                        <input value={form.name} onChange={(e) => update({ name: e.target.value })} autoComplete="off" className={inputClass} />
                    </label>
                    <label className="block space-y-2">
                        <span className={labelClass}>슬로건</span>
                        <input value={form.slogan} onChange={(e) => update({ slogan: e.target.value })} autoComplete="off" className={inputClass} />
                    </label>
                    <label className="block space-y-2">
                        <span className={labelClass}>이메일</span>
                        <input type="email" value={form.contact_email} onChange={(e) => update({ contact_email: e.target.value })} autoComplete="off" className={inputClass} />
                    </label>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
                    <ImageInput label="프로필 사진" value={form.profile_image} onChange={(v) => update({ profile_image: v })} aspect="aspect-square" />
                    <ImageInput label="로고" value={form.logo_image} onChange={(v) => update({ logo_image: v })} aspect="aspect-square" />
                </div>
            </div>

            <ChipSelect label="기술" endpoint="/skills" multiple selected={form.skill_ids} onChange={(ids) => update({ skill_ids: ids })} />

            <MarkdownField
                label="소개"
                value={form.introduction}
                onChange={(introduction) => update({ introduction })}
                minHeight="min-h-[40vh]"
                aside={<DraftStatus hasDraft={hasDraft} onDiscard={discard} />}
            />

            <SaveBar onSave={save} disabled={!canSave} saving={saving} error={error} />
        </div>
    )
}
