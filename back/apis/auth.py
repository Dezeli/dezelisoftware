# back/apis/auth.py
from ninja import Router
from ninja.errors import HttpError
from ninja.security import SessionAuth
from ninja.throttling import AnonRateThrottle
from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from .schemas import ApiResponse, LoginIn, MeSchema


class StaffSessionAuth(SessionAuth):
    """로그인한 관리자(staff)만 통과시키는 세션 인증"""

    def authenticate(self, request, key):
        if request.user.is_authenticated and request.user.is_staff:
            return request.user
        return None


staff_auth = StaffSessionAuth()

router = Router()

@router.get("/csrf", response=ApiResponse[str])
def get_csrf(request):
    return {
        "success": True,
        "message": "CSRF 토큰 발급 성공",
        "data": get_token(request)
    }

@router.post("/login", response=ApiResponse[MeSchema], throttle=[AnonRateThrottle('5/m')])
def login_view(request, payload: LoginIn):
    user = authenticate(request, username=payload.username, password=payload.password)
    if user is None or not user.is_staff:
        raise HttpError(401, "아이디 또는 비밀번호가 올바르지 않습니다.")

    login(request, user)
    return {
        "success": True,
        "message": "로그인 성공",
        "data": user
    }

@router.post("/logout", response=ApiResponse[None], auth=staff_auth)
def logout_view(request):
    logout(request)
    return {
        "success": True,
        "message": "로그아웃 성공",
        "data": None
    }

@router.get("/me", response=ApiResponse[MeSchema], auth=staff_auth)
def get_me(request):
    return {
        "success": True,
        "message": "로그인 사용자 조회 성공",
        "data": request.auth
    }
