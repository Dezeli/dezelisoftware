# back/apis/text.py
import re

_PATTERNS = [
    (re.compile(r'```[^\n]*\n'), ''),              # 코드 블록 여는 줄(언어 표시)
    (re.compile(r'```'), ''),
    (re.compile(r'!\[[^\]]*\]\([^)]*\)'), ''),      # 이미지
    (re.compile(r'<img[^>]*>', re.I), ''),
    (re.compile(r'\[([^\]]*)\]\([^)]*\)'), r'\1'),  # 링크는 글자만 남긴다
    (re.compile(r'<[^>]+>'), ''),                   # 서식용 HTML 태그
    (re.compile(r'^\s{0,3}#{1,6}\s+', re.M), ''),   # 제목 기호
    (re.compile(r'^\s*>\s?', re.M), ''),            # 인용 기호
    (re.compile(r'^\s*(?:[-*+]|\d+\.)\s+', re.M), ''),  # 목록 기호
    (re.compile(r'^\s*(?:---+|\*\*\*+)\s*$', re.M), ''),  # 구분선
    (re.compile(r'^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$', re.M), ''),  # 표 구분 줄
    (re.compile(r'\\([\\`*_{}\[\]()#+\-.!~>|])'), r'\1'),  # 이스케이프
    (re.compile(r'(\*\*|__|~~|\*|_|`)'), ''),       # 강조 기호
    (re.compile(r'\|'), ' '),
]


def plain_text_length(markdown):
    """편집기 글자 수(공백 포함, 줄바꿈·서식 기호 제외)와 같은 기준으로 센다."""
    text = markdown or ''
    for pattern, repl in _PATTERNS:
        text = pattern.sub(repl, text)
    return len(text.replace('\r', '').replace('\n', ''))
