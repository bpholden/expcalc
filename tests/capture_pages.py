"""Record how the calculator pages look and behave, to compare before and after
a JavaScript change (see doc/js_upgrade_plan.md).

Start the app, then run this with a Python that has playwright:

    python3 web_s2n.wsgi -d -l
    ~/playwright_env/bin/python tests/capture_pages.py tests/baseline

Add case names to capture only those, e.g. to run several at the same time.
Each case writes screenshots, the CSV file and a summary.json. Capture into a
second directory and compare the two with diff -r.
"""
import json
import pathlib
import sys

from playwright.sync_api import TimeoutError, sync_playwright

URL = "http://localhost:9020/"

# name: (page, form values changed from the page defaults)
CASES = {
    "apf": ("apf", {}),
    "hires": ("hires", {}),
    "lris": ("lris", {}),
    "kast_d55": ("kast", {"dichroic": "d55"}),
    "kast_d46": ("kast", {"dichroic": "d46"}),
    "deimos": ("deimos", {}),
    "error_bad_mag": ("apf", {"mag": "abc"}),
}

IDS = ["bysy_indicator", "s2nbtn", "ctsbtn", "ctstabbtn", "expmeterdiv",
       "i2ctsdiv", "s2n", "cts", "ctstabdiv"]

TABLE_JS = """id => [...document.querySelectorAll('#' + id + ' tr')].map(
    r => [...r.cells].map(c => c.textContent.trim()))"""
PLOT_TEXT_JS = """id => [...document.querySelectorAll(
    `#${id} .u-title, #${id} .u-legend .u-label`)].map(e => e.textContent)"""
# axis limits shown, from the plots list in doublespec_plot.js
LIMITS_JS = """id => { const s = plots.find(u => u.root.closest('#' + id)).scales;
    return [s.x.min, s.x.max, s.y.min, s.y.max]; }"""
# colors of the dichroic band that are present on the canvas
BAND_JS = """id => { const c = document.querySelector('#' + id + ' canvas');
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const n = {'204,204,255': 0, '255,204,204': 0};
    for (let i = 0; i < px.length; i += 4) {
        const k = px[i] + ',' + px[i+1] + ',' + px[i+2];
        if (k in n) n[k]++; }
    return [['#CCCCFF', n['204,204,255']], ['#FFCCCC', n['255,204,204']]].filter(
        b => b[1] > 1000).map(b => b[0]); }"""


def capture(page, name, path, changes, outdir):
    out = outdir / name
    out.mkdir(parents=True, exist_ok=True)
    info = {"page": path, "dialogs": [], "console_errors": []}

    page.on("dialog", lambda d: (info["dialogs"].append(d.message), d.accept()))
    page.on("pageerror", lambda e: info["console_errors"].append(str(e)))
    page.on("console", lambda m: info["console_errors"].append(m.text)
            if m.type in ("error", "warning") else None)

    def shot(label, full_page=True):
        page.mouse.move(0, 0)
        page.wait_for_timeout(1200)  # let chart animations finish
        page.screenshot(path=out / (label + ".png"), full_page=full_page)

    def visible():
        return [i for i in IDS if page.locator("#" + i).is_visible()]

    def chart(ident):
        """Labels, shaded band, hover tooltip and drag-zoom of one plot."""
        result = {"text": page.evaluate(PLOT_TEXT_JS, ident),
                  "limits": page.evaluate(LIMITS_JS, ident),
                  "band": page.evaluate(BAND_JS, ident)}
        plot = page.locator("#" + ident)
        over = plot.locator(".u-over")
        over.scroll_into_view_if_needed()
        box = over.bounding_box()
        x, y = box["x"], box["y"] + box["height"] / 2
        tip = plot.locator(".plot_tooltip")
        page.mouse.move(x + 350, y, steps=5)
        page.wait_for_timeout(300)
        result["hover_text"] = tip.inner_text() if tip.is_visible() else None
        page.screenshot(path=out / (ident + "_hover.png"), full_page=True)

        reset = plot.get_by_text("Reset zoom")
        for how in ("button", "double_click"):
            page.mouse.move(x + 300, y - 60)
            page.mouse.down()
            page.mouse.move(x + 600, y + 60, steps=10)
            page.mouse.up()
            page.wait_for_timeout(300)
            result["zoomed_limits"] = page.evaluate(LIMITS_JS, ident)
            page.screenshot(path=out / (ident + "_zoomed.png"), full_page=True)
            shown = reset.is_visible()
            if how == "button":
                reset.click()
            else:
                page.mouse.dblclick(x + 450, y)
            page.wait_for_timeout(300)
            result["reset_with_" + how] = (
                shown and not reset.is_visible()
                and page.evaluate(LIMITS_JS, ident) == result["limits"])
        return result

    page.goto(URL + path)
    for field, value in changes.items():
        control = page.locator("#gen_s2n [name=%s]" % field)
        if control.evaluate("e => e.tagName") == "SELECT":
            control.select_option(value)
        else:
            control.fill(value)
    info["inputs"] = page.evaluate(
        "() => Object.fromEntries(new FormData(document.getElementById('gen_s2n')))")
    info["visible_on_load"] = visible()
    shot("form")

    # Help box and header tooltips
    help_box = page.locator("#dialog")
    info["help_closes_with"] = {}
    for how in ("x", "escape", "outside"):
        page.get_by_text("Help", exact=True).first.click()
        page.wait_for_timeout(500)
        if how == "x":
            info["help_opens"] = help_box.is_visible()
            page.screenshot(path=out / "help.png")
            help_box.locator(".close").click()
        elif how == "escape":
            page.keyboard.press("Escape")
        else:
            page.mouse.click(5, 5)
        page.wait_for_timeout(500)
        info["help_closes_with"][how] = not help_box.is_visible()
        if help_box.is_visible():
            help_box.locator(".close").click()
            page.wait_for_timeout(500)
    info["header_tooltips"] = {}
    for ident in ("disp", "obj", "exp", "ccd", "binning"):
        target = page.locator("#" + ident).first
        if target.count():
            target.hover()
            page.wait_for_timeout(400)
            tip = page.locator(".tooltip:visible")
            info["header_tooltips"][ident] = (
                tip.first.inner_text() if tip.count() else target.get_attribute("title"))
    page.mouse.move(0, 0)

    # Compute, then step through the three views
    with page.expect_response("**/gen_inst_s2n") as reply:
        page.locator("#gen_s2n input[type=submit]").click()
    data = reply.value.json()
    info["points"] = len(data["cts"])
    page.wait_for_timeout(1500)
    info["visible_after_compute"] = visible()
    shot("s2n")
    if data["cts"]:
        info["s2n_chart"] = chart("s2n")
        for ident in ("expmeterdiv", "i2ctsdiv"):
            info[ident] = page.evaluate(TABLE_JS, ident)

        page.locator("#ctsbtn").click()
        info["visible_counts"] = visible()
        shot("counts")
        info["counts_chart"] = chart("cts")

        page.locator("#ctstabbtn").click()
        info["visible_table"] = visible()
        # the full table is hundreds of rows; its text goes in summary.json
        shot("table", full_page=False)
        info["table"] = page.evaluate(TABLE_JS, "ctstabdiv")
        info["table_info"] = page.locator("#ctstabdiv").get_by_text("Showing").all_inner_texts()
        # sort on S/N: first and last data rows after one and two clicks
        info["sorted_by_s2n"] = []
        for _ in range(2):
            page.locator("#ctstabdiv th").last.click()
            page.wait_for_timeout(300)
            rows = page.evaluate(TABLE_JS, "ctstabdiv")
            info["sorted_by_s2n"].append([rows[1], rows[-1]])

        try:
            with page.expect_download(timeout=15000) as download:
                page.locator("#tabdownloadbtn").click()
            download.value.save_as(out / "table.csv")
            info["csv_name"] = download.value.suggested_filename
        except TimeoutError:
            info["csv_name"] = None

    (out / "summary.json").write_text(json.dumps(info, indent=1) + "\n")
    brief = {k: v for k, v in info.items() if k not in ("table", "inputs")}
    print("==", name, json.dumps(brief))


if __name__ == "__main__":
    outdir = pathlib.Path(sys.argv[1])
    names = sys.argv[2:] or list(CASES)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name in names:
            path, changes = CASES[name]
            page = browser.new_page(viewport={"width": 1280, "height": 900})
            capture(page, name, path, changes, outdir)
            page.close()
        browser.close()
