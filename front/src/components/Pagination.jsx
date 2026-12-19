export default function Pagination({ page, totalPages, onChange }) {
    return (
        <div className="flex items-center justify-center gap-2 pt-16 font-['NanumBarunPen']">
            <button onClick={() => onChange(1)} disabled={page === 1} className="px-3 py-2 bg-zinc-900 border-2 border-zinc-800 text-zinc-400 rounded-xl hover:text-white disabled:opacity-30 transition-all">
                «
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => {
                    if (totalPages <= 5) return true
                    if (p === 1 || p === totalPages) return true
                    if (Math.abs(p - page) <= 1) return true
                    return false
                })
                .reduce((acc, p, idx, arr) => {
                    if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...')
                    acc.push(p)
                    return acc
                }, [])
                .map((item, idx) =>
                    item === '...' ? (
                        <span key={`ellipsis-${idx}`} className="px-2 text-zinc-600 font-mono">…</span>
                    ) : (
                        <button
                            key={item}
                            onClick={() => onChange(item)}
                            className={`w-10 h-10 rounded-xl text-lg font-bold transition-all border-2
                                ${page === item
                                    ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
                                }`}
                        >
                            {item}
                        </button>
                    )
                )
            }
            <button onClick={() => onChange(totalPages)} disabled={page === totalPages} className="px-3 py-2 bg-zinc-900 border-2 border-zinc-800 text-zinc-400 rounded-xl hover:text-white disabled:opacity-30 transition-all">
                »
            </button>
        </div>
    )
}
