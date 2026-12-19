// front/src/editor/extensions.js
// 저장 형식은 마크다운이다. 마크다운에 없는 서식(글자 색, 정렬, 이미지 크기)만 최소한의 HTML로 남긴다.
//   글자 색: <span data-color="green">…</span>
//   정렬:    <p align="center">…</p>, <h2 align="center">…</h2>
//   이미지:  <img src="…" alt="…" width="320">
import { Extension, Mark, generateHTML, mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Paragraph from '@tiptap/extension-paragraph'
import Heading from '@tiptap/extension-heading'
import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import { Markdown } from '@tiptap/markdown'
import { TEXT_COLOR_VALUES, ALIGN_VALUES } from './palette'

const escapeAttr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// 정렬된 문단/제목은 마크다운으로 표현할 수 없으므로 HTML 블록으로 저장한다
const renderAlignedBlock = (node) => {
    const html = generateHTML({ type: 'doc', content: [node] }, editorExtensions)
    return html
}

const TextColor = Mark.create({
    name: 'textColor',

    addAttributes() {
        return {
            color: {
                default: null,
                parseHTML: (el) => {
                    const value = el.getAttribute('data-color')
                    return TEXT_COLOR_VALUES.includes(value) ? value : null
                },
                renderHTML: (attrs) => ({ 'data-color': attrs.color }),
            },
        }
    },

    parseHTML() {
        return [{ tag: 'span[data-color]' }]
    },

    renderHTML({ HTMLAttributes }) {
        return ['span', mergeAttributes(HTMLAttributes), 0]
    },

    renderMarkdown(node, helpers) {
        return `<span data-color="${escapeAttr(node.attrs?.color)}">${helpers.renderChildren(node)}</span>`
    },

    // <span data-color="…"> 안쪽을 HTML이 아닌 마크다운으로 읽어서 굵게·기울임 등이 유지되게 한다
    markdownTokenizer: {
        name: 'textColor',
        level: 'inline',
        start(src) {
            return src.indexOf('<span data-color=')
        },
        tokenize(src, _tokens, lexer) {
            const open = /^<span data-color="([a-z]+)">/.exec(src)
            if (!open || !TEXT_COLOR_VALUES.includes(open[1])) return undefined
            const close = src.indexOf('</span>', open[0].length)
            if (close === -1) return undefined
            const text = src.slice(open[0].length, close)
            if (!text) return undefined
            return {
                type: 'textColor',
                raw: src.slice(0, close + '</span>'.length),
                text,
                color: open[1],
                tokens: lexer.inlineTokens(text),
            }
        },
    },

    parseMarkdown(token, helpers) {
        return helpers.applyMark('textColor', helpers.parseInline(token.tokens || []), { color: token.color })
    },

    addCommands() {
        return {
            setTextColor: (color) => ({ commands }) => commands.setMark(this.name, { color }),
            unsetTextColor: () => ({ commands }) => commands.unsetMark(this.name),
        }
    },
})

const TextAlign = Extension.create({
    name: 'textAlign',

    addGlobalAttributes() {
        return [{
            types: ['paragraph', 'heading'],
            attributes: {
                textAlign: {
                    default: null,
                    parseHTML: (el) => {
                        const value = el.getAttribute('align') || el.style.textAlign
                        return ALIGN_VALUES.includes(value) && value !== 'left' ? value : null
                    },
                    renderHTML: (attrs) => (attrs.textAlign ? { align: attrs.textAlign } : {}),
                },
            },
        }]
    },

    addCommands() {
        return {
            setTextAlign: (value) => ({ commands }) => {
                const align = value === 'left' ? null : value
                return ['paragraph', 'heading'].map(type => commands.updateAttributes(type, { textAlign: align })).some(Boolean)
            },
        }
    },
})

const AlignableParagraph = Paragraph.extend({
    renderMarkdown(node, helpers, ctx) {
        if (node.attrs?.textAlign) return renderAlignedBlock(node)
        return this.parent(node, helpers, ctx)
    },
})

const AlignableHeading = Heading.extend({
    renderMarkdown(node, helpers, ctx) {
        if (node.attrs?.textAlign) return renderAlignedBlock(node)
        return this.parent(node, helpers, ctx)
    },
})

const SizedImage = Image.extend({
    addAttributes() {
        return {
            ...this.parent(),
            // 너비만 저장하고 높이는 비율에 맡긴다
            height: { default: null, renderHTML: () => ({}) },
        }
    },

    renderMarkdown(node, helpers, ctx) {
        const { src, alt, width } = node.attrs || {}
        if (!width) return this.parent(node, helpers, ctx)
        return `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt || '')}" width="${Math.round(width)}">`
    },
}).configure({
    resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 80 },
})

export const editorExtensions = [
    StarterKit.configure({
        paragraph: false,
        heading: false,
        link: { openOnClick: false, autolink: true },
    }),
    AlignableParagraph,
    AlignableHeading.configure({ levels: [1, 2, 3, 4] }),
    TextColor,
    TextAlign,
    SizedImage,
    TableKit.configure({ table: { resizable: false } }),
    Markdown,
]
