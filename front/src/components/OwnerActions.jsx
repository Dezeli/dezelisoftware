import { useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axiosInstance from '../api/axios'
import ConfirmModal from './ConfirmModal'

// 상세 화면의 수정/삭제 버튼. 로그인한 경우에만 렌더링한다.
export default function OwnerActions({ editTo, deleteUrl, afterDelete, confirmTitle = '이 글을 삭제할까요? 되돌릴 수 없어요.' }) {
    const navigate = useNavigate()
    const [confirming, setConfirming] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')

    const handleDelete = async () => {
        setDeleting(true)
        try {
            await axiosInstance.delete(deleteUrl)
            navigate(afterDelete, { replace: true })
        } catch (err) {
            setError(err?.message || '삭제에 실패했습니다.')
            setDeleting(false)
            setConfirming(false)
        }
    }

    const closeConfirm = useCallback(() => setConfirming(false), [])

    return (
        <div className="flex items-center gap-3 font-['NanumBarunPen']">
            {error && <span className="text-xs text-red-400 font-['Pretendard']">{error}</span>}
            <Link to={editTo} className="text-sm font-bold text-zinc-500 hover:text-white transition-colors">
                수정
            </Link>
            <span className="text-zinc-700">·</span>
            <button onClick={() => setConfirming(true)} className="text-sm font-bold text-zinc-500 hover:text-red-400 transition-colors">
                삭제
            </button>
            <ConfirmModal
                open={confirming}
                title={confirmTitle}
                confirmLabel="삭제"
                busy={deleting}
                onConfirm={handleDelete}
                onCancel={closeConfirm}
            />
        </div>
    )
}
