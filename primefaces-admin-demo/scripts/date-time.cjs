// Run with the default preferences panel enabled on a local development server.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
        const page = await browser.newPage({ baseURL, locale: 'en-US', timezoneId: 'America/New_York' });
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const visit = async () => {
            await page.goto('/index.xhtml');
            await page.locator('.dt-state[data-initialized="true"]').waitFor({ state: 'attached' });
            await page.click('#layout-config-button');
        };
        const select = async (name, label, filter) => {
            await page.click('[id$="dateTime:' + name + '_label"]');
            if (filter) await page.fill('.dt-options:visible input', filter);
            await page.locator('.dt-options:visible li').filter({ hasText: label }).first().click();
            await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
            assert(await page.locator('#preferences.layout-config-active').count());
        };
        const checkZone = async zone => {
            await page.locator('.dt-preview[data-zone="' + zone + '"]').waitFor();
            for (const stamp of await page.locator('time[data-local-time]').all()) {
                assert.equal(await stamp.getAttribute('data-zone'), zone);
            }
        };
        await visit();
        await checkZone('America/New_York');
        await select('mode', 'UTC');
        await checkZone('UTC');
        await select('mode', 'Custom time zone');
        await select('zone', 'Europe/Madrid', 'Madrid');
        await checkZone('Europe/Madrid');
        await select('date', 'Full');
        await select('clock', '24-hour');
        await page.locator('.dt-editor').getByText('Show seconds', { exact: true }).click();
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await page.locator('.dt-editor').getByText('Show time zone', { exact: true }).click();
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        const preview = page.locator('.dt-preview');
        assert.match(await preview.innerText(), /day, .*\d\d:\d\d:\d\d$/);
        for (const stamp of await page.locator('time[data-local-time]').all()) {
            assert.match(await stamp.innerText(), /day, .*\d\d:\d\d:\d\d$/);
        }
        await page.click('.pref-save');
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await page.context().clearCookies();
        await visit();
        await checkZone('Europe/Madrid');
        assert.match(await preview.innerText(), /day, .*\d\d:\d\d:\d\d$/);
        await select('clock', '12-hour');
        assert.match(await preview.innerText(), /[AP]M$/);
        await page.click('[id$="dateTime:reset"]');
        await checkZone('America/New_York');
        assert.match(await preview.innerText(), / · America\/New_York$/);
        await page.click('.pref-cancel');
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await page.click('#layout-config-button');
        await checkZone('Europe/Madrid');
        await page.click('.layout-config-close');
        // Simulate a privacy-restricted browser. The session must work without local storage.
        const restricted = await browser.newPage({ baseURL, locale: 'en-US' });
        await restricted.addInitScript(() => {
            Object.defineProperty(window, 'localStorage', { get() { throw new Error('Unavailable'); } });
            const resolve = Intl.DateTimeFormat.prototype.resolvedOptions;
            Intl.DateTimeFormat.prototype.resolvedOptions = function () {
                return { ...resolve.call(this), timeZone: undefined };
            };
        });
        restricted.on('pageerror', error => errors.push(error.message));
        await restricted.goto('/index.xhtml');
        await restricted.locator('.dt-state[data-initialized="true"]').waitFor({ state: 'attached' });
        assert.equal(await restricted.locator('.dt-preview').getAttribute('data-zone'), 'UTC');
        await restricted.click('#layout-config-button');
        await restricted.locator('.dt-editor').getByText('Show seconds', { exact: true }).click();
        await restricted.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await restricted.click('.pref-save');
        await restricted.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await restricted.reload();
        assert.match(await restricted.locator('.dt-preview').textContent(), /:\d\d:\d\d/);
        assert.deepEqual(errors, []);
        console.log('Date, time, browser, UTC, custom zone, persistence and reset passed.');
    } finally {
        await browser.close();
    }
})();
