// front/src/components/MarkdownField.jsx
import { useState, useRef, useEffect } from 'react'
import MarkdownRenderer from './MarkdownRenderer'
import { uploadImage } from '../api/upload'

// 작성/미리보기 탭이 있는 마크다운 입력. 이미지를 붙여넣거나 끌어다 놓으면 업로드 후 커서 위치에 삽입한다.
export default function MarkdownField({ value, onChange, label, aside, minHeight = 'min-h-[60vh]' }) {
    const [tab, setTab] = useState('write')
    const [uploading, setUploading] = useState(0)
    const [error, setError] = useState('')
    const textareaRef = useRef(null)
    const valueRef = useRef(value)

    // 업로드가 끝나는 시점의 최신 본문에 이미지를 넣기 위해 값을 따라간다
    useEffect(() => {
        valueRef.current = value
    })

    const insertAtCursor = (text) => {
        const el = textareaRef.current
        const current = valueRef.current
        const start = el ? el.selectionStart : current.length
        const end = el ? el.selectionEnd : current.length
        const next = current.slice(0, start) + text + current.slice(end)
        onChange(next)
        requestAnimationFrame(() => {
            if (!el) return
            el.focus()
            el.selectionStart = el.selectionEnd = start + text.length
        })
    }

    const uploadFiles = async (files) => {
        const images = [...files].filter(f => f.type.startsWith('image/'))
        if (images.length === 0) return false
        setError('')
        for (const file of images) {
            setUploading(n => n + 1)
            try {
                const { url } = await uploadImage(file)
                insertAtCursor(`![](${url})\n`)
            } catch (err) {
                setError(err?.message || '이미지 업로드에 실패했습니다.')
            } finally {
                setUploading(n => n - 1)
            }
        }
        return true
    }

    const handlePaste = (e) => {
        if (e.clipboardData.files.length > 0) {
            e.preventDefault()
            uploadFiles(e.clipboardData.files)
        }
    }

    const handleDrop = (e) => {
        if (e.dataTransfer.files.length > 0) {
            e.preventDefault()
            uploadFiles(e.dataTransfer.files)
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-zinc-800/60 font-['NanumBarunPen']">
                <div className="flex items-center gap-1">
                    {label && <span className="pr-3 text-sm font-bold text-zinc-400">{label}</span>}
                    {[['write', '작성'], ['preview', '미리보기']].map(([key, text]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            className={`px-4 py-2 -mb-px text-sm font-bold border-b-2 transition-all
                                ${tab === key ? 'border-emerald-400 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
                        >
                            {text}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-4 text-xs font-['Pretendard']">
                    {uploading > 0 && <span className="text-cyan-400">이미지 올리는 중…</span>}
                    {error && <span className="text-red-400">{error}</span>}
                    {aside}
                </div>
            </div>

            {/* 탭을 바꿔도 커서 위치가 사라지지 않도록 textarea는 숨기기만 한다 */}
            <textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onPaste={handlePaste}
                onDrop={handleDrop}
                autoComplete="off"
                spellCheck={false}
                aria-label={label || '본문'}
                className={`${tab === 'write' ? 'block' : 'hidden'} w-full ${minHeight} p-6 bg-zinc-900/60 border-2 border-zinc-800 focus:border-zinc-700 outline-none rounded-2xl text-lg leading-relaxed text-zinc-200 font-['Pretendard'] resize-y transition-colors`}
            />
            {tab === 'preview' && (
                <article className={`${minHeight} markdown-body`}>
                    <MarkdownRenderer content={value} />
                </article>
            )}
        </div>
    )
}
