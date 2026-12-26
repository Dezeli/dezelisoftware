# back/apis/schemas.py
from ninja import ModelSchema, Schema
from typing import List, Optional, Generic, TypeVar
from django.conf import settings
from datetime import datetime, date
from .models import Skill, Project, Post, Profile, Category, Diary

T = TypeVar('T')

class ApiResponse(Schema, Generic[T]):
    success: bool = True
    message: str
    data: Optional[T] = None

class PaginatedData(Schema, Generic[T]):
    items: List[T]
    count: int

class SkillSchema(ModelSchema):
    class Meta:
        model = Skill
        fields = ['id', 'name']

class CategorySchema(ModelSchema):
    class Meta:
        model = Category
        fields = ['id', 'name']

class ProfileSchema(ModelSchema):
    skills: List[SkillSchema]
    profile_image: Optional[str] = None
    logo_image: Optional[str] = None

    class Meta:
        model = Profile
        fields = ['name', 'slogan', 'introduction', 'contact_email']

    @staticmethod
    def resolve_skills(obj):
        return obj.skills.all()

    @staticmethod
    def resolve_profile_image(obj):
        if obj.profile_image:
            return f"{settings.SITE_URL}{obj.profile_image.url}"
        return None

    @staticmethod
    def resolve_logo_image(obj):
        if obj.logo_image:
            return f"{settings.SITE_URL}{obj.logo_image.url}"
        return None

class ProjectSchema(ModelSchema):
    tech_stacks: List[SkillSchema]
    thumbnail: Optional[str] = None

    class Meta:
        model = Project
        fields = ['id', 'title', 'description', 'github_url', 'is_public', 'order', 'start_date', 'end_date', 'created_at']

    @staticmethod
    def resolve_tech_stacks(obj):
        return obj.tech_stacks.all()

    @staticmethod
    def resolve_thumbnail(obj):
        if obj.thumbnail:
            return f"{settings.SITE_URL}{obj.thumbnail.url}"
        return None

class RelatedProjectSchema(Schema):
    id: int
    title: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    tech_stacks: List[SkillSchema]

class ProjectDetailSchema(ModelSchema):
    tech_stacks: List[SkillSchema]
    previous_projects: List[RelatedProjectSchema]
    next_projects: List[RelatedProjectSchema]
    thumbnail: Optional[str] = None

    class Meta:
        model = Project
        fields = ['id', 'title', 'description', 'github_url', 'is_public', 'order', 'start_date', 'end_date', 'created_at']

    @staticmethod
    def resolve_tech_stacks(obj):
        return obj.tech_stacks.all()

    @staticmethod
    def resolve_thumbnail(obj):
        if obj.thumbnail:
            return f"{settings.SITE_URL}{obj.thumbnail.url}"
        return None


class PostListSchema(ModelSchema):
    category: CategorySchema

    class Meta:
        model = Post
        fields = ['id', 'title', 'category', 'is_published', 'created_at']

class RelatedPostSchema(Schema):
    id: int
    title: str
    created_at: datetime
    category: CategorySchema

class PostDetailSchema(ModelSchema):
    category: CategorySchema
    previous_posts: List[RelatedPostSchema]
    next_posts: List[RelatedPostSchema]

    class Meta:
        model = Post
        fields = ['id', 'title', 'category', 'content', 'is_published', 'created_at']

class PostIn(Schema):
    title: str
    category_id: int
    content: str
    is_published: bool = False

class PostSavedSchema(Schema):
    id: int


class DiaryListSchema(ModelSchema):
    class Meta:
        model = Diary
        fields = ['id', 'title', 'created_at']

class RelatedDiarySchema(Schema):
    id: int
    title: str
    created_at: datetime

class DiaryDetailSchema(ModelSchema):
    previous_diaries: List[RelatedDiarySchema]
    next_diaries: List[RelatedDiarySchema]

    class Meta:
        model = Diary
        fields = ['id', 'title', 'content', 'created_at', 'updated_at']

class DiaryIn(Schema):
    title: str
    content: str


class LoginIn(Schema):
    username: str
    password: str

class MeSchema(Schema):
    username: str


class ProfileIn(Schema):
    name: str
    slogan: str
    introduction: str
    contact_email: str
    skill_ids: List[int] = []
    # 이미지 필드는 보낼 때만 바뀐다. 업로드 API가 돌려준 path, 지우려면 null
    profile_image: Optional[str] = None
    logo_image: Optional[str] = None

class ProjectIn(Schema):
    title: str
    description: str
    github_url: Optional[str] = None
    is_public: bool = False
    order: int = 0
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    tech_stack_ids: List[int] = []
    thumbnail: Optional[str] = None

class NameIn(Schema):
    name: str

class UploadSchema(Schema):
    path: str
    url: str


class ActivityItemSchema(Schema):
    id: int
    title: str
    amount: int = 0

class ActivityDaySchema(Schema):
    date: date
    count: int
    amount: int = 0
    items: List[ActivityItemSchema]

class ActivitySchema(Schema):
    kind: str
    label: str
    unit: str = ''
    days: List[ActivityDaySchema]
