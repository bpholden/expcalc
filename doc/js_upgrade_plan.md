# JavaScript upgrade plan

Branch: `new_js_plotting_tables`. Plan written 2026-12-29.

**Goal:** replace the outdated JavaScript libraries in `views/javascript` while
keeping the same features and look, with no noticeable slowdown.

## Status

| Step | Description | Status | Date | Commit |
|---|---|---|---|---|
| 0 | Record a baseline | Done, not committed | 2026-12-29 | |
| 1 | Highcharts 2.3.3 to 13.1.1 | Not started; needs the license decision | | |
| 2 | Remove Bootstrap's JavaScript | Not started | | |
| 3 | DataTables 1.13.11 to 3.1.8 | Not started | | |
| 4 | Remove jQuery | Not started | | |
| 5 | Clean up and deploy | Not started | | |

## Open decision

- [ ] **Does the Highcharts license cover this site?** Version 13 is free only
  for non-commercial use, under the terms at
  <https://www.highcharts.com/license-eula>. If it does, use Highcharts, which
  needs the fewest changes. If not, uPlot (MIT license) is the fallback, but
  its tooltips, legend and shaded bands would need custom code.

  Decision:

## Starting point

Versions and advisories were checked on 2026-12-29 against the npm registry and
the OSV vulnerability database.

| Library | In use | Latest | Known issues in the version in use |
|---|---|---|---|
| jQuery | 3.7.1 | 4.1.0 | None |
| DataTables | 1.13.11 | 3.1.8 | None |
| Bootstrap | 2.1.1 CSS, 2012 JS | 5.3.9 | 4 moderate (cross-site scripting) |
| Highcharts | 2.3.3 | 13.1.1 | 4 high (3 cross-site scripting, 1 regex denial of service) |

A read of the current code found no route for a user to trigger these issues.

jQuery was upgraded from 1.12.4 to 3.7.1 in commit 2940673. That fixed
CVE-2020-11023, CVE-2020-11022, CVE-2019-11358 and CVE-2015-9251, all of them
cross-site scripting issues. Old copies may still be on the live server (see
step 5).

## Steps

Make each step its own commit, so that it can be reverted separately. When a
step adds, removes or renames a library file, update `views/layout.tpl` and the
file lists in the `Makefile` in the same commit.

### Step 0: Record a baseline

There are no front-end tests, so later steps are compared with this record.

- [x] For APF, HIRES, LRIS, Kast (d46 and d55) and DEIMOS: inputs used, both
  plots, the counts table, the Help box and the CSV file
- [x] APF: the exposure meter and I2 counts tables
- [x] One error case: a non-numeric magnitude
- [x] Any errors already in the browser console

Baseline location: `tests/baseline`, written by `tests/capture_pages.py`.

To compare after a step, start the app with `python3 web_s2n.wsgi -d -l`, then:

    ~/playwright_env/bin/python tests/capture_pages.py /tmp/after
    diff -r tests/baseline /tmp/after

The `summary.json` and `table.csv` files repeat exactly between runs, so look
into any difference in them. Screenshots can differ by invisible amounts, so
compare those by eye.

### Step 1: Highcharts 2.3.3 to 13.1.1

- [ ] Replace `defaultSeriesType` with `type`
- [ ] Replace `zoomType` with `zooming: { type: ... }`
- [ ] Turn off the accessibility module warning explicitly
- [ ] Point markers: the baseline draws one on every point. Decide whether to
  keep them or show plain lines, then set it explicitly
- [ ] Match fonts and colors to the baseline
- [ ] Check drag-zoom, tooltips and the legend on both plots
- [ ] Check the shaded dichroic band on Kast (d46 and d55) and LRIS (D560)

### Step 2: Remove Bootstrap's JavaScript

It is used only for the Help box and five tooltips. Keep the Bootstrap 2 CSS:
moving to Bootstrap 5 would mean reworking the layout in all six templates.

- [ ] Replace the Help box with a native `<dialog>` in the five form templates
- [ ] Replace the tooltips with `title` attributes
- [ ] Delete `bootstrap.min.js`
- [ ] Check that Help opens on all five pages, and closes with the x, Escape
  and a click outside the box
- [ ] Check the tooltips on LRIS, Kast and the binning menus

### Step 3: DataTables 1.13.11 to 3.1.8

Version 3 does not need jQuery.

- [ ] Replace `$(...).dataTable(...)` with `new DataTable(...)`
- [ ] Use the current option names: `columns`, `title`, `data`, `paging`,
  `searching`, `info`, `ordering`, `lengthChange`, `autoWidth`
- [ ] Check sorting, row counts and appearance of the counts table
- [ ] Check the exposure tables: shown for APF, hidden for the others

### Step 4: Remove jQuery

After steps 1 to 3, only `doublespec_plot.js` uses it.

- [ ] Replace the show/hide, click, change and page-ready code with plain
  JavaScript
- [ ] Ignore missing elements, as jQuery does. The code names IDs that no
  template has (`#cvsbtn`, `#ctsoverview`, `#s2noverview`), and only LRIS and
  Kast have `#disp`, `#obj`, `#exp` and `#ccd`
- [ ] Show `#bysy_indicator` with an explicit `display: block`, because
  `busy.css` hides it
- [ ] Delete `jquery-3.7.1.min.js`
- [ ] Repeat the full baseline, with no new console errors

### Step 5: Clean up and deploy

- [ ] Update the JavaScript section of `doc/dependencies`
- [ ] Run `make install`
- [ ] Delete old files from `views/javascript` on the server, because
  `make install` does not remove them. Look for `jquery-1.12.4.min.js`,
  `jquery-1.8.2.min.js`, `jquery.form.js` and the files removed above
- [ ] Check all five pages on the live server

## Expected effect on speed

- **Download:** compressed JavaScript grows from about 115 KB to 148 KB, mostly
  because Highcharts grows from 45 KB to 102 KB.
- **Drawing:** the largest response measured was 651 points per series, so no
  noticeable change is expected.

## Progress log

Add new entries at the top: the date, what was done, what was checked, and
anything that differed from the plan.

### 2026-12-29

- Step 0 done. Captured seven cases twice; the text and CSV output matched
  exactly. No application code changed.
- Existing behavior found, to allow for when comparing:
  - Escape does not close the Help box; the x and a click outside do. Step 2
    should fix this.
  - After a bad magnitude, the page shows the alert, then draws an empty plot
    and logs two console errors (`<text> attribute y: Expected length, "NaN"`).
    The other six cases log none.
  - The y-axis title on the APF counts plot is partly cut off.
  - The plots draw a marker on every point. The plan had said to turn markers
    off, which would change the look, so step 1 now lists it as a choice.
- Plan written.
