"""앱스토어 그림 6장. 체험판(가상 가족)을 실제 지도와 함께 찍고 짧은 제목을 단다. 1290x2796"""
import asyncio, base64, os
from playwright.async_api import async_playwright
SHOTS = [('1', '#0B3B40', '#F9DFC4', '가족이 어디쯤인지\n지도에서 바로'), ('2', '#D9691F', '#14262A', '거리도 배터리도\n얼굴만 누르면'), ('3', '#FBE3C4', '#14262A', '이모티콘으로\n가볍게 한마디'),
         ('4', '#2F4B7C', '#FFFFFF', '집과 학교에 도착하면\n알려 줍니다'), ('5', '#F4F1EA', '#0B3B40', '함께 다닌 동네가\n지도에 칠해집니다'), ('6', '#7A3148', '#FFF1E6', '위치 공유는\n언제든 끕니다')]
async def main():
    os.makedirs('out', exist_ok=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        c = await b.new_context(viewport={'width': 402, 'height': 804}, device_scale_factor=3, has_touch=True, is_mobile=True, geolocation={'latitude': 33.4996, 'longitude': 126.5312}, permissions=['geolocation'], timezone_id='Asia/Seoul', locale='ko-KR')
        p = await c.new_page(); p.set_default_timeout(20000); B = lambda n, **k: p.get_by_role('button', name=n, **k); W = p.wait_for_timeout
        await p.goto('http://localhost:5199/?demo=1'); await W(2500); await B('새 그룹 만들기').first.click(); await W(800)
        ins = [i for i in await p.locator('[role=dialog] input:visible').all() if await i.get_attribute('type') in (None, 'text')]
        await ins[0].fill('우리 가족'); await ins[1].fill('아빠'); await p.locator('[role=dialog] input[type=checkbox]').check()
        await p.locator('[role=dialog] button').last.click(); await W(3000); await B('닫기').last.click()
        await p.add_style_tag(content='h1.town ~ div span.bg-accent,.bg-accent.text-xs{display:none!important}')
        shot = lambda n: p.screenshot(path=f'out/raw{n}.png')
        await W(14000); await shot(1)
        await B('우리 가족').last.click(); await W(700); await p.locator('[role=dialog]').get_by_text('민지').first.click(); await W(9000); await shot(2)
        await B('메시지 보내기').click(); await W(1500)
        for t in ('곧 도착', '전화 줘'):
            q = B(t, exact=True)
            if await q.count(): await q.first.click(); await W(900)
        st = p.locator('[role=dialog] button img')
        for i in (1, 6):
            if await st.count() > i: await st.nth(i).click(); await W(1500)
        await W(5000); await shot(3); await B('지도로 돌아가기').click(); await W(500)
        await B('장소', exact=True).click(); await W(1500); await shot(4)
        await B('지도', exact=True).click(); await W(1500); await B('다녀온 동네 보기').click(); await W(9000); await shot(5)
        await B('지도', exact=True).click(); await W(800); await B('설정', exact=True).click(); await W(900)
        # 체험판에만 있는 칸과 웹에서만 보이는 줄은 앱에 없으므로 뺀다
        await p.evaluate('''() => { const up = (t, n) => { const e = [...document.querySelectorAll('h2,span')].find((x) => x.textContent.trim() === t); let k = e; while (k && !k.matches(n)) k = k.parentElement; return k; };
          up('체험해 보기', 'main .space-y-2 > *')?.remove(); for (const t of ['화면 켜 두기', '폰 알림']) up(t, '.border-t')?.remove(); }''')
        await p.get_by_text('이 그룹에 내 위치 공유').evaluate("e=>e.scrollIntoView({block:'center'})"); await W(600); await shot(6)
        d = await (await b.new_context(viewport={'width': 1290, 'height': 2796})).new_page()
        for n, bg, ink, title in SHOTS:
            img = base64.b64encode(open(f'out/raw{n}.png', 'rb').read()).decode()
            await d.goto('http://localhost:5199/privacy.html')
            await d.set_content(f"""<style>
*{{margin:0;box-sizing:border-box}}body{{width:1290px;height:2796px;background:{bg};overflow:hidden;font-family:'IBM Plex Sans KR','Noto Sans CJK KR','Noto Sans KR',sans-serif}}
h1{{color:{ink};font-size:112px;line-height:1.24;font-weight:700;letter-spacing:-3px;text-align:center;white-space:pre-line;padding-top:150px;height:510px}}
img{{display:block;width:1130px;margin:0 auto;border-radius:84px;border:14px solid #10181a;box-shadow:0 40px 90px rgb(0 0 0/.35)}}</style><h1>{title}</h1><img src="data:image/png;base64,{img}">""")
            await d.wait_for_timeout(700); await d.screenshot(path=f'out/store-{n}.png')
        await b.close()
asyncio.run(main())
