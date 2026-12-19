export default function PrivateBadge({ className = '' }) {
    return (
        <span className={`shrink-0 px-1.5 py-0.5 border border-dashed border-zinc-600 text-zinc-400 rounded-md text-[10px] font-['NanumBarunPen'] ${className}`}>
            비공개
        </span>
    )
}
