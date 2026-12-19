export default function DraftStatus({ hasDraft, onDiscard }) {
    if (!hasDraft) return null
    return (
        <div className="flex items-center gap-3 text-xs text-zinc-500 font-['Pretendard']">
            <span>임시 저장됨</span>
            <button type="button" onClick={onDiscard} className="text-zinc-400 hover:text-white underline underline-offset-4">
                되돌리기
            </button>
        </div>
    )
}
