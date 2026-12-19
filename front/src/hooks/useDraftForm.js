// front/src/hooks/useDraftForm.js
import { useState, useEffect, useRef } from 'react'

const readDraft = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key))
    } catch {
        return null
    }
}

const removeDraft = (key) => {
    try {
        localStorage.removeItem(key)
    } catch { /* empty */ }
}

// 편집 중인 내용을 브라우저에 계속 임시 저장해서 새로고침해도 잃지 않게 한다.
// load()는 서버의 원본 값을 돌려주는 async 함수.
export default function useDraftForm(draftKey, load) {
    const [form, setForm] = useState(null)
    const [original, setOriginal] = useState(null)
    const [hasDraft, setHasDraft] = useState(false)
    const [loadError, setLoadError] = useState('')
    const loadRef = useRef(load)

    // 아래 effect보다 먼저 실행되어 항상 최신 load를 쓰게 한다
    useEffect(() => {
        loadRef.current = load
    })

    useEffect(() => {
        let alive = true
        loadRef.current()
            .then((initial) => {
                if (!alive) return
                const draft = readDraft(draftKey)
                setOriginal(initial)
                setForm(draft ? { ...initial, ...draft } : initial)
                setHasDraft(Boolean(draft))
            })
            .catch(() => alive && setLoadError('불러오지 못했습니다.'))
        return () => { alive = false }
    }, [draftKey])

    const update = (patch) => {
        setForm(prev => {
            const next = { ...prev, ...patch }
            try {
                localStorage.setItem(draftKey, JSON.stringify(next))
            } catch {
                // 저장 공간을 못 쓰는 환경에서는 임시 저장 없이 진행
            }
            return next
        })
        setHasDraft(true)
    }

    const discard = () => {
        removeDraft(draftKey)
        setForm(original)
        setHasDraft(false)
    }

    const clear = () => removeDraft(draftKey)

    return { form, original, update, hasDraft, discard, clear, loadError }
}
