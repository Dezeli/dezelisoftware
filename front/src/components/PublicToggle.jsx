export default function PublicToggle({ value, onChange }) {
    return (
        <button
            type="button"
            onClick={() => onChange(!value)}
            className={`flex items-center gap-2 px-4 py-1 rounded-xl text-base font-bold transition-all border-2 font-['NanumBarunPen']
                ${value
                    ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                    : 'border-zinc-700 text-zinc-400 bg-zinc-900'
                }`}
        >
            <span className={`w-2 h-2 rounded-full ${value ? 'bg-emerald-400' : 'border border-zinc-500'}`} />
            {value ? '공개' : '비공개'}
        </button>
    )
}
