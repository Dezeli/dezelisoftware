# back/apis/activity.py
# 잔디(기록 달력) 데이터. 날짜별로 그날 남긴 기록을 모아 돌려준다.
# 새 항목(운동, 독서 등)은 ACTIVITY_SOURCES 에 한 줄 추가하면 같은 API와 화면 부품으로 보여줄 수 있다.
# amount 는 그날 기록의 '양'(일기는 글자 수, 운동이라면 분, 독서라면 쪽 수 등). 화면에서 진하기를 정하는 데 쓴다.
from collections import defaultdict
from datetime import date
from ninja import Router
from ninja.errors import HttpError
from .auth import staff_auth
from .models import Diary
from .text import plain_text_length
from .schemas import ApiResponse, ActivitySchema

ACTIVITY_SOURCES = {
    'diary': {
        'label': '일기',
        'queryset': lambda: Diary.objects.all(),
        'date_field': 'created_at',
        'title_field': 'title',
        'amount_field': 'content',
        'amount': plain_text_length,
        'unit': '자',
    },
}

MAX_RANGE_DAYS = 400

router = Router(auth=staff_auth)

@router.get("/{kind}", response=ApiResponse[ActivitySchema])
def get_activity(request, kind: str, start: date, end: date):
    source = ACTIVITY_SOURCES.get(kind)
    if not source:
        raise HttpError(404, "없는 기록 항목입니다.")
    if end < start or (end - start).days > MAX_RANGE_DAYS:
        raise HttpError(400, f"기간은 {MAX_RANGE_DAYS}일 이내로 지정해 주세요.")

    date_field, title_field = source['date_field'], source['title_field']
    amount_field, amount_of = source.get('amount_field'), source.get('amount')
    fields = ['id', title_field, date_field] + ([amount_field] if amount_field else [])
    rows = source['queryset']().filter(**{
        f'{date_field}__date__gte': start,
        f'{date_field}__date__lte': end,
    }).order_by(date_field).values(*fields)

    days = defaultdict(list)
    for row in rows:
        amount = amount_of(row[amount_field]) if amount_of else 0
        days[row[date_field].date()].append({"id": row['id'], "title": row[title_field], "amount": amount})

    return {
        "success": True,
        "message": "기록 달력 조회 성공",
        "data": {
            "kind": kind,
            "label": source['label'],
            "unit": source.get('unit', ''),
            "days": [
                {"date": day, "count": len(items), "amount": sum(i['amount'] for i in items), "items": items}
                for day, items in sorted(days.items())
            ],
        }
    }
