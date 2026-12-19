import sys
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from apis.models import Post, Category


class Command(BaseCommand):
    help = '블로그 글을 비공개 상태로 올리거나 고친다. 본문(마크다운)은 표준 입력으로 받는다.'

    def add_arguments(self, parser):
        sub = parser.add_subparsers(dest='action', required=True)

        sub.add_parser('list', help='카테고리와 최근 글 목록(비공개 포함)')

        create = sub.add_parser('create', help='새 비공개 글 작성')
        create.add_argument('--title', required=True)
        create.add_argument('--category', required=True, help='기존 카테고리 이름')

        update = sub.add_parser('update', help='기존 글의 제목/카테고리/본문 수정 (공개 여부는 바꾸지 않음)')
        update.add_argument('post_id', type=int)
        update.add_argument('--title')
        update.add_argument('--category')
        update.add_argument('--keep-content', action='store_true', help='본문은 그대로 두고 제목/카테고리만 수정')

        show = sub.add_parser('show', help='글 본문 출력')
        show.add_argument('post_id', type=int)

    def handle(self, *args, **options):
        getattr(self, f"handle_{options['action']}")(options)

    def _category(self, name):
        category = Category.objects.filter(name__iexact=name).first()
        if not category:
            names = ', '.join(Category.objects.values_list('name', flat=True))
            raise CommandError(f"카테고리 '{name}' 이(가) 없습니다. 가능한 값: {names}")
        return category

    def _content(self):
        content = sys.stdin.read().strip()
        if not content:
            raise CommandError('본문이 비어 있습니다. 표준 입력으로 마크다운을 넘겨주세요.')
        return content

    def _report(self, post, verb):
        state = '공개' if post.is_published else '비공개'
        self.stdout.write(f"{verb}: #{post.id} [{state}] {post.title} ({post.category.name}, {len(post.content)}자)")
        self.stdout.write(f"보기: {settings.SITE_URL}/posts/{post.id}")
        self.stdout.write(f"수정: {settings.SITE_URL}/posts/{post.id}/edit")

    def handle_list(self, options):
        self.stdout.write('카테고리: ' + ', '.join(Category.objects.values_list('name', flat=True)))
        self.stdout.write('최근 글:')
        for post in Post.objects.select_related('category')[:20]:
            state = '공개' if post.is_published else '비공개'
            self.stdout.write(f"  #{post.id} [{state}] {post.created_at:%Y-%m-%d} {post.category.name} | {post.title}")

    def handle_create(self, options):
        post = Post.objects.create(
            title=options['title'],
            category=self._category(options['category']),
            content=self._content(),
            is_published=False,
        )
        self._report(post, '작성')

    def handle_update(self, options):
        post = Post.objects.select_related('category').filter(id=options['post_id']).first()
        if not post:
            raise CommandError(f"#{options['post_id']} 글이 없습니다.")
        if options['title']:
            post.title = options['title']
        if options['category']:
            post.category = self._category(options['category'])
        if not options['keep_content']:
            post.content = self._content()
        post.save()
        self._report(post, '수정')

    def handle_show(self, options):
        post = Post.objects.filter(id=options['post_id']).first()
        if not post:
            raise CommandError(f"#{options['post_id']} 글이 없습니다.")
        self.stdout.write(f"# {post.title}\n")
        self.stdout.write(post.content)
