import json
from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase, Client
from .models import Category, Post, Diary


class AuthTestMixin:
    def setUp(self):
        cache.clear()
        self.staff = User.objects.create_user('dezeli', password='pw-1234!', is_staff=True)
        self.normal = User.objects.create_user('guest', password='pw-1234!')
        self.client = Client(enforce_csrf_checks=True)

    def login(self, username='dezeli', password='pw-1234!'):
        self.client.get('/api/auth/csrf')
        return self.post('/api/auth/login', {'username': username, 'password': password})

    def csrf_headers(self):
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def post(self, url, data):
        return self.client.post(url, json.dumps(data), content_type='application/json', **self.csrf_headers())

    def put(self, url, data):
        return self.client.put(url, json.dumps(data), content_type='application/json', **self.csrf_headers())

    def delete(self, url):
        return self.client.delete(url, **self.csrf_headers())


class AuthApiTests(AuthTestMixin, TestCase):
    def test_login_success_and_me(self):
        self.assertEqual(self.login().status_code, 200)
        res = self.client.get('/api/auth/me')
        self.assertEqual(res.json()['data']['username'], 'dezeli')

    def test_login_wrong_password(self):
        res = self.login(password='wrong')
        self.assertEqual(res.status_code, 401)
        self.assertFalse(res.json()['success'])

    def test_non_staff_cannot_login(self):
        self.assertEqual(self.login(username='guest').status_code, 401)

    def test_login_is_throttled(self):
        for _ in range(5):
            self.login(password='wrong')
        self.assertEqual(self.login().status_code, 429)

    def test_me_requires_login(self):
        self.assertEqual(self.client.get('/api/auth/me').status_code, 401)

    def test_logout(self):
        self.login()
        self.assertEqual(self.post('/api/auth/logout', {}).status_code, 200)
        self.assertEqual(self.client.get('/api/auth/me').status_code, 401)


class DiaryApiTests(AuthTestMixin, TestCase):
    def test_diary_hidden_without_login(self):
        diary = Diary.objects.create(title='비밀', content='내용')
        self.assertEqual(self.client.get('/api/diaries').status_code, 401)
        res = self.client.get(f'/api/diaries/{diary.id}')
        self.assertEqual(res.status_code, 401)
        self.assertNotIn('내용', res.content.decode())

    def test_diary_crud(self):
        self.login()
        res = self.post('/api/diaries', {'title': '오늘', 'content': '맑음'})
        self.assertEqual(res.status_code, 200)
        diary_id = res.json()['data']['id']

        self.assertEqual(self.client.get('/api/diaries').json()['data']['count'], 1)

        self.put(f'/api/diaries/{diary_id}', {'title': '오늘', 'content': '흐림'})
        self.assertEqual(self.client.get(f'/api/diaries/{diary_id}').json()['data']['content'], '흐림')

        self.assertEqual(self.delete(f'/api/diaries/{diary_id}').status_code, 200)
        self.assertFalse(Diary.objects.exists())

    def test_write_requires_csrf(self):
        self.login()
        res = self.client.post('/api/diaries', json.dumps({'title': 't', 'content': 'c'}), content_type='application/json')
        self.assertEqual(res.status_code, 403)


class PostWriteApiTests(AuthTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.category = Category.objects.create(name='Dev Log')

    def payload(self, **kwargs):
        return {'title': '제목', 'category_id': self.category.id, 'content': '본문', 'is_published': True, **kwargs}

    def test_create_requires_login(self):
        self.client.get('/api/auth/csrf')
        self.assertEqual(self.post('/api/posts', self.payload()).status_code, 401)

    def test_create_update_delete(self):
        self.login()
        post_id = self.post('/api/posts', self.payload()).json()['data']['id']

        self.put(f'/api/posts/{post_id}', self.payload(title='새 제목'))
        self.assertEqual(Post.objects.get(id=post_id).title, '새 제목')

        self.delete(f'/api/posts/{post_id}')
        self.assertFalse(Post.objects.exists())

    def test_draft_visible_only_to_staff(self):
        draft = Post.objects.create(title='초안', category=self.category, content='c', is_published=False)
        self.assertEqual(self.client.get(f'/api/posts/{draft.id}').status_code, 404)
        self.assertEqual(self.client.get('/api/posts').json()['data']['count'], 0)

        self.login()
        self.assertEqual(self.client.get(f'/api/posts/{draft.id}').status_code, 200)
        self.assertEqual(self.client.get('/api/posts').json()['data']['count'], 1)
