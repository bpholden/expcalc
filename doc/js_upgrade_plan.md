# JavaScript upgrade plan

Branch: `new_js_plotting_tables`. Plan written 2026-12-29.

**Goal:** replace the outdated JavaScript libraries in `views/javascript` while
keeping the same features and look, with no noticeable slowdown.

## Status

| Step | Description | Status | Date | Commit |
|---|---|---|---|---|
| 0 | Record a baseline | Done | 2026-12-29 | 67fa9e1 |
| 1 | Replace Highcharts with uPlot 1.6.32 | Done | 2026-12-30 | ff8f16c |
| 2 | Remove Bootstrap's JavaScript | Done | 2026-12-30 | 0410c5e |
| 3 | DataTables 1.13.11 to 3.1.8 | Done | 2026-12-30 | b3f2b5e |
| 4 | Remove jQuery | Done, not committed | 2026-12-31 | |
| 5 | Clean up and deploy | In progress | | |

## Plotting library decision

**Decided 2026-12-30: use uPlot** (MIT license) instead of upgrading
Highcharts. The free Highcharts license
(<https://www.highcharts.com/license-eula>) limits university use to formal
instructional programs and forbids redistribution, so it did not appear to
cover this site. D3 was also considered, but needs much more custom code.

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

The captures are written by `tests/capture_pages.py` and are not kept in git.
Before starting a step, start the app with `python3 web_s2n.wsgi -d -l` and
record the current state; repeat after the change and compare:

    ~/playwright_env/bin/python tests/capture_pages.py /tmp/before
    ~/playwright_env/bin/python tests/capture_pages.py /tmp/after
    diff -r /tmp/before /tmp/after

The `summary.json` and `table.csv` files repeat exactly between runs, so look
into any difference in them. Screenshots can differ by invisible amounts, so
compare those by eye.

### Step 1: Replace Highcharts with uPlot 1.6.32

- [x] Add uPlot's script, CSS and license file; delete `highcharts.js`
- [x] Draw both plots with uPlot, as plain lines without point markers
- [x] Add a floating tooltip, the dichroic band and a "Reset zoom" button
- [x] Check drag-zoom, both ways of resetting it, tooltips and the legend
- [x] Check the shaded dichroic band on Kast (d46 and d55) and LRIS (D560)

### Step 2: Remove Bootstrap's JavaScript

It is used only for the Help box and five tooltips. Keep the Bootstrap 2 CSS:
moving to Bootstrap 5 would mean reworking the layout in all six templates.

- [x] Replace the Help box with a native `<dialog>` in the five form templates
- [x] Replace the tooltips with `title` attributes
- [x] Delete `bootstrap.min.js`
- [x] Check that Help opens on all five pages, and closes with the x, Escape
  and a click outside the box
- [x] Check the tooltips on LRIS, Kast and the binning menus

### Step 3: DataTables 1.13.11 to 3.1.8

Version 3 does not need jQuery.

- [x] Replace `$(...).dataTable(...)` with `new DataTable(...)`
- [x] Use the current option names: `columns`, `title`, `data`, `paging`,
  `searching`, `info`, `ordering`, `lengthChange`, `autoWidth`
- [x] Check sorting, row counts and appearance of the counts table
- [x] Check the exposure tables: shown for APF, hidden for the others

### Step 4: Remove jQuery

After steps 1 to 3, only `doublespec_plot.js` uses it.

- [x] Replace the show/hide, click, change and page-ready code with plain
  JavaScript
- [x] Ignore missing elements, as jQuery does. The code names IDs that no
  template has (`#cvsbtn`, `#ctsoverview`, `#s2noverview`), and only LRIS and
  Kast have `#disp`, `#obj`, `#exp` and `#ccd`
- [x] Show `#bysy_indicator` with an explicit `display: block`, because
  `busy.css` hides it
- [x] Delete `jquery-3.7.1.min.js`
- [x] Repeat the full baseline, with no new console errors

### Step 5: Clean up and deploy

- [x] Update the JavaScript section of `doc/dependencies`
- [ ] Run `make install`
- [ ] Delete old files from `views/javascript` on the server, because
  `make install` does not remove them. Look for `jquery-1.12.4.min.js`,
  `jquery-1.8.2.min.js`, `jquery.form.js`, `highcharts.js`,
  `bootstrap.min.js`, `jquery.dataTables.min.js` and
  `jquery-3.7.1.min.js`
- [ ] Check all five pages on the live server

## Expected effect on speed

- **Download:** compressed JavaScript was about 115 KB. Step 1 brings it to
  about 93 KB, and finishing steps 2 to 4 should bring it to about 68 KB.
- **Drawing:** the largest response measured was 651 points per series, so no
  noticeable change is expected.

## Progress log

Add new entries at the top: the date, what was done, what was checked, and
anything that differed from the plan.

### 2026-12-31

- Step 4 done. `doublespec_plot.js` uses plain JavaScript and
  `jquery-3.7.1.min.js` is deleted. No old library is left except Bootstrap's
  CSS.
- Checked all seven cases against the previous commit: the text and CSV output
  is identical, with no console errors. Also the same on APF and Kast: the
  "Computing ..." message, switching between views, and the alerts when the
  server returns an error or can't be reached.
- Compressed JavaScript is now about 69 KB, down from about 115 KB.
- Fixed an existing problem: on APF, editing a field hid the exposure meter
  table but left the old I2 counts table showing. Both are now hidden.
- Step 5 started: `doc/dependencies` now lists the libraries in use.

### 2026-12-30

- Step 3 done. `jquery.dataTables.min.js` is replaced by `dataTables.min.js`
  (3.1.8, checked against npm's checksum).
- Checked all seven cases against the previous commit: same table contents, row
  counts, CSV files and exposure tables, and no console errors.
- Two version 3 defaults are overridden to keep the old behavior: the counts
  table would fill the page width, and a third click on a heading would turn
  sorting off.
- Small differences that remain: the "Wavelength (Angstroms)" heading is on one
  line, so that column is wider, and rows with equal values can sort in a
  different order.
- Compressed JavaScript is about 99 KB until step 4 removes jQuery, because
  version 3 includes its own replacement for the parts of jQuery it used.
- Step 2 done. The Help box is now a native `<dialog>`, and the tooltips are
  `title` attributes, so they use the browser's own style and short delay.
  `bootstrap.min.js` is deleted; the Bootstrap CSS stays.
- Checked all seven cases. The only change in the text output is that Escape
  now closes the Help box. `tests/baseline` was updated to match.
- Existing problem, not changed: in a browser window shorter than about 500
  pixels, the top of the Help box is cut off. Escape and clicking outside still
  close it.
- On request, the Kast and LRIS signal-to-noise plots now draw the blue side in
  blue and the red side in red. The color changes where obscalc switches sides:
  4600 A for d46, 5500 A for d55 and 5600 A for D560. The dichroic band is grey
  on both plots. The counts plots use the same blue and red for the object,
  with the sky in black (for all instruments) and the read noise in grey.
  `tests/baseline` was updated to match.
- Step 1 done, using uPlot instead of Highcharts 13 (see the decision above).
- Checked all seven cases. The tables, CSV files, buttons and Help box match
  the Highcharts baseline, and there are no console errors. The two errors
  after a bad magnitude are gone.
- Intended differences in the plots: no point markers; the legend is below the
  plot; the tooltip shows the nearest curve from anywhere in the plot and, on
  the counts plot, names it; the y axis starts at 0 instead of below it; and
  the y-axis title is no longer cut off.
- `tests/baseline` now holds the uPlot version, for checking steps 2 to 4. The
  Highcharts version is in commit 67fa9e1.
- Existing problem found, not changed: after editing a field with the page
  scrolled down, the first click on "Compute exposure" can be missed. Leaving
  the field hides the plots, and the page jumps during the click. The original
  code does the same.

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
