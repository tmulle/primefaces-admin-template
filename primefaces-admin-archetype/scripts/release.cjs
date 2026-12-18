// Browser checks against packaged applications. Only use isolated local test instances.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const [mode, scenario] = process.argv.slice(2);
const baseURL = process.env.BASE_URL;
assert.equal(new URL(baseURL).hostname, '127.0.0.1');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({ baseURL, locale: 'en-US' });
        page.setDefaultTimeout(9000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const response = await page.goto('/index.xhtml', { waitUntil: 'networkidle' });
        assert.equal(response.status(), 200);
        assert.equal(response.headers()['x-content-type-options'], 'nosniff');
        assert.match(response.headers()['content-security-policy'], /frame-ancestors 'self'/);
        assert.equal(response.headers()['referrer-policy'], 'strict-origin-when-cross-origin');
        assert.equal(await page.locator('#next-steps').count(), 0);
        const session = (await page.context().cookies()).find(cookie => cookie.name === 'ADMINSESSIONID');
        assert(session?.httpOnly, 'The Faces session cookie must be HttpOnly');
        for (const path of ['/guides/SECURITY.md', '/errors/500.xhtml', '/missing.xhtml']) {
            const missing = await page.request.get(path);
            assert.equal(missing.status(), 404, path);
            assert.doesNotMatch(await missing.text(), /java\.lang\.|StackTrace|user-demo|admin-demo|both-demo/);
        }
        // Test only the local generated application's known development fixture.
        if (mode === 'form') {
            const denied = await page.request.post('/j_security_check', {
                form: { j_username: 'alex', j_password: 'user-demo' }, maxRedirects: 0
            });
            assert.match(denied.headers().location || '', /login[.]xhtml[?]failed=true/);
        } else if (mode === 'basic') {
            const denied = await page.request.get('/profile.xhtml', {
                headers: { authorization: 'Basic ' + Buffer.from('alex:user-demo').toString('base64') }
            });
            assert.equal(denied.status(), 401);
        }
        const active = page.locator('#portal-navigation a[aria-current="page"]');
        const selection = () => active.evaluate(el => {
            const css = getComputedStyle(el);
            return {bar: css.boxShadow !== 'none', weight: css.fontWeight, background: css.backgroundColor};
        });
        const initial = await selection();
        assert.equal(initial.bar, true);
        assert.equal(initial.weight, '600');
        const override = await page.addStyleTag({content: ':root { --app-menu-indicator: none; }'});
        assert.deepEqual(await selection(), {...initial, bar: false});
        await override.evaluate(el => el.remove());
        assert.deepEqual(await selection(), initial);
        if (scenario === 'disabled') {
            assert.equal(await page.locator('#layout-config-button, #preferences, .account-preferences').count(), 0);
            await page.click('.scheme-toggle');
            await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        } else {
            for (const width of [1440, 768, 375]) {
                await page.setViewportSize({ width, height: 840 });
                await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1);
                const user = page.locator('#user-display');
                await user.press('Enter');
                assert.equal(await user.getAttribute('aria-expanded'), 'true');
                await user.press('Escape');
                assert.equal(await user.getAttribute('aria-expanded'), 'false');
                const gear = page.locator('#layout-config-button');
                await gear.press('Enter');
                await page.locator('.layout-config-close:focus').waitFor();
                await page.keyboard.press('Escape');
                await page.locator('#layout-config-button:focus').waitFor();
                await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
                if (width <= 768) {
                    const menu = page.locator('#menu-button');
                    await menu.press('Enter');
                    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
                    await menu.press('Escape');
                    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
                }
            }
        }
        assert.deepEqual(errors, []);
        console.log(mode, scenario, 'production checks passed');
    } finally {
        await browser.close();
    }
})();
