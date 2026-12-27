// Run against a fresh FORM demo. One browser context deliberately retains all guest storage.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
assert(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname));

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({ baseURL, locale: 'en-US', colorScheme: 'light' });
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const idle = () => page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        const ready = async () => {
            await page.waitForLoadState('networkidle');
            await page.waitForSelector('.dt-state[data-initialized=true]', { state: 'attached' });
            await idle();
        };
        const storage = () => page.evaluate(() => [{ ...localStorage }, { ...sessionStorage }]);
        const open = () => page.click('#layout-config-button');
        const finish = async action => {
            await page.click('.pref-' + action);
            await idle();
        };
        const login = async (user, password) => {
            await page.click('#user-display');
            await page.click('#account a:has(.pi-sign-in)');
            await page.fill('#j_username', user);
            await page.fill('#j_password', password);
            await page.click('form[action*="j_security_check"] button');
            await page.waitForURL('**/profile.xhtml');
            await ready();
            assert.equal(await page.innerText('.profile-summary strong'), user);
            assert.equal(await page.innerText('#preferences-provider'), 'InMemoryUserPreferencesStore');
        };
        const verify = async (language, preset, scheme) => {
            const actual = await page.evaluate(() => {
                const root = document.documentElement;
                return [root.lang, root.dataset.preset, root.style.colorScheme];
            });
            assert.deepEqual(actual, [language, preset, scheme]);
            assert.deepEqual(await storage(), guest);
        };
        const logout = async () => {
            await page.click('#user-display');
            await page.click('#account a:has(.pi-sign-out)');
            await page.waitForURL('**/index.xhtml');
            await ready();
            assert.equal(await page.innerText('.username'), 'Guest');
            await verify('en-US', 'lara', 'dark');
        };

        await page.goto('/index.xhtml');
        await ready();
        await open();
        await page.click('[data-tc-preset=lara]');
        await page.click('[data-tc-setting=scheme] input[value=dark] + label');
        await finish('save');
        const guest = await storage();
        await login('alex', 'user-demo');
        await verify('en-US', 'aura', '');
        await open();
        await page.click('[data-tc-preset=ocean]');
        await page.click('[data-tc-setting=scheme] input[value=light] + label');
        for (const [name, pattern] of [['date', 'yyyy/MM/dd'], ['clock', 'HH.mm.ss']]) {
            await page.click('[id$="dateTime:' + name + '_label"]');
            await page.locator('.dt-options:visible').getByText('Custom', { exact: true }).first().click();
            await idle();
            const input = page.locator('[id$="dateTime:' + (name === 'date' ? 'date' : 'time') + 'Pattern"]');
            await input.fill(pattern);
            await input.blur();
            await idle();
        }
        await page.click('[id$=":language_label"]');
        await page.click('li[data-label="Español (España)"]');
        await idle();
        await page.click('.pref-save');
        await page.waitForSelector('html[lang="es-ES"]');
        await ready();
        await verify('es-ES', 'ocean', 'light');
        await open();
        await page.click('[data-tc-preset=glass]');
        // A custom preferences page can expose the quick switch while the draft is open.
        await page.locator('.scheme-toggle').evaluate(button => button.click());
        await idle();
        await finish('cancel');
        await verify('es-ES', 'ocean', 'dark');
        assert.match(await page.locator('#session-panel dl time').first().innerText(),
            /^\d{4}\/\d{2}\/\d{2} \d{2}\.\d{2}\.\d{2}/);
        assert(await page.locator('[data-tc-setting=scheme] input[value=dark]').isChecked());
        await logout();

        await login('samantha', 'admin-demo');
        await verify('en-US', 'aura', '');
        await open();
        await page.click('[data-tc-preset=quarkus]');
        await page.click('[data-tc-setting=scheme] input[value=light] + label');
        await finish('save');
        await verify('en-US', 'quarkus', 'light');
        await logout();
        await login('alex', 'user-demo');
        await verify('es-ES', 'ocean', 'dark');
        assert.match(await page.locator('#session-panel dl time').first().innerText(),
            /^\d{4}\/\d{2}\/\d{2} \d{2}\.\d{2}\.\d{2}/);
        assert(await page.locator('[data-tc-setting=scheme] input[value=dark]').isChecked());
        await logout();
        await login('samantha', 'admin-demo');
        await verify('en-US', 'quarkus', 'light');
        await logout();
        assert.deepEqual(errors, []);
        console.log('Guest restoration, account isolation, storage and independent quick switches passed.');
    } finally {
        await browser.close();
    }
})();
