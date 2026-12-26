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


class ManageApiTests(AuthTestMixin, TestCase):
    def setUp(self):
        super().setUp()
        from .models import Profile, Skill, Project
        self.skill = Skill.objects.create(name='Django')
        self.profile = Profile.objects.create(name='old', slogan='s', introduction='i', contact_email='a@a.a')
        self.hidden = Project.objects.create(title='숨김', description='d', is_public=False)

    def test_manage_requires_login(self):
        self.client.get('/api/auth/csrf')
        self.assertEqual(self.put('/api/profile', {'name': 'x', 'slogan': 's', 'introduction': 'i', 'contact_email': 'a@a.a'}).status_code, 401)
        self.assertEqual(self.post('/api/skills', {'name': 'X'}).status_code, 401)
        self.assertEqual(self.client.get(f'/api/projects/{self.hidden.id}').status_code, 404)

    def test_update_profile_keeps_unsent_images(self):
        self.profile.profile_image = 'profile/a.png'
        self.profile.save()
        self.login()
        res = self.put('/api/profile', {'name': '새 이름', 'slogan': 's', 'introduction': 'i', 'contact_email': 'a@a.a', 'skill_ids': [self.skill.id]})
        self.assertEqual(res.status_code, 200)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.name, '새 이름')
        self.assertEqual(self.profile.profile_image.name, 'profile/a.png')
        self.assertEqual(list(self.profile.skills.values_list('name', flat=True)), ['Django'])

        self.put('/api/profile', {'name': '새 이름', 'slogan': 's', 'introduction': 'i', 'contact_email': 'a@a.a', 'profile_image': None})
        self.profile.refresh_from_db()
        self.assertFalse(self.profile.profile_image)

    def test_project_crud_and_private_visible_to_staff(self):
        self.login()
        self.assertEqual(self.client.get(f'/api/projects/{self.hidden.id}').status_code, 200)
        res = self.post('/api/projects', {'title': 'P', 'description': 'd', 'is_public': True, 'start_date': '2026-01-01', 'tech_stack_ids': [self.skill.id]})
        project_id = res.json()['data']['id']
        self.put(f'/api/projects/{project_id}', {'title': 'P2', 'description': 'd', 'is_public': True, 'tech_stack_ids': []})
        detail = self.client.get(f'/api/projects/{project_id}').json()['data']
        self.assertEqual(detail['title'], 'P2')
        self.assertEqual(detail['tech_stacks'], [])
        self.assertEqual(self.delete(f'/api/projects/{project_id}').status_code, 200)

    def test_skill_and_category_crud(self):
        self.login()
        self.assertEqual(self.post('/api/skills', {'name': 'django'}).status_code, 400)
        skill_id = self.post('/api/skills', {'name': 'React'}).json()['data']['id']
        self.assertEqual(self.put(f'/api/skills/{skill_id}', {'name': 'React 19'}).json()['data']['name'], 'React 19')
        self.assertEqual(self.delete(f'/api/skills/{skill_id}').status_code, 200)

        category_id = self.post('/api/categories', {'name': 'Life'}).json()['data']['id']
        Post.objects.create(title='t', category_id=category_id, content='c')
        res = self.delete(f'/api/categories/{category_id}')
        self.assertEqual(res.status_code, 400)
        self.assertIn('카테고리', res.json()['message'])

    def test_upload_accepts_only_real_images(self):
        import io, tempfile
        from django.test import override_settings
        from PIL import Image
        self.login()
        with tempfile.TemporaryDirectory() as media, override_settings(MEDIA_ROOT=media):
            buf = io.BytesIO()
            Image.new('RGB', (4, 4), 'red').save(buf, 'PNG')
            buf.name = 'photo.png'
            buf.seek(0)
            res = self.client.post('/api/uploads', {'file': buf}, **self.csrf_headers())
            self.assertEqual(res.status_code, 200)
            self.assertTrue(res.json()['data']['url'].startswith('/media/uploads/'))
            self.assertTrue(res.json()['data']['path'].endswith('.png'))

            fake = io.BytesIO(b'<svg onload="alert(1)"></svg>')
            fake.name = 'evil.png'
            res = self.client.post('/api/uploads', {'file': fake}, **self.csrf_headers())
            self.assertEqual(res.status_code, 400)


class BlogDraftCommandTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name='Dev Log')

    def run_cmd(self, *args, stdin=''):
        import io, sys
        from django.core.management import call_command
        out = io.StringIO()
        old = sys.stdin
        sys.stdin = io.StringIO(stdin)
        try:
            call_command('blog_draft', *args, stdout=out)
        finally:
            sys.stdin = old
        return out.getvalue()

    def test_create_is_private_and_update_keeps_state(self):
        out = self.run_cmd('create', '--title', '제목', '--category', 'dev log', stdin='### 1. 본문\n\n내용\n')
        post = Post.objects.get()
        self.assertFalse(post.is_published)
        self.assertEqual(post.content, '### 1. 본문\n\n내용')
        self.assertIn('비공개', out)

        post.is_published = True
        post.save()
        self.run_cmd('update', str(post.id), '--title', '새 제목', stdin='고친 본문')
        post.refresh_from_db()
        self.assertEqual((post.title, post.content, post.is_published), ('새 제목', '고친 본문', True))

    def test_errors(self):
        from django.core.management.base import CommandError
        with self.assertRaises(CommandError):
            self.run_cmd('create', '--title', 't', '--category', '없음', stdin='본문')
        with self.assertRaises(CommandError):
            self.run_cmd('create', '--title', 't', '--category', 'Dev Log', stdin='  ')
        self.assertFalse(Post.objects.exists())


class ActivityApiTests(AuthTestMixin, TestCase):
    def make_diary(self, title, when):
        from datetime import datetime
        diary = Diary.objects.create(title=title, content='c')
        Diary.objects.filter(id=diary.id).update(created_at=datetime.fromisoformat(when))
        return diary

    def test_requires_login(self):
        self.assertEqual(self.client.get('/api/activity/diary?start=2026-01-01&end=2026-12-31').status_code, 401)

    def test_groups_by_day_within_range(self):
        self.make_diary('아침', '2026-03-01 08:00')
        self.make_diary('밤', '2026-03-01 23:30')
        self.make_diary('다음날', '2026-03-02 10:00')
        self.make_diary('범위 밖', '2025-12-31 23:59')
        self.login()
        data = self.client.get('/api/activity/diary?start=2026-01-01&end=2026-12-31').json()['data']
        self.assertEqual(data['label'], '일기')
        self.assertEqual([(d['date'], d['count']) for d in data['days']], [('2026-03-01', 2), ('2026-03-02', 1)])
        self.assertEqual([i['title'] for i in data['days'][0]['items']], ['아침', '밤'])

    def test_rejects_unknown_kind_and_bad_range(self):
        self.login()
        self.assertEqual(self.client.get('/api/activity/nope?start=2026-01-01&end=2026-01-02').status_code, 404)
        self.assertEqual(self.client.get('/api/activity/diary?start=2026-01-02&end=2026-01-01').status_code, 400)
        self.assertEqual(self.client.get('/api/activity/diary?start=2024-01-01&end=2026-01-01').status_code, 400)


class PlainTextLengthTests(TestCase):
    def test_counts_like_editor(self):
        from .text import plain_text_length
        md = '### 제목\n\n**굵게** 본문\n\n![](/x.png)\n\n- 하나\n- 둘\n\n[링크](https://a.b) <span data-color="red">빨강</span>\n\n```python\nprint(1)\n```'
        # 제목 + 굵게 본문 + 하나 + 둘 + 링크 빨강 + print(1)
        self.assertEqual(plain_text_length(md), len('제목' + '굵게 본문' + '하나' + '둘' + '링크 빨강' + 'print(1)'))
        self.assertEqual(plain_text_length(''), 0)


class ActivityAmountTests(AuthTestMixin, TestCase):
    def test_daily_amount_is_summed(self):
        from datetime import datetime
        for text in ('가' * 700, '**나**' * 200):
            d = Diary.objects.create(title='t', content=text)
            Diary.objects.filter(id=d.id).update(created_at=datetime(2026, 3, 1, 9))
        self.login()
        data = self.client.get('/api/activity/diary?start=2026-03-01&end=2026-03-01').json()['data']
        self.assertEqual(data['unit'], '자')
        self.assertEqual(data['days'][0]['amount'], 900)
        self.assertEqual([i['amount'] for i in data['days'][0]['items']], [700, 200])
