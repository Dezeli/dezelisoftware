// front/src/components/RichEditor.jsx
import { useState, useRef, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import { editorExtensions } from '../editor/extensions'
import { TEXT_COLORS } from '../editor/palette'
import { uploadImage } from '../api/upload'

// 보이는 그대로 쓰는 편집기. 값은 마크다운 문자열로 주고받는다.
// '원본'을 켜면 마크다운을 직접 고칠 수 있다.
export default function RichEditor({ value, onChange, label, aside, showCount = false, minHeight = 'min-h-[60vh]' }) {
    const [source, setSource] = useState(false)
    const [uploading, setUploading] = useState(0)
    const [error, setError] = useState('')
    const lastEmitted = useRef(value)
    const fileInputRef = useRef(null)
    const textareaRef = useRef(null)

    const upload = async (files, insert) => {
        const images = [...files].filter(f => f.type.startsWith('image/'))
        if (images.length === 0) return false
        setError('')
        for (const file of images) {
            setUploading(n => n + 1)
            try {
                const { url } = await uploadImage(file)
                insert(url)
            } catch (err) {
                setError(err?.message || '이미지 업로드에 실패했습니다.')
            } finally {
                setUploading(n => n - 1)
            }
        }
        return true
    }

    const editor = useEditor({
        extensions: editorExtensions,
        content: value,
        contentType: 'markdown',
        shouldRerenderOnTransaction: true,
        editorProps: {
            attributes: {
                class: `markdown-body rich-editor ${minHeight} p-6 outline-none`,
                spellcheck: 'false',
            },
            handlePaste: (view, event) => {
                const files = event.clipboardData?.files
                if (!files || files.length === 0) return false
                event.preventDefault()
                upload(files, (url) => editorRef.current?.chain().focus().setImage({ src: url }).run())
                return true
            },
            handleDrop: (view, event, slice, moved) => {
                const files = event.dataTransfer?.files
                if (moved || !files || files.length === 0) return false
                event.preventDefault()
                const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
                upload(files, (url) => {
                    const chain = editorRef.current?.chain().focus()
                    if (pos != null) chain.insertContentAt(pos, { type: 'image', attrs: { src: url } }).run()
                    else chain.setImage({ src: url }).run()
                })
                return true
            },
        },
        onUpdate: ({ editor }) => {
            // 편집기가 끝에 빈 문단을 붙이므로, 저장할 때마다 빈 줄이 쌓이지 않게 끝 공백을 지운다
            const markdown = editor.getMarkdown().replace(/\s+$/, '')
            lastEmitted.current = markdown
            onChange(markdown)
        },
    })

    const editorRef = useRef(editor)
    useEffect(() => {
        editorRef.current = editor
    })

    // 바깥에서 값이 바뀐 경우(임시 저장 되돌리기, 원본 모드 편집)에만 내용을 다시 넣는다
    useEffect(() => {
        if (!editor || value === lastEmitted.current) return
        lastEmitted.current = value
        editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
    }, [editor, value])

    const insertIntoSource = (text) => {
        const el = textareaRef.current
        const current = lastEmitted.current
        const start = el ? el.selectionStart : current.length
        const end = el ? el.selectionEnd : current.length
        const next = current.slice(0, start) + text + current.slice(end)
        lastEmitted.current = next
        onChange(next)
        editor?.commands.setContent(next, { contentType: 'markdown', emitUpdate: false })
    }

    const handleSourceChange = (text) => {
        lastEmitted.current = text
        onChange(text)
        editor?.commands.setContent(text, { contentType: 'markdown', emitUpdate: false })
    }

    const handleSourceFiles = (e, files) => {
        if (!files || files.length === 0) return
        e.preventDefault()
        upload(files, (url) => insertIntoSource(`![](${url})\n`))
    }

    if (!editor) return null

    // 서식·이미지를 뺀 실제 글자만 센다. 줄바꿈은 세지 않는다
    const text = showCount ? editor.getText({ blockSeparator: '\n' }).replace(/\n/g, '') : ''
    const withSpaces = Array.from(text).length
    const withoutSpaces = Array.from(text.replace(/\s/g, '')).length

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 font-['NanumBarunPen']">
                {label ? <span className="text-sm font-bold text-zinc-400">{label}</span> : <span />}
                <div className="flex items-center gap-4 text-xs font-['Pretendard']">
                    {showCount && (
                        <span className="text-zinc-400 tabular-nums">
                            {withSpaces.toLocaleString()}자 <span className="text-zinc-600">· 공백 제외 {withoutSpaces.toLocaleString()}자</span>
                        </span>
                    )}
                    {uploading > 0 && <span className="text-cyan-400">이미지 올리는 중…</span>}
                    {error && <span className="text-red-400">{error}</span>}
                    {aside}
                </div>
            </div>

            <div className="border-2 border-zinc-800 focus-within:border-zinc-700 rounded-2xl bg-zinc-900/60 transition-colors">
                <Toolbar
                    editor={editor}
                    source={source}
                    onToggleSource={() => setSource(!source)}
                    onPickImage={() => fileInputRef.current?.click()}
                />

                {source ? (
                    <textarea
                        ref={textareaRef}
                        value={value}
                        onChange={(e) => handleSourceChange(e.target.value)}
                        onPaste={(e) => handleSourceFiles(e, e.clipboardData.files)}
                        onDrop={(e) => handleSourceFiles(e, e.dataTransfer.files)}
                        autoComplete="off"
                        spellCheck={false}
                        aria-label={`${label || '본문'} 원본`}
                        className={`block w-full ${minHeight} p-6 bg-transparent outline-none text-base leading-relaxed text-zinc-200 font-mono resize-y`}
                    />
                ) : (
                    <EditorContent editor={editor} aria-label={label || '본문'} />
                )}
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                    const files = e.target.files
                    upload(files, (url) => source
                        ? insertIntoSource(`![](${url})\n`)
                        : editor.chain().focus().setImage({ src: url }).run())
                    e.target.value = ''
                }}
            />
        </div>
    )
}

function ToolButton({ active, disabled, onClick, label, children, className = '' }) {
    return (
        <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            aria-pressed={active}
            className={`min-w-8 h-8 px-2 rounded-lg text-sm transition-colors disabled:opacity-30
                ${active ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'} ${className}`}
        >
            {children}
        </button>
    )
}

const Divider = () => <span className="w-px h-5 bg-zinc-700/60 mx-1" />

function Toolbar({ editor, source, onToggleSource, onPickImage }) {
    const [panel, setPanel] = useState(null) // 'color' | 'link' | null
    const [href, setHref] = useState('')
    const chain = () => editor.chain().focus()
    const off = source

    const block = editor.isActive('heading', { level: 2 }) ? 'h2'
        : editor.isActive('heading', { level: 3 }) ? 'h3'
        : editor.isActive('heading', { level: 1 }) ? 'h1'
        : 'p'
    const currentColor = TEXT_COLORS.find(c => editor.isActive('textColor', { color: c.value }))
    const align = editor.getAttributes(editor.isActive('heading') ? 'heading' : 'paragraph').textAlign || 'left'
    const inTable = editor.isActive('table')
    const inCodeBlock = editor.isActive('codeBlock')

    const openLink = () => {
        setHref(editor.getAttributes('link').href || '')
        setPanel(panel === 'link' ? null : 'link')
    }

    const applyLink = () => {
        const url = href.trim()
        if (url) chain().extendMarkRange('link').setLink({ href: url }).run()
        else chain().extendMarkRange('link').unsetLink().run()
        setPanel(null)
    }

    return (
        <div className="sticky top-[69px] z-10 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur rounded-t-2xl font-['Pretendard']">
            <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5">
                {[['p', '본문'], ['h2', '제목'], ['h3', '소제목']].map(([key, text]) => (
                    <ToolButton
                        key={key}
                        label={text}
                        active={!off && block === key}
                        disabled={off}
                        onClick={() => key === 'p' ? chain().setParagraph().run() : chain().setHeading({ level: Number(key[1]) }).run()}
                        className="font-['NanumBarunPen'] font-bold"
                    >
                        {text}
                    </ToolButton>
                ))}
                <Divider />
                <ToolButton label="굵게" active={editor.isActive('bold')} disabled={off} onClick={() => chain().toggleBold().run()} className="font-bold">B</ToolButton>
                <ToolButton label="기울임" active={editor.isActive('italic')} disabled={off} onClick={() => chain().toggleItalic().run()} className="italic">I</ToolButton>
                <ToolButton label="밑줄" active={editor.isActive('underline')} disabled={off} onClick={() => chain().toggleUnderline().run()} className="underline">U</ToolButton>
                <ToolButton label="취소선" active={editor.isActive('strike')} disabled={off} onClick={() => chain().toggleStrike().run()} className="line-through">S</ToolButton>
                <ToolButton label="글자 색" active={panel === 'color' || Boolean(currentColor)} disabled={off} onClick={() => setPanel(panel === 'color' ? null : 'color')}>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full border border-zinc-500" style={currentColor ? { background: currentColor.hex, borderColor: currentColor.hex } : undefined} />
                        {currentColor ? currentColor.label : '색'}
                    </span>
                </ToolButton>
                <Divider />
                {[['left', '왼쪽 정렬', '⇤'], ['center', '가운데 정렬', '↔'], ['right', '오른쪽 정렬', '⇥']].map(([key, text, icon]) => (
                    <ToolButton key={key} label={text} active={!off && align === key} disabled={off} onClick={() => chain().setTextAlign(key).run()}>
                        {icon}
                    </ToolButton>
                ))}
                <Divider />
                <ToolButton label="글머리 목록" active={editor.isActive('bulletList')} disabled={off} onClick={() => chain().toggleBulletList().run()}>•</ToolButton>
                <ToolButton label="번호 목록" active={editor.isActive('orderedList')} disabled={off} onClick={() => chain().toggleOrderedList().run()}>1.</ToolButton>
                <ToolButton label="인용" active={editor.isActive('blockquote')} disabled={off} onClick={() => chain().toggleBlockquote().run()}>“</ToolButton>
                <ToolButton label="인라인 코드" active={editor.isActive('code')} disabled={off} onClick={() => chain().toggleCode().run()} className="font-mono">{'<>'}</ToolButton>
                <ToolButton label="코드 블록" active={inCodeBlock} disabled={off} onClick={() => chain().toggleCodeBlock().run()} className="font-mono">{'{ }'}</ToolButton>
                <ToolButton label="구분선" disabled={off} onClick={() => chain().setHorizontalRule().run()}>―</ToolButton>
                <Divider />
                <ToolButton label="링크" active={panel === 'link' || editor.isActive('link')} disabled={off} onClick={openLink}>링크</ToolButton>
                <ToolButton label="이미지" onClick={onPickImage}>이미지</ToolButton>
                <ToolButton label="표" active={inTable} disabled={off || inTable} onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>표</ToolButton>
                <div className="flex-1" />
                <ToolButton label="원본 마크다운" active={source} onClick={() => { setPanel(null); onToggleSource() }} className="font-mono text-xs">MD</ToolButton>
            </div>

            {!off && panel === 'color' && (
                <div className="flex flex-wrap items-center gap-1 px-2 pb-2">
                    {TEXT_COLORS.map(c => (
                        <ToolButton
                            key={c.value}
                            label={c.label}
                            active={currentColor?.value === c.value}
                            onClick={() => { chain().setTextColor(c.value).run(); setPanel(null) }}
                        >
                            <span className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.hex }} />
                                <span style={{ color: c.hex }}>{c.label}</span>
                            </span>
                        </ToolButton>
                    ))}
                    <ToolButton label="기본 색" active={!currentColor} onClick={() => { chain().unsetTextColor().run(); setPanel(null) }}>기본</ToolButton>
                </div>
            )}

            {!off && panel === 'link' && (
                <div className="flex items-center gap-2 px-3 pb-2">
                    <input
                        autoFocus
                        value={href}
                        onChange={(e) => setHref(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') { e.preventDefault(); applyLink() }
                            if (e.key === 'Escape') setPanel(null)
                        }}
                        autoComplete="off"
                        aria-label="링크 주소"
                        className="flex-1 px-3 py-1.5 bg-zinc-950 border border-zinc-700 focus:border-emerald-500/60 outline-none rounded-lg text-sm text-zinc-100"
                    />
                    <ToolButton label="링크 적용" onClick={applyLink}>적용</ToolButton>
                </div>
            )}

            {!off && inTable && (
                <div className="flex flex-wrap items-center gap-0.5 px-2 pb-2 text-xs">
                    <span className="px-2 text-zinc-500">표</span>
                    <ToolButton label="위에 행 추가" onClick={() => chain().addRowBefore().run()}>↑행</ToolButton>
                    <ToolButton label="아래에 행 추가" onClick={() => chain().addRowAfter().run()}>↓행</ToolButton>
                    <ToolButton label="왼쪽에 열 추가" onClick={() => chain().addColumnBefore().run()}>←열</ToolButton>
                    <ToolButton label="오른쪽에 열 추가" onClick={() => chain().addColumnAfter().run()}>→열</ToolButton>
                    <Divider />
                    <ToolButton label="행 삭제" onClick={() => chain().deleteRow().run()}>행 삭제</ToolButton>
                    <ToolButton label="열 삭제" onClick={() => chain().deleteColumn().run()}>열 삭제</ToolButton>
                    <ToolButton label="표 삭제" onClick={() => chain().deleteTable().run()} className="hover:!text-red-400">표 삭제</ToolButton>
                </div>
            )}

            {!off && inCodeBlock && (
                <div className="flex items-center gap-2 px-3 pb-2 text-xs">
                    <span className="text-zinc-500">언어</span>
                    <input
                        value={editor.getAttributes('codeBlock').language || ''}
                        onChange={(e) => editor.chain().updateAttributes('codeBlock', { language: e.target.value.trim() || null }).run()}
                        autoComplete="off"
                        aria-label="코드 언어"
                        className="w-32 px-2 py-1 bg-zinc-950 border border-zinc-700 focus:border-emerald-500/60 outline-none rounded-md font-mono text-zinc-100"
                    />
                </div>
            )}
        </div>
    )
}
