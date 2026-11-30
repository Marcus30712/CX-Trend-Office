"""휴대폰 폭으로 화면을 열어 확인하고 스크린샷을 남긴다.
사용법: python3 tests/screens.py [데이터 폴더=tests/fixtures/data]
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = sys.argv[1] if len(sys.argv) > 1 else 'tests/fixtures/data'
OUT = os.path.join(ROOT, 'tests/screens')
os.makedirs(OUT, exist_ok=True)

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
handler.log_message = lambda *a: None
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_address[1]}'

failures = []
def check(cond, msg):
    if not cond:
        failures.append(msg)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='ko-KR')
    page = ctx.new_page()
    errors = []
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('pageerror', lambda e: errors.append(str(e)))

    def shot(name, path):
        page.goto(f'{BASE}/index.html?data={DATA}{path}')
        page.wait_for_selector('#app > *')
        page.screenshot(path=os.path.join(OUT, f'{name}.png'))

    # 홈
    shot('home', '#/')
    has_reports = page.evaluate("fetch('%s/index.json').then(r=>r.ok?r.json():{reports:[]}).then(j=>j.reports.length)" % DATA) > 0
    rows_all = page.locator('.feed .row').count()
    if has_reports:
        check(rows_all > 0, 'home: 보고서 피드가 비어 있음')
    else:
        check('아직 첫 보고서가 없어요' in page.inner_text('#app'), 'home: 보고서가 없는데 빈 안내가 없음')
    check(page.locator('.bot').count() == 4, 'home: 조사팀 봇이 4명이 아님')
    check(page.locator('.pm-card').count() == 1, 'home: 민소민 PM 카드가 없음')
    page.wait_for_function("document.querySelector('.pm-card img') && document.querySelector('.pm-card img').complete")
    check(page.evaluate("document.querySelector('.pm-card img').naturalWidth") > 0, 'home: PM 그림을 못 불러옴')
    index = page.evaluate("fetch('%s/index.json').then(r=>r.json())" % DATA)
    for ind in ['telecom', 'gaming']:
        page.click(f'[data-industry="{ind}"]')
        expected = sum(1 for r in index['reports'] if ind in r['industries'])
        got = page.locator('.feed .row').count()
        check(got == expected, f'home: {ind} 칩 피드 {got}건, 기대 {expected}건')
        check(page.get_attribute(f'[data-industry="{ind}"]', 'aria-pressed') == 'true', f'home: {ind} 칩이 눌린 상태가 아님')
        if expected == 0 and has_reports:
            check('이 산업의 보고서는 아직 없어요' in page.inner_text('#app'), f'home: {ind} 빈 안내 없음')
    page.click('[data-industry="telecom"]')
    page.screenshot(path=os.path.join(OUT, 'home-telecom.png'))

    # 상세 화면들
    first_report = page.evaluate("fetch('%s/index.json').then(r=>r.json()).then(j=>j.reports.map(r=>r.id))" % DATA)
    for rid in first_report[:2]:
        shot(f'report-{rid}', f'#/reports/{rid}')
        check(page.locator('h1').count() == 1, f'report {rid}: 제목 없음')
    shot('reports', '#/reports')
    shot('drawers', '#/drawers')
    check(page.locator('.drawer').count() == 8, 'drawers: 서랍이 8개가 아님')
    shot('drawer-ecommerce', '#/drawers/ecommerce')
    shot('ideas', '#/ideas')
    has_ideas = any(r['ideaCount'] for r in index['reports'])
    if has_ideas:
        check(page.locator('.ideas li').count() > 0, 'ideas: 아이디어가 없음')
    else:
        check('아직 아이디어가 없어요' in page.inner_text('#app'), 'ideas: 빈 안내가 없음')

    # 봇 화면에 다녀오면 새 소식 표시가 사라짐
    page.evaluate("localStorage.clear()")
    shot('home-fresh', '#/')
    new_bot = page.get_attribute('.bot.is-new', 'data-bot') if page.locator('.bot.is-new').count() else None
    check(new_bot is not None, 'home: 새 소식 표시가 있는 봇이 없음')
    if new_bot:
        shot(f'bot-{new_bot}', f'#/bots/{new_bot}')
        shot('home-after-bot', '#/')
        check(page.locator(f'.bot.is-new[data-bot="{new_bot}"]').count() == 0, 'home: 봇 화면을 봤는데도 새 소식 표시가 남음')

    # 다른 사이트 주소를 ?data= 로 넣어도 무시하고 기본 data/ 를 쓴다
    requested = []
    page.on('request', lambda r: requested.append(r.url))
    page.goto(f'{BASE}/index.html?data=https://evil.example#/')
    page.wait_for_selector('#app > *')
    check(not any(u.split('/')[2] == 'evil.example' for u in requested if '//' in u), 'security: 다른 사이트 데이터를 불러옴')
    check(any(u.endswith('/data/index.json') for u in requested), 'security: 기본 data/index.json으로 돌아가지 않음')

    # 데이터가 없을 때
    page.goto(f'{BASE}/index.html?data=tests/fixtures/none#/')
    page.wait_for_selector('#app > *')
    check('아직 첫 보고서가 없어요' in page.inner_text('#app'), 'empty: 빈 상태 안내가 없음')
    page.screenshot(path=os.path.join(OUT, 'empty.png'))

    real_errors = [e for e in errors if '404' not in e and 'Failed to load resource' not in e]
    check(not real_errors, f'console errors: {real_errors}')
    browser.close()

server.shutdown()
if failures:
    print('FAIL'); [print(' -', f) for f in failures]; sys.exit(1)
print('OK')
