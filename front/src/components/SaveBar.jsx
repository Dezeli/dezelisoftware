import { useEffect } from 'react'

// 저장 버튼 + 고정 위치 에러 메시지. Cmd/Ctrl+S 로도 저장한다.
export default function SaveBar({ onSave, disabled, saving, error }) {
    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 's') {
                e.preventDefault()
                if (!disabled && !saving) onSave()
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [onSave, disabled, saving])

    return (
        <div className="flex items-center justify-between gap-4 font-['NanumBarunPen']">
            <span className="min-h-[1.5rem] text-sm text-red-400 font-['Pretendard']">{error}</span>
            <button
                type="button"
                onClick={onSave}
                disabled={disabled || saving}
                className="px-6 py-2 bg-emerald-500 border-2 border-emerald-500 text-zinc-950 rounded-xl text-base font-bold hover:bg-emerald-400 disabled:opacity-30 transition-all"
            >
                {saving ? '저장 중…' : '저장'}
            </button>
        </div>
    )
}
