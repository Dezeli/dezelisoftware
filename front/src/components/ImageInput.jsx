// front/src/components/ImageInput.jsx
import { useState, useRef } from 'react'
import { uploadImage } from '../api/upload'

// value: { url, path? } | null — path가 있으면 새로 올린 이미지
export default function ImageInput({ label, value, onChange, aspect = 'aspect-video' }) {
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState('')
    const inputRef = useRef(null)

    const handleFile = async (file) => {
        if (!file) return
        setUploading(true)
        setError('')
        try {
            onChange(await uploadImage(file))
        } catch (err) {
            setError(err?.message || '이미지 업로드에 실패했습니다.')
        } finally {
            setUploading(false)
            if (inputRef.current) inputRef.current.value = ''
        }
    }

    return (
        <div className="space-y-2">
            <span className="text-sm font-bold text-zinc-400 font-['NanumBarunPen']">{label}</span>
            <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]) }}
                className={`relative ${aspect} overflow-hidden bg-zinc-900/60 border-2 border-dashed border-zinc-800 rounded-2xl`}
            >
                {value?.url && <img src={value.url} alt={label} className="w-full h-full object-cover" />}
                {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/70 text-sm text-cyan-400 font-['NanumBarunPen']">
                        올리는 중…
                    </div>
                )}
            </div>
            <div className="flex items-center gap-3 text-sm font-bold font-['NanumBarunPen']">
                <button type="button" onClick={() => inputRef.current?.click()} className="text-zinc-400 hover:text-white transition-colors">
                    {value?.url ? '변경' : '선택'}
                </button>
                {value?.url && (
                    <>
                        <span className="text-zinc-700">·</span>
                        <button type="button" onClick={() => onChange(null)} className="text-zinc-500 hover:text-red-400 transition-colors">
                            제거
                        </button>
                    </>
                )}
                <span className="text-xs text-red-400 font-['Pretendard'] font-normal">{error}</span>
            </div>
            <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
        </div>
    )
}
