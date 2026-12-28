// Run against an isolated development instance with the sample accounts enabled.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({ locale: 'en-US', baseURL: process.env.BASE_URL || 'http://127.0.0.1:8083' });
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const visit = async (path, status = 200) => {
            const response = await page.goto(path, { timeout: 30000 });
            assert.equal(response.status(), status, path);
        };
        await visit('/index.xhtml');
        await page.waitForLoadState('networkidle');
        // A missing icon font leaves otherwise functional controls blank.
        const icon = page.locator('.pi:visible').first();
        await icon.waitFor();
        assert(await icon.evaluate(async element => {
            await document.fonts.ready;
            const glyph = getComputedStyle(element, '::before');
            return glyph.fontFamily.includes('primeicons') && !['none', 'normal', '""'].includes(glyph.content)
                && [...document.fonts].some(font => font.family.includes('primeicons') && font.status === 'loaded');
        }), 'Expected a visible PrimeIcons glyph and a loaded web font');
        assert(await page.locator('#user-display').evaluate(button => {
            const box = button.getBoundingClientRect();
            const icon = button.querySelector('.pi-user').getBoundingClientRect();
            return icon.width > 0 && icon.width < box.width
                && Math.abs(icon.left + icon.width / 2 - box.left - box.width / 2) < 1
                && Math.abs(icon.top + icon.height / 2 - box.top - box.height / 2) < 1;
        }), 'Center the guest icon in the account button');
        const stageIcons = page.locator('.request-stage-icon > .pi');
        assert.equal(await stageIcons.count(), 3);
        assert(await stageIcons.evaluateAll(icons => icons.every(icon => {
            const tile = icon.parentElement.getBoundingClientRect();
            const glyph = icon.getBoundingClientRect();
            return glyph.width > 0 && glyph.height > 0
                && Math.abs(glyph.left + glyph.width / 2 - tile.left - tile.width / 2) < 1
                && Math.abs(glyph.top + glyph.height / 2 - tile.top - tile.height / 2) < 1;
        })), 'Center each service request icon in its tile');
        const toggle = page.locator('.scheme-toggle');
        const target = await toggle.getAttribute('data-target');
        await toggle.click();
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), target);
        assert.notEqual(await toggle.getAttribute('data-target'), target);
        await page.reload({waitUntil:'networkidle'});
        assert.equal(await page.evaluate(() => document.documentElement.style.colorScheme), target);
        await toggle.click();
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        assert.equal(await toggle.getAttribute('data-target'), target);
        const open = () => page.click('#layout-config-button');
        const idle = () => page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        const finish = async action => {
            await page.click('.pref-' + action);
            await idle();
            await page.waitForSelector('#preferences:not(.layout-config-active)', { state: 'attached' });
        };
        const appearance = () => page.evaluate(() => {
            const style = getComputedStyle(document.documentElement);
            return [style.getPropertyValue('--p-primary-color'), getComputedStyle(document.body).backgroundColor];
        });
        await open();
        const checkPreset = async expected => {
            const choices = await page.locator('[data-tc-preset]').evaluateAll(buttons =>
                buttons.map(button => ({
                    name: button.dataset.tcPreset,
                    selected: button.getAttribute('aria-pressed') === 'true',
                    secondary: button.classList.contains('p-button-secondary'),
                    outlined: button.classList.contains('p-button-outlined')
                })));
            assert.deepEqual(choices.filter(c => c.selected).map(c => c.name), [expected]);
            for (const choice of choices) {
                assert.equal(choice.secondary, !choice.selected, choice.name);
                assert.equal(choice.outlined, !choice.selected, choice.name);
            }
        };
        const initial = await appearance();
        for (const preset of ['lara', 'nora', 'material', 'metal', 'aura', 'glass']) {
            await page.click('[data-tc-preset=' + preset + ']');
            await page.waitForFunction(preset => [...document.styleSheets].some(sheet =>
                sheet.href?.includes('ln=primefaces-' + preset + '&')), preset);
            await checkPreset(preset);
        }
        await page.click('[data-tc-surface=stone]');
        for (const value of ['quarkus', 'ocean']) {
            await page.click('[data-tc-preset=' + value + ']');
            await checkPreset(value);
            for (const scheme of ['dark', 'light']) {
                await page.click('[data-tc-setting=scheme] input[value=' + scheme + '] + label');
                const expected = value === 'quarkus'
                    ? ['rgb(248, 250, 252)', 'rgb(2, 6, 23)']
                    : ['rgb(237, 247, 248)', 'rgb(7, 30, 37)'];
                await page.waitForFunction(([theme, color]) => {
                    const style = getComputedStyle(document.body);
                    const background = theme === 'quarkus' ? style.backgroundImage.includes('radial-gradient')
                        : style.backgroundImage === 'none';
                    return background && style.backgroundColor === color;
                }, [value, expected[scheme === 'light' ? 0 : 1]]);
                if (value === 'quarkus') {
                    const fills = await page.locator('.request-stage-icon').evaluateAll(icons =>
                        icons.map(icon => getComputedStyle(icon).backgroundColor));
                    assert.equal(new Set(fills).size, 3);
                    for (const fill of fills) assert.match(fill, /0[.]12/);
                }
            }
            const before = await appearance();
            await page.click('[data-tc-primary][title=purple]');
            await page.click('[data-tc-surface=stone]');
            await page.waitForFunction(([primary, surface]) =>
                getComputedStyle(document.documentElement).getPropertyValue('--p-primary-color') !== primary
                && getComputedStyle(document.body).backgroundColor !== surface, before);
        }
        assert.equal(await page.evaluate(() => localStorage.getItem('primefaces.theme.settings')), null);
        await finish('cancel');
        assert.deepEqual(await appearance(), initial);
        await open();
        // M3 creates SelectOneButton widgets for these controls. Cancel replaces the editor.
        const density = page.locator('[data-tc-setting=density]');
        await density.locator('input[value=compact] + label').click();
        await page.waitForSelector('html[data-p-density=compact]');
        await density.locator('input[value=normal] + label').click();
        await page.waitForFunction(() => document.documentElement.dataset.pDensity !== 'compact');
        await page.click('[data-tc-preset=glass]');
        await page.click('[data-tc-primary][title=purple]');
        await page.click('[data-tc-surface=stone]');
        const saved = await appearance();
        await finish('save');
        await page.reload();
        await page.waitForLoadState('networkidle');
        assert.deepEqual(await appearance(), saved);
        assert.equal(await page.locator('[data-tc-surface=stone]').getAttribute('aria-pressed'), 'true');
        await open();
        await checkPreset('glass');
        await page.click('[data-tc-preset=lara]');
        await checkPreset('lara');
        await finish('cancel');
        await open();
        await checkPreset('glass');
        await page.click('[data-tc-preset=ocean]');
        await page.click('[data-tc-reset]');
        await page.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(237, 247, 248)');
        await page.click('.layout-config-close');
        await idle();
        assert.deepEqual(await appearance(), saved);
        await visit('/errors/403.xhtml');
        assert.deepEqual(await appearance(), saved);
        await visit('/index.xhtml');
        await open();
        await page.click('[data-tc-preset=ocean]');
        await page.click('[data-tc-setting=scheme] input[value=light] + label');
        await finish('save');
        await toggle.click();
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await visit('/about.xhtml');
        for (const id of ['javaRuntime', 'operatingSystem']) {
            assert.ok((await page.innerText('#' + id)).trim(), id);
        }
        for (const id of ['heapUsed', 'heapAvailable', 'heapMaximum']) {
            assert.match(await page.innerText('#' + id), /^\d.*B$/, id);
        }
        await page.waitForLoadState('networkidle');
        assert.equal(await toggle.getAttribute('data-target'), 'light');
        assert.equal(await page.evaluate(() => document.documentElement.style.colorScheme), 'dark');
        await open();
        await page.click('[data-tc-preset=quarkus]');
        await page.click('[data-tc-setting=scheme] input[value=light] + label');
        await finish('save');
        await page.reload();
        await page.waitForLoadState('networkidle');
        await checkPreset('quarkus');
        await visit('/errors/403.xhtml');
        await page.waitForFunction(() => getComputedStyle(document.body).backgroundColor === 'rgb(248, 250, 252)');
        await visit('/examples/datatable.xhtml');
        const rows = page.locator('tbody tr[data-ri]');
        await page.getByPlaceholder('Search requests').fill('lobby');
        await page.waitForFunction(() => document.querySelectorAll('tbody tr[data-ri]').length === 1);
        await rows.first().getByTitle('Edit').click();
        await page.fill('#editor\\:subject', 'Edited display');
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await page.getByText('Request saved', { exact: true }).filter({ visible: true }).first().waitFor();
        await page.getByPlaceholder('Search requests').fill('Edited display');
        const edited = rows.filter({ hasText: 'Edited display' });
        await edited.getByTitle('Delete').click();
        await page.locator('.p-confirmdialog-no').click();
        await edited.getByTitle('Delete').click();
        await page.locator('.p-confirmdialog-yes').click();
        await page.getByText('Request deleted', { exact: true }).filter({ visible: true }).first().waitFor();
        await page.getByPlaceholder('Search requests').fill('Edited display');
        await page.getByText('No matching requests.').waitFor();
        for (const [user, pass, status] of [['alex', 'user-demo', 403], ['samantha', 'admin-demo', 200]]) {
            await visit('/login.xhtml');
            assert.match(await page.locator('[aria-labelledby="demo-accounts"]').innerText(), /both-demo/);
            await page.fill('#j_username', user);
            await page.fill('#j_password', pass);
            await page.click('form[action*="j_security_check"] button');
            await page.waitForURL('**/profile.xhtml');
            const timeout = Number(await page.locator('#sessionCountdown').getAttribute('data-idle'));
            assert(timeout > 60);
            if (user === 'alex') await page.clock.install();
            await page.clock.fastForward((timeout - 50) * 1000);
            await page.getByRole('button', {name:'Stay signed in'}).click();
            await page.locator('#sessionCountdown').waitFor({ state: 'hidden' });
            await visit('/admin/index.xhtml', status);
            await visit('/admin/index.jsf', status);
            await visit('/index.xhtml');
            await page.click('#user-display');
            await page.locator('#account').getByText('Sign out', { exact: true }).click();
            await page.locator('.username', { hasText: 'Guest' }).waitFor();
        }
        assert.deepEqual(errors, []);
        console.log('Theme selection, filtering, editing, confirmation, renewal and both roles passed.');
    } finally {
        await browser.close();
    }
})();
