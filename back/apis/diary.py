# back/apis/diary.py
from ninja import Router
from django.shortcuts import get_object_or_404
from django.core.paginator import Paginator
from .auth import staff_auth
from .models import Diary
from .schemas import ApiResponse, PaginatedData, DiaryListSchema, DiaryDetailSchema, DiaryIn

router = Router(auth=staff_auth)

@router.get("", response=ApiResponse[PaginatedData[DiaryListSchema]])
def list_diaries(request, page: int = 1):
    paginator = Paginator(Diary.objects.all(), 9)
    page_obj = paginator.get_page(page)

    return {
        "success": True,
        "message": "일기 목록 조회 성공",
        "data": {
            "items": list(page_obj.object_list),
            "count": paginator.count
        }
    }

@router.get("/{diary_id}", response=ApiResponse[DiaryDetailSchema])
def get_diary_detail(request, diary_id: int):
    diary = get_object_or_404(Diary, id=diary_id)

    diary.previous_diaries = list(Diary.objects.filter(
        created_at__lt=diary.created_at
    ).order_by('-created_at')[:2])

    diary.next_diaries = list(Diary.objects.filter(
        created_at__gt=diary.created_at
    ).order_by('created_at')[:2])

    return {
        "success": True,
        "message": "일기 상세 조회 성공",
        "data": diary
    }

@router.post("", response=ApiResponse[DiaryListSchema])
def create_diary(request, payload: DiaryIn):
    diary = Diary.objects.create(**payload.dict())
    return {
        "success": True,
        "message": "일기 작성 성공",
        "data": diary
    }

@router.put("/{diary_id}", response=ApiResponse[DiaryListSchema])
def update_diary(request, diary_id: int, payload: DiaryIn):
    diary = get_object_or_404(Diary, id=diary_id)
    for attr, value in payload.dict().items():
        setattr(diary, attr, value)
    diary.save()
    return {
        "success": True,
        "message": "일기 수정 성공",
        "data": diary
    }

@router.delete("/{diary_id}", response=ApiResponse[None])
def delete_diary(request, diary_id: int):
    get_object_or_404(Diary, id=diary_id).delete()
    return {
        "success": True,
        "message": "일기 삭제 성공",
        "data": None
    }
