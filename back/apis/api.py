# back/apis/api.py
import os
import uuid
from datetime import date
from ninja import Router, File
from ninja.errors import HttpError
from ninja.files import UploadedFile
from typing import Optional, List
from PIL import Image, UnidentifiedImageError
from django.conf import settings
from django.core.files.storage import default_storage
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from django.core.paginator import Paginator
from .models import Project, Post, Profile, Skill, Category
from .schemas import ProjectSchema, ProjectDetailSchema, PostListSchema, PostDetailSchema, ProfileSchema, ApiResponse, PaginatedData, SkillSchema, CategorySchema, PostIn, PostSavedSchema, ProfileIn, ProjectIn, NameIn, UploadSchema
from .auth import staff_auth

router = Router()

@router.get("/profile", response=ApiResponse[ProfileSchema])
def get_profile(request):
    profile = Profile.objects.first()
    return {
        "success": True,
        "message": "프로필 조회 성공",
        "data": profile
    }

@router.put("/profile", response=ApiResponse[ProfileSchema], auth=staff_auth)
def update_profile(request, payload: ProfileIn):
    profile = Profile.objects.first() or Profile()
    data = payload.dict(exclude_unset=True)
    skill_ids = data.pop('skill_ids', None)
    for field in ('profile_image', 'logo_image'):
        if field in data:
            setattr(profile, field, data.pop(field) or None)
    for attr, value in data.items():
        setattr(profile, attr, value)
    profile.save()
    if skill_ids is not None:
        profile.skills.set(Skill.objects.filter(id__in=skill_ids))
    return {
        "success": True,
        "message": "프로필 수정 성공",
        "data": profile
    }

@router.get("/projects", response=ApiResponse[PaginatedData[ProjectSchema]])
def list_projects(request, skill: Optional[str] = None, page: int = 1):
    qs = Project.objects.prefetch_related('tech_stacks')
    if not request.user.is_staff:
        qs = qs.filter(is_public=True)
    
    if skill:
        qs = qs.filter(tech_stacks__name__iexact=skill)
    
    paginator = Paginator(qs, 9)
    page_obj = paginator.get_page(page)
    
    return {
        "success": True,
        "message": "프로젝트 목록 조회 성공",
        "data": {
            "items": list(page_obj.object_list),
            "count": paginator.count
        }
    }

@router.get("/projects/{project_id}", response=ApiResponse[ProjectDetailSchema])
def get_project_detail(request, project_id: int):
    project_qs = Project.objects.all()
    if not request.user.is_staff:
        project_qs = project_qs.filter(is_public=True)
    project = get_object_or_404(project_qs, id=project_id)
    prev_projects = Project.objects.filter(
        is_public=True
    ).exclude(id=project.id).filter(
        order__lte=project.order
    ).order_by('-order', 'created_at')[:2]
    
    next_projects = Project.objects.filter(
        is_public=True
    ).exclude(id=project.id).filter(
        order__gte=project.order
    ).order_by('order', '-created_at')[:2]

    project.previous_projects = list(prev_projects)
    project.next_projects = list(next_projects)
    
    return {
        "success": True,
        "message": "프로젝트 상세 조회 성공",
        "data": project
    }

def _save_project(project, payload):
    data = payload.dict(exclude_unset=True)
    tech_stack_ids = data.pop('tech_stack_ids', None)
    if 'thumbnail' in data:
        project.thumbnail = data.pop('thumbnail') or None
    for attr, value in data.items():
        setattr(project, attr, value)
    project.save()
    if tech_stack_ids is not None:
        project.tech_stacks.set(Skill.objects.filter(id__in=tech_stack_ids))
    return project

@router.post("/projects", response=ApiResponse[PostSavedSchema], auth=staff_auth)
def create_project(request, payload: ProjectIn):
    return {
        "success": True,
        "message": "프로젝트 작성 성공",
        "data": _save_project(Project(), payload)
    }

@router.put("/projects/{project_id}", response=ApiResponse[PostSavedSchema], auth=staff_auth)
def update_project(request, project_id: int, payload: ProjectIn):
    project = get_object_or_404(Project, id=project_id)
    return {
        "success": True,
        "message": "프로젝트 수정 성공",
        "data": _save_project(project, payload)
    }

@router.delete("/projects/{project_id}", response=ApiResponse[None], auth=staff_auth)
def delete_project(request, project_id: int):
    get_object_or_404(Project, id=project_id).delete()
    return {
        "success": True,
        "message": "프로젝트 삭제 성공",
        "data": None
    }

@router.get("/posts", response=ApiResponse[PaginatedData[PostListSchema]])
def list_posts(request, category: Optional[str] = None, page: int = 1):
    qs = Post.objects.select_related('category')
    if not request.user.is_staff:
        qs = qs.filter(is_published=True)
    if category:
        qs = qs.filter(category__name__iexact=category)
        
    paginator = Paginator(qs, 9)
    page_obj = paginator.get_page(page)
    
    return {
        "success": True,
        "message": "포스트 목록 조회 성공",
        "data": {
            "items": list(page_obj.object_list),
            "count": paginator.count
        }
    }

@router.get("/posts/{post_id}", response=ApiResponse[PostDetailSchema])
def get_post_detail(request, post_id: int):
    post_qs = Post.objects.select_related('category')
    if not request.user.is_staff:
        post_qs = post_qs.filter(is_published=True)
    post = get_object_or_404(post_qs, id=post_id)
    related_qs = Post.objects.filter(is_published=True).select_related('category')

    post.previous_posts = list(related_qs.filter(
        created_at__lt=post.created_at
    ).order_by('-created_at')[:2])
    
    post.next_posts = list(related_qs.filter(
        created_at__gt=post.created_at
    ).order_by('created_at')[:2])
    
    return {
        "success": True,
        "message": "포스트 상세 조회 성공",
        "data": post
    }


@router.post("/posts", response=ApiResponse[PostSavedSchema], auth=staff_auth)
def create_post(request, payload: PostIn):
    category = get_object_or_404(Category, id=payload.category_id)
    post = Post.objects.create(
        title=payload.title,
        category=category,
        content=payload.content,
        is_published=payload.is_published,
    )
    return {
        "success": True,
        "message": "포스트 작성 성공",
        "data": post
    }

@router.put("/posts/{post_id}", response=ApiResponse[PostSavedSchema], auth=staff_auth)
def update_post(request, post_id: int, payload: PostIn):
    post = get_object_or_404(Post, id=post_id)
    post.title = payload.title
    post.category = get_object_or_404(Category, id=payload.category_id)
    post.content = payload.content
    post.is_published = payload.is_published
    post.save()
    return {
        "success": True,
        "message": "포스트 수정 성공",
        "data": post
    }

@router.delete("/posts/{post_id}", response=ApiResponse[None], auth=staff_auth)
def delete_post(request, post_id: int):
    get_object_or_404(Post, id=post_id).delete()
    return {
        "success": True,
        "message": "포스트 삭제 성공",
        "data": None
    }


@router.get("/skills", response=ApiResponse[List[SkillSchema]])
def list_skills(request):
    skills = Skill.objects.all()
    return {
        "success": True,
        "message": "기술 스택 목록 조회 성공",
        "data": list(skills)
    }

@router.get("/categories", response=ApiResponse[List[CategorySchema]])
def list_categories(request):
    categories = Category.objects.all()
    return {
        "success": True,
        "message": "카테고리 목록 조회 성공",
        "data": list(categories)
    }

@router.post("/skills", response=ApiResponse[SkillSchema], auth=staff_auth)
def create_skill(request, payload: NameIn):
    name = payload.name.strip()
    if not name or Skill.objects.filter(name__iexact=name).exists():
        raise HttpError(400, "이미 있거나 비어 있는 이름입니다.")
    return {
        "success": True,
        "message": "기술 스택 추가 성공",
        "data": Skill.objects.create(name=name)
    }

@router.put("/skills/{skill_id}", response=ApiResponse[SkillSchema], auth=staff_auth)
def update_skill(request, skill_id: int, payload: NameIn):
    skill = get_object_or_404(Skill, id=skill_id)
    name = payload.name.strip()
    if not name or Skill.objects.filter(name__iexact=name).exclude(id=skill_id).exists():
        raise HttpError(400, "이미 있거나 비어 있는 이름입니다.")
    skill.name = name
    skill.save()
    return {
        "success": True,
        "message": "기술 스택 수정 성공",
        "data": skill
    }

@router.delete("/skills/{skill_id}", response=ApiResponse[None], auth=staff_auth)
def delete_skill(request, skill_id: int):
    get_object_or_404(Skill, id=skill_id).delete()
    return {
        "success": True,
        "message": "기술 스택 삭제 성공",
        "data": None
    }

@router.post("/categories", response=ApiResponse[CategorySchema], auth=staff_auth)
def create_category(request, payload: NameIn):
    name = payload.name.strip()
    if not name or Category.objects.filter(name__iexact=name).exists():
        raise HttpError(400, "이미 있거나 비어 있는 이름입니다.")
    return {
        "success": True,
        "message": "카테고리 추가 성공",
        "data": Category.objects.create(name=name)
    }

@router.put("/categories/{category_id}", response=ApiResponse[CategorySchema], auth=staff_auth)
def update_category(request, category_id: int, payload: NameIn):
    category = get_object_or_404(Category, id=category_id)
    name = payload.name.strip()
    if not name or Category.objects.filter(name__iexact=name).exclude(id=category_id).exists():
        raise HttpError(400, "이미 있거나 비어 있는 이름입니다.")
    category.name = name
    category.save()
    return {
        "success": True,
        "message": "카테고리 수정 성공",
        "data": category
    }

@router.delete("/categories/{category_id}", response=ApiResponse[None], auth=staff_auth)
def delete_category(request, category_id: int):
    category = get_object_or_404(Category, id=category_id)
    try:
        category.delete()
    except ProtectedError:
        raise HttpError(400, "글이 남아 있는 카테고리는 삭제할 수 없습니다.")
    return {
        "success": True,
        "message": "카테고리 삭제 성공",
        "data": None
    }


MAX_UPLOAD_SIZE = 10 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {'JPEG': 'jpg', 'PNG': 'png', 'GIF': 'gif', 'WEBP': 'webp'}

@router.post("/uploads", response=ApiResponse[UploadSchema], auth=staff_auth)
def upload_image(request, file: UploadedFile = File(...)):
    if file.size > MAX_UPLOAD_SIZE:
        raise HttpError(400, "10MB 이하 이미지만 올릴 수 있습니다.")
    # 확장자 대신 실제 내용으로 이미지인지 판별한다 (SVG/HTML 업로드 차단)
    try:
        image = Image.open(file)
        image.verify()
        ext = ALLOWED_IMAGE_FORMATS[image.format]
    except (UnidentifiedImageError, KeyError, OSError):
        raise HttpError(400, "JPG, PNG, GIF, WEBP 이미지만 올릴 수 있습니다.")

    file.seek(0)
    today = date.today()
    path = default_storage.save(os.path.join('uploads', f"{today:%Y}", f"{today:%m}", f"{uuid.uuid4()}.{ext}"), file)
    return {
        "success": True,
        "message": "이미지 업로드 성공",
        "data": {"path": path, "url": f"{settings.MEDIA_URL}{path}"}
    }
