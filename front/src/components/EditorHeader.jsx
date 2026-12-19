import { useNavigate } from 'react-router-dom'

export default function EditorHeader({ backTo, backLabel, title }) {
    const navigate = useNavigate()
    return (
        <div className="flex items-center justify-between font-['NanumBarunPen']">
            <button
                type="button"
                onClick={() => navigate(backTo)}
                className="flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-white transition-all group"
            >
                <span className="group-hover:-translate-x-1 transition-transform">←</span>
                Back to {backLabel}
            </button>
            <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-500/50" />
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{title}</span>
            </div>
        </div>
    )
}
