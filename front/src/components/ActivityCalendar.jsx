// front/src/components/ActivityCalendar.jsx
// GitHub 잔디처럼 날짜별 기록을 보여주는 달력. kind 만 바꾸면 운동, 독서 같은 다른 기록 항목에도 그대로 쓸 수 있다.
import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import axiosInstance from '../api/axios'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// 시간대 때문에 날짜가 밀리지 않도록 항상 로컬 날짜로 다룬다
const toKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const formatDay = (d) => `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. (${WEEKDAYS[d.getDay()]})`

function getRange(mode, today) {
    if (mode === 'year') {
        return { start: new Date(today.getFullYear(), 0, 1), end: new Date(today.getFullYear(), 11, 31) }
    }
    return { start: addDays(today, -364), end: today }
}

export default function ActivityCalendar({ kind, itemPath }) {
    const today = useMemo(() => startOfDay(new Date()), [])
    const [mode, setMode] = useState('recent')
    const [label, setLabel] = useState('')
    const [days, setDays] = useState({})
    const [selected, setSelected] = useState(null)
    const [error, setError] = useState('')
    const scrollRef = useRef(null)

    const { start, end } = getRange(mode, today)
    const startKey = toKey(start)
    const endKey = toKey(end)

    useEffect(() => {
        let alive = true
        axiosInstance.get(`/activity/${kind}?start=${startKey}&end=${endKey}`)
            .then(response => {
                if (!alive) return
                setLabel(response.data.label)
                setDays(Object.fromEntries(response.data.days.map(d => [d.date, d])))
                setError('')
            })
            .catch(() => alive && setError('기록을 불러오지 못했습니다.'))
        return () => { alive = false }
    }, [kind, startKey, endKey])

    // 최근 기록이 보이도록 모바일에서는 오른쪽 끝으로 스크롤해 둔다
    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
    }, [mode])

    // 일요일부터 시작하는 주 단위 칸
    const weeks = useMemo(() => {
        const gridStart = addDays(start, -start.getDay())
        const gridEnd = addDays(end, 6 - end.getDay())
        const result = []
        for (let d = gridStart; d <= gridEnd; d = addDays(d, 7)) {
            result.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)))
        }
        return result
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [startKey, endKey])

    const monthLabels = weeks.map((week) => {
        const first = week.find(d => d.getDate() === 1 && d >= start && d <= end)
        return first ? `${first.getMonth() + 1}월` : ''
    })
    // 첫 열에는 시작 달을 적되, 바로 뒤에 다음 달 이름이 오면 겹치니까 생략한다
    if (!monthLabels[0] && !monthLabels.slice(1, 3).some(Boolean)) {
        monthLabels[0] = `${weeks[0][6].getMonth() + 1}월`
    }

    const recordedDays = Object.keys(days).length
    const streak = useMemo(() => {
        let d = days[toKey(today)] ? today : addDays(today, -1)
        let count = 0
        while (days[toKey(d)]) {
            count += 1
            d = addDays(d, -1)
        }
        return count
    }, [days, today])

    const selectedEntry = selected ? days[toKey(selected)] : null

    return (
        <section className="space-y-3 font-['Pretendard']">
            <div className="flex flex-wrap items-center justify-between gap-3 font-['NanumBarunPen']">
                <div className="flex items-baseline gap-3 text-base font-bold text-zinc-400">
                    <span>{mode === 'year' ? `${today.getFullYear()}년` : '최근 1년'}</span>
                    <span>기록한 날 <span className="text-emerald-400">{recordedDays}</span>일</span>
                    <span>연속 <span className="text-emerald-400">{streak}</span>일</span>
                </div>
                <div className="flex gap-1">
                    {[['recent', '최근 1년'], ['year', `${today.getFullYear()}년`]].map(([key, text]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => { setMode(key); setSelected(null) }}
                            className={`px-3 py-1 rounded-lg text-sm font-bold border-2 transition-all
                                ${mode === key ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5' : 'border-zinc-800 text-zinc-500 hover:text-zinc-300'}`}
                        >
                            {text}
                        </button>
                    ))}
                </div>
            </div>

            <div ref={scrollRef} className="overflow-x-auto pb-1">
                {/* 열 단위(주)로 채우는 격자. 넓은 화면에서는 칸이 폭에 맞춰 늘고, 좁은 화면에서는 가로로 스크롤한다 */}
                <div
                    className="grid gap-[3px] text-[10px] text-zinc-500"
                    style={{
                        gridTemplateColumns: `16px repeat(${weeks.length}, minmax(10px, 1fr))`,
                        gridTemplateRows: '14px repeat(7, auto)',
                        gridAutoFlow: 'column',
                        minWidth: `${16 + weeks.length * 13}px`,
                    }}
                >
                    <span />
                    {WEEKDAYS.map((w, i) => <span key={w} className="self-center leading-none">{i % 2 === 1 ? w : ''}</span>)}
                    {weeks.map((week, wi) => [
                        <span key={`m${wi}`} className="leading-[14px] whitespace-nowrap overflow-visible">{monthLabels[wi]}</span>,
                        ...week.map(d => {
                            const key = toKey(d)
                            if (d < start || d > end) return <span key={key} className="w-full aspect-square" />
                            const entry = days[key]
                            const future = d > today
                            const isToday = d.getTime() === today.getTime()
                            const isSelected = selected && d.getTime() === selected.getTime()
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    disabled={future}
                                    onClick={() => setSelected(isSelected ? null : d)}
                                    aria-label={`${formatDay(d)} ${entry ? `${label} ${entry.count}편` : '기록 없음'}`}
                                    aria-pressed={Boolean(isSelected)}
                                    className={`w-full aspect-square rounded-[3px] transition-colors
                                        ${entry ? 'bg-emerald-500 hover:bg-emerald-300' : future ? 'border border-zinc-800/70' : 'bg-zinc-800 hover:bg-zinc-600'}
                                        ${isSelected ? 'ring-2 ring-white ring-offset-1 ring-offset-zinc-950' : isToday ? 'ring-1 ring-zinc-400' : ''}`}
                                />
                            )
                        }),
                    ])}
                </div>
            </div>

            {/* 고른 날의 기록은 고정된 자리에 보여줘서 화면이 밀리지 않게 한다 */}
            <div className="min-h-[1.5rem] text-sm">
                {error ? (
                    <span className="text-red-400">{error}</span>
                ) : selected ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-zinc-400">{formatDay(selected)}</span>
                        {selectedEntry ? selectedEntry.items.map(item => (
                            <Link key={item.id} to={itemPath(item.id)} className="text-zinc-200 hover:text-emerald-400 transition-colors">
                                {item.title} <span className="text-zinc-600">→</span>
                            </Link>
                        )) : <span className="text-zinc-600">기록 없음</span>}
                    </div>
                ) : null}
            </div>
        </section>
    )
}

