// front/src/components/ActivityCalendar.jsx
// GitHub 잔디처럼 날짜별 기록을 보여주는 달력. kind 만 바꾸면 운동, 독서 같은 다른 기록 항목에도 그대로 쓸 수 있다.
import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import axiosInstance from '../api/axios'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
// 1년(최대 366일)이 걸칠 수 있는 최대 주 수. 모드를 바꿔도 격자 크기가 그대로이도록 항상 이만큼 그린다
const TOTAL_WEEKS = 54
const CELL = 10
const GAP = 3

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
        let gridStart = addDays(start, -start.getDay())
        const used = Math.round((addDays(end, 6 - end.getDay()) - gridStart) / (7 * 24 * 60 * 60 * 1000)) + 1
        // 남는 주는 빈칸으로 채운다. 최근 1년은 오늘이 오른쪽 끝에 오도록 앞쪽을, 연도 보기는 뒤쪽을 비운다
        if (mode === 'recent') gridStart = addDays(gridStart, -7 * (TOTAL_WEEKS - used))
        return Array.from({ length: TOTAL_WEEKS }, (_, w) =>
            Array.from({ length: 7 }, (_, i) => addDays(gridStart, w * 7 + i)))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [startKey, endKey, mode])

    const monthLabels = weeks.map((week) => {
        const first = week.find(d => d.getDate() === 1 && d >= start && d <= end)
        return first ? `${first.getMonth() + 1}월` : ''
    })
    // 첫 열에는 시작 달을 적되, 바로 뒤에 다음 달 이름이 오면 겹치니까 생략한다
    const firstWeek = weeks.findIndex(week => week.some(d => d >= start && d <= end))
    if (!monthLabels[firstWeek] && !monthLabels.slice(firstWeek + 1, firstWeek + 3).some(Boolean)) {
        monthLabels[firstWeek] = `${start.getMonth() + 1}월`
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
                    <span className="w-16">{mode === 'year' ? `${today.getFullYear()}년` : '최근 1년'}</span>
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
                        gridTemplateColumns: `16px repeat(${TOTAL_WEEKS}, ${CELL}px)`,
                        gridTemplateRows: `14px repeat(7, ${CELL}px)`,
                        gridAutoFlow: 'column',
                        width: `${16 + TOTAL_WEEKS * (CELL + GAP)}px`,
                    }}
                >
                    <span />
                    {WEEKDAYS.map((w, i) => <span key={w} className="self-center leading-none">{i % 2 === 1 ? w : ''}</span>)}
                    {weeks.map((week, wi) => [
                        <span key={`m${wi}`} className="leading-[14px] whitespace-nowrap overflow-visible">{monthLabels[wi]}</span>,
                        ...week.map(d => {
                            const key = toKey(d)
                            if (d < start || d > end) return <span key={key} className="w-full h-full" />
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
                                    className={`w-full h-full rounded-[3px] transition-colors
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

