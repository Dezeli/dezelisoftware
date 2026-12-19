// front/src/components/ChipSelect.jsx
import { useState, useEffect, useCallback } from 'react'
import axiosInstance from '../api/axios'
import ConfirmModal from './ConfirmModal'

// 카테고리/기술 스택처럼 이름만 있는 항목을 고르고, '편집'을 켜면 그 자리에서 추가·이름 변경·삭제한다.
// endpoint: '/categories' | '/skills', selected: id 배열
export default function ChipSelect({ label, endpoint, selected, multiple = false, onChange }) {
    const [items, setItems] = useState([])
    const [editing, setEditing] = useState(false)
    const [newName, setNewName] = useState('')
    const [names, setNames] = useState({})
    const [pendingDelete, setPendingDelete] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    const load = useCallback(async () => {
        const response = await axiosInstance.get(endpoint)
        setItems(response.data || [])
    }, [endpoint])

    useEffect(() => {
        axiosInstance.get(endpoint).then(response => setItems(response.data || []))
    }, [endpoint])

    const toggle = (id) => {
        if (multiple) {
            onChange(selected.includes(id) ? selected.filter(v => v !== id) : [...selected, id])
        } else {
            onChange([id])
        }
    }

    const run = async (fn) => {
        setError('')
        try {
            await fn()
            await load()
            return true
        } catch (err) {
            setError(err?.message || '처리하지 못했습니다.')
            return false
        }
    }

    const add = async () => {
        const name = newName.trim()
        if (!name) return
        await run(async () => {
            const response = await axiosInstance.post(endpoint, { name })
            setNewName('')
            toggle(response.data.id)
        })
    }

    const rename = async (item) => {
        const name = (names[item.id] ?? item.name).trim()
        if (name === item.name) return
        const ok = await run(() => axiosInstance.put(`${endpoint}/${item.id}`, { name }))
        if (!ok) setNames(prev => ({ ...prev, [item.id]: item.name }))
    }

    const remove = async () => {
        setBusy(true)
        const id = pendingDelete.id
        const ok = await run(() => axiosInstance.delete(`${endpoint}/${id}`))
        if (ok) onChange(selected.filter(v => v !== id))
        setBusy(false)
        setPendingDelete(null)
    }

    const closeConfirm = useCallback(() => setPendingDelete(null), [])

    const chipBase = "px-4 py-1 rounded-xl text-base font-bold transition-all border-2"

    return (
        <div className="space-y-3 font-['NanumBarunPen']">
            <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-bold text-zinc-400">{label}</span>
                <div className="flex items-center gap-3">
                    <span className="text-xs text-red-400 font-['Pretendard']">{error}</span>
                    <button
                        type="button"
                        onClick={() => { setEditing(!editing); setNames({}); setError('') }}
                        className={`text-sm font-bold transition-colors ${editing ? 'text-emerald-400' : 'text-zinc-500 hover:text-white'}`}
                    >
                        {editing ? '완료' : '편집'}
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {items.map(item => editing ? (
                    <span key={item.id} className={`${chipBase} flex items-center gap-2 border-zinc-700 bg-zinc-900`}>
                        <input
                            value={names[item.id] ?? item.name}
                            onChange={(e) => setNames(prev => ({ ...prev, [item.id]: e.target.value }))}
                            onBlur={() => rename(item)}
                            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                            size={Math.max(2, (names[item.id] ?? item.name).length)}
                            autoComplete="off"
                            aria-label={`${item.name} 이름`}
                            className="bg-transparent outline-none text-zinc-200"
                        />
                        <button type="button" onClick={() => setPendingDelete(item)} aria-label={`${item.name} 삭제`} className="text-zinc-500 hover:text-red-400">
                            ×
                        </button>
                    </span>
                ) : (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => toggle(item.id)}
                        className={`${chipBase} ${selected.includes(item.id)
                            ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                            : 'border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300 bg-transparent'
                        }`}
                    >
                        {item.name}
                    </button>
                ))}

                {editing && (
                    <span className={`${chipBase} flex items-center gap-2 border-dashed border-zinc-700`}>
                        <span className="text-zinc-500">+</span>
                        <input
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
                            onBlur={add}
                            size={Math.max(4, newName.length)}
                            autoComplete="off"
                            aria-label="새 항목"
                            className="bg-transparent outline-none text-zinc-200"
                        />
                    </span>
                )}
            </div>

            <ConfirmModal
                open={Boolean(pendingDelete)}
                title={`'${pendingDelete?.name}'을(를) 삭제할까요? 되돌릴 수 없어요.`}
                confirmLabel="삭제"
                busy={busy}
                onConfirm={remove}
                onCancel={closeConfirm}
            />
        </div>
    )
}
