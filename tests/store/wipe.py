"""탈퇴가 정말 다 지우는지: 시험용 Firebase 에 아빠·엄마를 만들고 엄마가 탈퇴한 뒤 남은 것을 센다. 차단도 같이 본다."""
import asyncio, json, re, sys, urllib.request
from playwright.async_api import async_playwright
P = 'demo-kkiri'
FS = f'http://127.0.0.1:8080/v1/projects/{P}/databases/(default)/documents'
def call(url, body=None):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers={'authorization': 'Bearer owner', 'content-type': 'application/json'})
    return json.load(urllib.request.urlopen(r))
ls = lambda path: call(f'{FS}/{path}?pageSize=300').get('documents', [])
last = lambda d: d['name'].split('/')[-1]
users = lambda: len(call(f'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/{P}/accounts:query', {}).get('userInfo', []))
async def enter(b, name, code=None):
    c = await b.new_context(viewport={'width': 402, 'height': 874}, has_touch=True, is_mobile=True, geolocation={'latitude': 33.4996, 'longitude': 126.5312}, permissions=['geolocation'])
    p = await c.new_page(); p.on('console', lambda m: m.type == 'error' and print('  오류', m.text[:200])); p.on('pageerror', lambda e: print('  오류', str(e)[:200])); p.set_default_timeout(15000)
    await p.goto('http://localhost:5199/' + (f'?code={code}' if code else '')); await p.wait_for_timeout(3000)
    if not code: await p.get_by_role('button', name='새 그룹 만들기').first.click()
    await p.wait_for_timeout(800)
    for i in await p.locator('[role=dialog] input:visible').all():
        if await i.get_attribute('type') in (None, 'text') and not await i.input_value(): await i.fill(name)
    await p.locator('[role=dialog] input[type=checkbox]').check()
    await p.locator('[role=dialog] button').last.click(); await p.wait_for_timeout(6000)
    await p.screenshot(path=f'out/enter-{"mom" if code else "dad"}.png'); print(name, (await p.evaluate('document.body.innerText'))[:300].replace(chr(10), ' / '))
    return p
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        dad = await enter(b, '아빠'); code = re.sub(r'\s', '', await dad.get_by_test_id('invite-code').inner_text())
        g = last(ls('groups')[0]); dad_id = last(ls(f'groups/{g}/members')[0])
        mom = await enter(b, '엄마', code)
        mom_id = next(last(m) for m in ls(f'groups/{g}/members') if last(m) != dad_id)
        s = lambda v: {'stringValue': v}
        call(f'{FS}/groups/{g}/memories', {'fields': {'uid': s(mom_id), 'nickname': s('엄마'), 'placeId': s('x'), 'placeName': s('집'), 'memo': s('메모'), 'at': {'integerValue': '1'}}})
        call(f'{FS}/groups/{g}/events', {'fields': {'uid': s(mom_id), 'nickname': s('엄마'), 'type': s('msg'), 'text': s('안녕'), 'at': {'integerValue': '1'}}})
        def mine():
            n = {k: sum(1 for d in ls(f'groups/{g}/{k}') if mom_id in json.dumps(d)) for k in ('members', 'locations', 'events', 'memories', 'tracks', 'visited', 'sos')}
            n['users'] = len(ls(f'users/{mom_id}/groups')); return n
        await mom.wait_for_timeout(4000)
        before = mine(); print('탈퇴 전 엄마 것', before, '로그인', users())
        await mom.keyboard.press('Escape')
        for _ in range(3):
            if await mom.locator('[role=dialog]').count(): await mom.get_by_role('button', name='닫기').last.click(); await mom.wait_for_timeout(500)
        await mom.get_by_role('button', name='설정', exact=True).click(); await mom.wait_for_timeout(800)
        await mom.get_by_role('button', name='탈퇴하고 모두 지우기').click(); await mom.wait_for_timeout(500)
        n0 = users(); await mom.get_by_role('button', name='모두 지우고 탈퇴').click(); await mom.wait_for_timeout(9000)
        after = mine(); again = await mom.get_by_role('button', name='새 그룹 만들기').count()
        ids = [u['localId'] for u in call(f'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/{P}/accounts:query', {}).get('userInfo', [])]
        print('탈퇴 뒤 엄마 것', after, '엄마 로그인 남음', mom_id in ids, '첫 화면', again, '아빠 그룹원', len(ls(f'groups/{g}/members')))
        await mom.screenshot(path='out/wipe.png'); await b.close()
        ok = sum(before.values()) >= 5 and not sum(after.values()) and mom_id not in ids and again
        print('결과', '통과' if ok else '실패'); sys.exit(0 if ok else 1)
asyncio.run(main())
# 다시
