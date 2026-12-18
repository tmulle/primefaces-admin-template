// Exercise Save and Cancel independently of the PrimeFaces theme editor.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({ baseURL: process.env.BASE_URL || 'http://127.0.0.1:8082', locale: 'en-US' });
        page.setDefaultTimeout(9000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const idle = () => page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        const open = () => page.click('#layout-config-button');
        const layout = () => page.locator('.layout-wrapper').evaluate(wrapper =>
            ['static', 'overlay', 'popup', 'horizontal'].find(mode => wrapper.classList.contains('layout-menu-' + mode)));
        const choose = async (id, value) => {
            await page.locator('[id="config-form:' + id + '"] input[value="' + value + '"]')
                .evaluate(input => document.querySelector('label[for="' + input.id + '"]').click());
            await idle();
        };
        await page.goto('/index.xhtml');
        await page.waitForLoadState('networkidle');
        await open();
        assert.equal(await page.locator('[id="config-form:navigation"]').count(), 0);
        const scheme = value => page.locator('input[name="admin-scheme"][value="' + value + '"]');
        const currentScheme = () => page.evaluate(() => document.documentElement.style.colorScheme);
        assert.equal(await scheme('system').isChecked(), true);
        await scheme('dark').check();
        assert.equal(await currentScheme(), 'dark');
        const initial = await layout();
        const preview = initial === 'overlay' ? 'popup' : 'overlay';
        await choose('menuMode', preview);
        assert.equal(await layout(), preview);
        await page.click('[id$=":language_label"]');
        await page.click('li[data-label="Español (España)"]');
        await idle();
        assert.equal((await page.locator('.pref-save').innerText()).trim(), 'Guardar');
        await page.click('.pref-cancel');
        await idle();
        assert.equal(await layout(), initial);
        assert.equal(await currentScheme(), '');
        assert.equal(await page.locator('html').getAttribute('lang'), 'en-US');
        await open();
        await scheme('light').check();
        assert.equal(await currentScheme(), 'light');
        await choose('menuMode', 'static');
        await page.click('.pref-save');
        await idle();
        await page.context().clearCookies();
        await page.goto('/index.xhtml');
        await page.waitForLoadState('networkidle');
        assert.equal(await layout(), 'static');
        assert.equal(await currentScheme(), 'light');
        await page.click('.scheme-toggle');
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        assert.equal(await currentScheme(), 'dark');
        await page.context().clearCookies();
        await page.reload({waitUntil: 'networkidle'});
        assert.equal(await currentScheme(), 'dark');
        await open();
        assert.equal(await scheme('dark').isChecked(), true);
        await choose('menuMode', 'popup');
        assert.equal(await layout(), 'popup');
        await page.keyboard.press('Escape');
        await idle();
        assert.equal(await layout(), 'static');
        assert.equal(await currentScheme(), 'dark');
        await open();
        await page.click('.pref-save');
        await idle();
        assert.equal(await currentScheme(), 'dark');
        assert.deepEqual(errors, []);
        console.log('Language preview, layout save, new session and cancellation passed.');
    } finally {
        await browser.close();
    }
})();
