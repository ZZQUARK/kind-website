"""Screenshots and behaviour checks for the built site.

Run after `npm run build`:  python3 tests/check_site.py
Needs: pip install playwright && playwright install chromium   (or set CHROME=/path/to/chrome)
Screenshots go to tests/shots/.
"""
import json, os, subprocess, sys, time, urllib.parse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'tests', 'shots')
os.makedirs(OUT, exist_ok=True)
PORT = 4377
BASE = f'http://127.0.0.1:{PORT}'

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', DIST],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)

IG_UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
         'Mobile/15E148 Instagram 350.0.0.0.0 (iPhone15,2; iOS 18_1; en_US; en; scale=3.00; 1179x2556)')
PHONE = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
DESK = dict(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)

fails = []
def check(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        fails.append(msg)

def waitbar(page, shown):
    js = "document.getElementById('sticky-give').classList.contains('show') === " + ('true' if shown else 'false')
    try:
        page.wait_for_function(js, timeout=3000)
        page.wait_for_timeout(350)
        return True
    except Exception:
        return False

def settle(page):
    page.wait_for_load_state('networkidle')
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(300)

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])

        # ---- phone screenshots, both languages
        for lang in ('en', 'th'):
            ctx = browser.new_context(**PHONE, locale='th-TH' if lang == 'th' else 'en-GB')
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.goto(f'{BASE}/{lang}/')
            settle(page)
            page.screenshot(path=f'{OUT}/phone-{lang}-first-screen.png')
            # make the tags settle (no animation mid-swing in the shot)
            page.evaluate("document.getElementById('tags').classList.remove('swing')")
            page.screenshot(path=f'{OUT}/phone-{lang}-full.png', full_page=True)
            check(not errors, f'{lang} phone: no script errors {errors[:3]}')
            # sticky bar: hidden at top, shown in the middle, hidden at the donate box
            sticky = page.locator('#sticky-give')
            check('show' not in (sticky.get_attribute('class') or ''), f'{lang} phone: donate bar hidden at the top')
            page.evaluate("document.getElementById('gifts').scrollIntoView({behavior:'instant'})")
            check(waitbar(page, True), f'{lang} phone: donate bar shown at the price tags')
            page.screenshot(path=f'{OUT}/phone-{lang}-tags-with-bar.png')
            page.evaluate("document.getElementById('give').scrollIntoView({behavior:'instant'})")
            check(waitbar(page, False), f'{lang} phone: donate bar hidden at the donate box')
            page.screenshot(path=f'{OUT}/phone-{lang}-give.png')
            page.evaluate("document.getElementById('meet').scrollIntoView({behavior:'instant'})")
            check(waitbar(page, True), f'{lang} phone: donate bar back after the donate box')
            ctx.close()

        # ---- desktop screenshots
        for lang in ('en', 'th'):
            ctx = browser.new_context(**DESK, locale='th-TH' if lang == 'th' else 'en-GB')
            page = ctx.new_page()
            page.goto(f'{BASE}/{lang}/')
            settle(page)
            page.screenshot(path=f'{OUT}/desk-{lang}-first-screen.png')
            page.evaluate("document.getElementById('tags').classList.remove('swing')")
            page.screenshot(path=f'{OUT}/desk-{lang}-full.png', full_page=True)
            check(page.locator('html.is-desk').count() == 1, f'{lang} desktop: computer detected')
            if lang == 'th':
                page.locator('#tab-promptpay').click()
                check(page.locator('.only-desk').first.is_visible(), 'th desktop: PromptPay shows the scan-with-phone steps')
                check(not page.locator('#qr-save').is_visible(), 'th desktop: no Save QR button on a computer')
            ctx.close()

        # ---- donate flow (English phone)
        ctx = browser.new_context(**PHONE, locale='en-GB')
        page = ctx.new_page()
        page.goto(f'{BASE}/en/')
        settle(page)
        check(page.locator('.tab').first.get_attribute('data-method') == 'paypal', 'en: PayPal is the first way to pay')
        check(page.locator('#panel-paypal').is_visible(), 'en: PayPal panel open by default')
        # tag ฿5,000 points at the vet appeal, which is hidden: amount only, no fund
        page.locator('.tag[data-amount="5000"]').click()
        page.wait_for_timeout(700)
        href = page.locator('#paypal-btn').get_attribute('href')
        q = urllib.parse.parse_qs(urllib.parse.urlparse(href).query)
        check(q.get('amount') == ['5000'] and q.get('currency_code') == ['THB'], 'en: ฿5,000 tag sets PayPal to 5000 THB')
        check(q.get('item_name') == ['Donation to KIND Animal Sanctuary'], f"en: hidden appeal isn't named ({q.get('item_name')})")
        check(not page.locator('#fund-line').is_visible(), 'en: no fund line for a hidden appeal')
        check(page.locator('.chip[data-amount="5000"]').get_attribute('aria-checked') == 'true', 'en: ฿5,000 chip selected')
        # appeals on the homepage: 3 live, hidden ones absent
        check(page.locator('.appeal-featured').count() == 1 and page.locator('.appeal-card').count() == 2, 'en: 1 featured appeal + 2 cards')
        check(page.locator('text=Hay for the dry season').count() == 0, 'en: hidden appeals not shown')
        # foster parents: monthly, ฿390
        page.locator('.appeal-featured [data-give-fund="foster-parents"]').click()
        page.wait_for_timeout(700)
        check(page.locator('.chip[data-amount="390"]').get_attribute('aria-checked') == 'true', 'en: foster button picks ฿390')
        check('by the 5th of each month' in page.locator('#fund-line').inner_text(), 'en: fund line explains the monthly transfer')
        q = urllib.parse.parse_qs(urllib.parse.urlparse(page.locator('#paypal-btn').get_attribute('href')).query)
        check(q.get('amount') == ['390'] and q.get('item_name') == ['Donation to KIND Animal Sanctuary: Foster parent, ฿390 a month'], f'en: PayPal set to the foster appeal ({q.get("item_name")})')
        # clear the fund
        page.locator('#fund-line .text-link').click()
        check(not page.locator('#fund-line').is_visible(), 'en: fund can be cleared')
        # other amount -> USD
        page.locator('.chip[data-amount="0"]').click()
        href = page.locator('#paypal-btn').get_attribute('href')
        q = urllib.parse.parse_qs(urllib.parse.urlparse(href).query)
        check('amount' not in q and q.get('currency_code') == ['USD'], 'en: other amount opens PayPal in USD with no amount')
        # PromptPay QR follows the amount
        page.locator('#tab-promptpay').click()
        page.locator('.chip[data-amount="2500"]').click()
        check(page.locator('#qr-img').get_attribute('src') == '/qr/2500.png', 'en: QR image follows the ฿2,500 amount')
        check(page.locator('#qr-amount').inner_text() == '฿2,500', 'en: QR card shows ฿2,500')
        check(page.locator('#qr-save').is_visible(), 'en phone browser: Save QR button shown')
        # campaign button -> wheels fund
        page.locator('.appeal-card [data-give-fund="wheelchairs"]').click()
        page.wait_for_timeout(600)
        check('Wheelchairs for seven dogs' in page.locator('#fund-line').inner_text(), 'en: campaign button picks the wheelchair fund')
        # keyboard on tabs
        page.locator('#tab-promptpay').focus()
        page.keyboard.press('ArrowRight')
        check(page.locator('#tab-bank').get_attribute('aria-selected') == 'true', 'en: arrow key moves to the next payment tab')
        ctx.close()

        # ---- Thai phone: PromptPay first, Thai amounts
        ctx = browser.new_context(**PHONE, locale='th-TH')
        page = ctx.new_page()
        page.goto(f'{BASE}/th/')
        settle(page)
        check(page.locator('.tab').first.get_attribute('data-method') == 'promptpay', 'th: PromptPay is the first way to pay')
        check(page.locator('#panel-promptpay').is_visible(), 'th: PromptPay panel open by default')
        page.locator('.tag[data-amount="24000"]').click()
        page.wait_for_timeout(600)
        check(page.locator('#qr-img').get_attribute('src') == '/qr/24000.png', 'th: wheelchair tag sets the ฿24,000 QR')
        check(page.locator('#qr-amount').inner_text() == '24,000 บาท', f"th: QR card reads 24,000 บาท ({page.locator('#qr-amount').inner_text()})")
        check('รถเข็นให้หมา 7 ตัว' in page.locator('#fund-line').inner_text(), 'th: fund line in Thai')
        ctx.close()

        # ---- inside Instagram's browser
        ctx = browser.new_context(**PHONE, locale='th-TH', user_agent=IG_UA)
        page = ctx.new_page()
        page.goto(f'{BASE}/th/')
        settle(page)
        check(page.locator('html.is-inapp').count() == 1, 'instagram: in-app browser detected')
        check(not page.locator('#qr-save').is_visible(), 'instagram: Save QR button hidden (downloads fail there)')
        check(page.locator('.only-inapp').first.is_visible(), 'instagram: screenshot step shown')
        page.evaluate("document.getElementById('give').scrollIntoView({behavior:'instant'})")
        page.wait_for_timeout(400)
        page.screenshot(path=f'{OUT}/instagram-th-give.png')
        ctx.close()

        # ---- an appeal's own page (Thai, snake net)
        ctx = browser.new_context(**PHONE, locale='th-TH')
        page = ctx.new_page()
        page.goto(f'{BASE}/th/give/snake-net/')
        settle(page)
        check('ตาข่ายกันงู' in page.locator('h1').inner_text(), 'appeal page: Thai title')
        check(page.locator('#qr-img').get_attribute('src') == '/qr/500.png', 'appeal page: donate box starts at the appeal amount')
        check('ตาข่ายกันงู' in page.locator('#fund-line').inner_text(), 'appeal page: donate box starts on the appeal')
        check(page.locator('[data-copy-text]').count() == 1, 'appeal page: copy-address button for sending a net')
        check(page.locator('.appeals-more .appeal-card').count() == 2, 'appeal page: two other appeals listed')
        check(page.locator('nav.lang a[hreflang="en"]').get_attribute('href') == '/en/give/snake-net/', 'appeal page: language switch stays on the appeal')
        page.screenshot(path=f'{OUT}/appeal-th-snake-first-screen.png')
        page.screenshot(path=f'{OUT}/appeal-th-snake-full.png', full_page=True)
        ctx.close()
        ctx = browser.new_context(**PHONE, locale='en-GB')
        page = ctx.new_page()
        page.goto(f'{BASE}/en/give/foster-parents/')
        settle(page)
        check(page.locator('.howto h2').first.inner_text() == 'How to give every month', 'appeal page: monthly how-to block')
        check(page.locator('.chip[data-amount="390"]').get_attribute('aria-checked') == 'true', 'appeal page: ฿390 picked')
        page.screenshot(path=f'{OUT}/appeal-en-foster-first-screen.png')
        page.screenshot(path=f'{OUT}/appeal-en-foster-full.png', full_page=True)
        ctx.close()

        # ---- root page picks the language
        for loc, want in (('th-TH', '/th/'), ('en-US', '/en/')):
            ctx = browser.new_context(locale=loc)
            page = ctx.new_page()
            page.goto(f'{BASE}/')
            page.wait_for_url(f'**{want}')
            check(urllib.parse.urlparse(page.url).path == want, f'root: {loc} goes to {want}')
            ctx.close()
        ctx = browser.new_context(locale='en-US')
        page = ctx.new_page()
        page.goto(f'{BASE}/?lang=th')
        page.wait_for_url('**/th/')
        check(urllib.parse.urlparse(page.url).path == '/th/', 'root: ?lang=th wins over the phone language')
        ctx.close()

        browser.close()
finally:
    srv.terminate()

print('\n' + ('ALL PASS' if not fails else f'{len(fails)} FAILED'))
