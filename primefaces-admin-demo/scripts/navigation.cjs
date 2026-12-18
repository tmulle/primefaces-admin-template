// Use the demo's nested examples to exercise the same navigation as the generated starter.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || 'chrome'});
    try {
        const page = await browser.newPage({baseURL: process.env.BASE_URL || 'http://127.0.0.1:8083'});
        page.setDefaultTimeout(7000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        // Slow initialization to expose any frame painted with the wrong navigation geometry.
        await page.route('**/*layout.js*', async route => {
            await new Promise(resolve => setTimeout(resolve, 300));
            await route.continue();
        });
        await page.addInitScript(() => {
            window.navigationFrames = new Set();
            function measure() {
                if (document.querySelector('.layout-content')) {
                    const positions = ['.brand', '.brand span', '.layout-content']
                        .map(selector => Math.round(document.querySelector(selector).getBoundingClientRect().left));
                    window.navigationFrames.add(positions.join(','));
                }
                if (!document.querySelector('[data-nav-ready]')) requestAnimationFrame(measure);
            }
            requestAnimationFrame(measure);
        });
        await page.goto('/index.xhtml');
        await page.waitForLoadState('networkidle');
        const nav = page.locator('#portal-navigation');
        const trigger = page.locator('#menu-button');
        const examples = page.locator('#m_components > summary');
        for (const mode of ['static', 'overlay', 'popup', 'horizontal']) {
            await page.setViewportSize({width: 1440, height: 900});
            await page.click('#layout-config-button');
            await page.locator('[id="config-form:menuMode"] input[value="' + mode + '"]')
                .evaluate(input => document.querySelector('label[for="' + input.id + '"]').click());
            await page.waitForSelector('.layout-menu-' + mode);
            await page.click('.pref-save');
            await page.waitForSelector('#preferences', {state: 'hidden'});
            await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
            await page.reload({waitUntil: 'networkidle'});
            const frames = await page.evaluate(() => [...window.navigationFrames]);
            assert.equal(frames.length, 1, mode + ' shifted during startup: ' + frames.join(' -> '));
            if (mode === 'popup' || mode === 'overlay') await trigger.click();
            await nav.waitFor();
            assert.equal(await nav.locator('hr.menu-divider').isVisible(), mode !== 'horizontal');
            assert.ok(await nav.locator('hr.menu-divider + #m_about:last-child').isVisible());
            if (!(await page.locator('#m_table').isVisible())) await examples.press('Enter');
            await page.locator('#m_table').waitFor();
            const gap = await page.locator('#m_table').evaluate(item =>
                item.getBoundingClientRect().top - item.previousElementSibling.getBoundingClientRect().bottom);
            const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
            assert.ok(Math.abs(gap - rem / 4) < 1, mode + ' row gap: ' + gap);
            if (mode !== 'horizontal') {
                const parent = await examples.boundingBox();
                const child = await page.locator('#m_notices').boundingBox();
                assert.ok(Math.abs(child.y - parent.y - parent.height - rem / 4) < 1);
            }
            assert.equal(await nav.evaluate(el => el.classList.contains('p-backdrop-overlay')), mode !== 'horizontal');
            assert.equal(await nav.locator('.flyout.p-backdrop-overlay').count(), mode === 'horizontal' ? 1 : 0);
            if (!(await page.locator('#m_404').isVisible())) await page.locator('#m_errors > summary').click();
            await page.locator('#m_404').waitFor();
            // Error preview pages use a separate template. Exercise the active path
            // on the existing three-level menu without leaving the shell.
            {
                const nested = page.locator('#m_errors > summary');
                const leaf = page.locator('#m_404');
                const bar = item => item.evaluate(el => getComputedStyle(el).boxShadow !== 'none');
                await leaf.evaluate(el => el.setAttribute('aria-current', 'page'));
                assert.equal(await bar(examples), false);
                assert.equal(await bar(nested), false);
                assert.equal(await bar(leaf), true);
                if (mode !== 'horizontal') {
                    const x = async item => (await item.boundingBox()).x;
                    const indent = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
                    assert.equal(await x(nested) - await x(examples), indent);
                    assert.equal(await x(leaf) - await x(nested), indent);
                }
                await nested.click();
                assert.equal(await bar(nested), true);
                await examples.click();
                assert.equal(await bar(examples), true);
                await examples.click();
                await nested.click();
                await leaf.evaluate(el => el.removeAttribute('aria-current'));
            }
            await page.locator('#m_errors > summary').click();
            await page.locator('#m_404').waitFor({state: 'hidden'});
            if (mode === 'horizontal') {
                await examples.press('Escape');
                assert.equal(await page.locator('#m_table').isVisible(), false);
            }
            await page.setViewportSize({width: 375, height: 810});
            await nav.waitFor({state: 'hidden'});
            await trigger.press('Enter');
            await nav.waitFor();
            await trigger.press('Escape');
            await nav.waitFor({state: 'hidden'});
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
            console.log(mode, 'navigation passed');
        }
        await page.setViewportSize({width: 1440, height: 900});
        await examples.click();
        await page.click('#m_table');
        await page.waitForURL('**/examples/datatable.xhtml');
        await page.locator('#m_table[aria-current="page"]').waitFor({state: 'attached'});
        await page.goto('/examples/notifications.xhtml');
        await page.mouse.move(0, 0);
        await page.locator('#m_notices[aria-current="page"]').waitFor({state: 'attached'});
        assert.equal(await nav.locator('[aria-current]').count(), 1);
        const highlight = locator => locator.evaluate(element => {
            const style = getComputedStyle(element);
            return [style.backgroundColor, style.boxShadow, style.fontWeight];
        });
        const selected = await highlight(examples);
        assert.notEqual(selected[1], 'none');
        assert.notDeepEqual(selected, await highlight(page.locator('#m_dashboard')));
        await examples.click();
        await page.mouse.move(0, 0);
        await page.locator('#m_notices').waitFor();
        assert.deepEqual(await highlight(page.locator('#m_notices')), selected);
        assert.deepEqual(await highlight(examples), [selected[0], 'none', selected[2]]);
        await examples.press('Escape');
        await page.locator('#m_notices').waitFor({state: 'hidden'});
        assert.deepEqual(await highlight(examples), selected);
        await page.click('#layout-config-button');
        await page.click('[data-tc-preset=glass]');
        await page.waitForFunction(() => getComputedStyle(document.documentElement)
            .getPropertyValue('--p-overlay-backdrop-filter').includes('blur('));
        await page.click('.pref-save');
        await page.waitForSelector('#preferences', {state: 'hidden'});
        await examples.click();
        const flyout = nav.locator('.flyout');
        await flyout.waitFor();
        const filters = await nav.evaluate(el => [
            getComputedStyle(el, '::before').backdropFilter,
            getComputedStyle(el).backdropFilter,
            getComputedStyle(el.querySelector('.flyout')).backdropFilter
        ]);
        assert.match(filters[0], /blur/);
        assert.equal(filters[1], 'none');
        assert.match(filters[2], /blur/);
        console.log('Glass navigation and overlay filters', filters);
        assert.deepEqual(errors, []);
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
