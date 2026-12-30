from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path(__file__).parent
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.goto("http://127.0.0.1:8098/")
    expect(page.locator("section")).to_have_text("Add your first task above.")
    for title, date, status in [
        ("Review API endpoints", "2027-01-01", "ACTIVE"),
        ("Prepare lab report", "2027-01-02", "TODO"),
        ("Design database schema", "", "DONE")
    ]:
        page.locator("#title").fill(title)
        page.locator("#date").fill(date)
        page.locator("#save").click()
        card = page.locator("article").filter(has_text=title)
        expect(card).to_be_visible()
        if status != "TODO":
            card.locator("select").select_option(status)
            expect(card).to_have_class(status)
    page.reload()
    expect(page.locator("#summary")).to_have_text("1 of 3 completed")
    titles = page.locator('article h3')
    search = page.get_by_role('searchbox', name='Search by title')
    order = page.get_by_label('Sort tasks')
    search.fill('  LAB  ')
    expect(titles).to_have_text(['Prepare lab report'])
    page.locator('#filter').select_option('ACTIVE')
    expect(page.locator('section')).to_have_text('No matching tasks.')
    search.fill('')
    expect(titles).to_have_text(['Review API endpoints'])
    page.locator('#filter').select_option('')
    order.select_option('title')
    expect(titles).to_have_text(['Design database schema', 'Prepare lab report', 'Review API endpoints'])
    order.select_option('due')
    expect(titles).to_have_text(['Review API endpoints', 'Prepare lab report', 'Design database schema'])
    page.screenshot(path=out / "board.png")
    page.get_by_text("Edit", exact=True).first.click()
    page.screenshot(path=out / "edit.png")
    page.locator("#title").fill("Review endpoints")
    page.locator("#save").click()
    expect(page.get_by_text("Review endpoints", exact=True)).to_be_visible()
    page.locator("#filter").select_option("DONE")
    expect(page.locator("article")).to_have_count(1)
    page.on("dialog", lambda dialog: dialog.accept())
    page.get_by_text("Delete", exact=True).click()
    expect(page.locator("article")).to_have_count(0)
    page.locator('#filter').select_option('')
    order.select_option('newest')
    expect(titles).to_have_text(['Prepare lab report', 'Review endpoints'])
    browser.close()
