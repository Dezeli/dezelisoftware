import { useEffect, useRef } from 'react'

export default function ConfirmModal({ open, title, confirmLabel, busy, onConfirm, onCancel }) {
    const cancelRef = useRef(null)

    useEffect(() => {
        if (!open) return
        cancelRef.current?.focus()
        const onKey = (e) => { if (e.key === 'Escape') onCancel() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, onCancel])

    if (!open) return null

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6 bg-zinc-950/70 backdrop-blur-sm" onClick={onCancel}>
            <div
                role="dialog"
                aria-modal="true"
                className="w-full max-w-sm p-6 space-y-6 bg-zinc-900 border-2 border-zinc-800 rounded-3xl font-['NanumBarunPen']"
                onClick={(e) => e.stopPropagation()}
            >
                <p className="text-lg font-bold text-white">{title}</p>
                <div className="flex justify-end gap-2">
                    <button
                        ref={cancelRef}
                        onClick={onCancel}
                        className="px-4 py-2 bg-zinc-900 border-2 border-zinc-700 text-zinc-300 rounded-xl text-base font-bold hover:text-white focus:outline-none focus:border-zinc-400 transition-all"
                    >
                        취소
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={busy}
                        className="px-4 py-2 bg-red-500/10 border-2 border-red-500/60 text-red-400 rounded-xl text-base font-bold hover:bg-red-500/20 focus:outline-none focus:border-red-400 disabled:opacity-50 transition-all"
                    >
                        {busy ? '삭제 중…' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}
