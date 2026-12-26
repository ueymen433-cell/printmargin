"""Optional local smoke test. Run from the project root."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, os

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('PM_BROWSER'))
    for width in (320, 390, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 900}, offline=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(3000)
        page.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').resolve().as_uri())
        assert page.inner_text('#profit') == '$14.22', page.inner_text('#profit')
        page.select_option('#preset', '3')
        assert page.input_value('#currency') == 'TRY'
        assert page.input_value('#paymentFixed') == '14'
        assert page.is_disabled('#save')
        page.fill('#listingFee', '8')
        page.click('#save')
        page.set_input_files('#file', 'sample.csv')
        page.wait_for_selector('tbody tr:nth-child(4)')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        with page.expect_download() as download:
            page.click('#export')
        page.reload()
        assert page.locator('tbody tr').count() == 4
        page.locator('tbody button').first.click()
        assert page.input_value('#regulatoryRate') == '1.67'
        page.on('dialog',lambda d: d.accept())
        page.click('#clear')
        page.set_input_files('#file', {'name':'test.csv','mimeType':'text/csv','buffer':download.value.path().read_bytes()})
        page.wait_for_selector('tbody tr:nth-child(4)')
        page.set_input_files('#file', 'README.md')
        page.wait_for_selector('#feedback:has-text("failed")')
        assert page.locator('tbody tr').count()==4
        assert not errors, errors
        print(width, 'passed')
        page.close()
    browser.close()
