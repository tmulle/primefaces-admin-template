// The archetype sets the expected challenge when generating the application.
const auth = 'none';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({ locale: 'en-US', baseURL: process.env.BASE_URL || 'http://127.0.0.1:8082' });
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
        await page.click('#m_about');
        await page.waitForURL('**/about.xhtml');
        if (process.env.EXPECTED_ADMIN_VERSION) {
            assert.equal(await page.innerText('#coreVersion'), process.env.EXPECTED_ADMIN_VERSION);
            assert.equal(await page.innerText('#quarkusVersion'), process.env.EXPECTED_QUARKUS_VERSION);
            assert.equal(await page.innerText('#applicationVersion'), process.env.EXPECTED_APP_VERSION);
        }
        for (const id of ['javaRuntime', 'operatingSystem']) {
            assert.ok((await page.innerText('#' + id)).trim(), id);
        }
        for (const id of ['heapUsed', 'heapAvailable', 'heapMaximum']) {
            assert.match(await page.innerText('#' + id), /^\d.*B$/, id);
        }
        assert.equal(await page.innerText('#applicationVersion'), await page.innerText('.footer span:last-child'));
        for (const id of ['quarkusVersion', 'primeFacesVersion', 'coreVersion', 'javaVersion']) {
            assert.match(await page.innerText('#' + id), /^\d/, id);
        }
        await visit('/index.xhtml');
        await page.waitForLoadState('networkidle');
        const themeLibrary = () => page.locator('link[href*="theme.css"][href*="ln=primefaces-"]')
            .evaluate(link => new URL(link.href).searchParams.get('ln'));
        const configured = await themeLibrary();
        if (process.env.EXPECTED_THEME) assert.equal(configured, 'primefaces-' + process.env.EXPECTED_THEME);
        // A configurator cookie from another localhost app must not change this portal.
        const foreign = configured === 'primefaces-glass' ? 'aura' : 'glass';
        await page.context().addCookies([{ url: page.url(), name: 'primefaces.theme', value: foreign }]);
        await page.reload({ waitUntil: 'networkidle' });
        assert.equal(await themeLibrary(), configured);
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
        if (process.env.EXPECTED_APP_NAME) {
            assert.equal(await page.locator('.brand span').innerText(), process.env.EXPECTED_APP_NAME);
            assert((await page.locator('h1').innerText()).includes(process.env.EXPECTED_APP_NAME));
        }
        // Packaged applications omit the welcome card's development shortcuts.
        const shortcut = page.locator('.layout-content').getByRole('button', { name: 'Preferences' });
        const steps = page.locator('#next-steps');
        if (await shortcut.count()) {
            assert.equal(await steps.locator('h2').innerText(), 'Next steps');
            assert.equal(await steps.locator('a[href^="https://"]').count(), 3);
            for (const [guide, section] of [
                ['ARCHITECTURE.md', 'settings'],
                ['Configuration examples', 'configuration-examples'],
                ['docs/cookbook.md', 'add-a-page'],
                ['docs/themes.md', 'install-your-own-theme'],
                ['SECURITY.md', auth === 'none' ? 'choose-an-identity-store' : 'development-accounts']
            ]) {
                const opened = page.waitForEvent('popup');
                await steps.getByRole('link', { name: guide, exact: true }).click();
                const tab = await opened;
                await tab.getByRole('heading').and(tab.locator('#' + section)).waitFor();
                if (section === 'settings') {
                    await tab.getByText('app.layout.menu-mode', { exact: true }).first().waitFor();
                }
                assert.equal(new URL(tab.url()).hash, '#' + section);
                if (guide === 'docs/cookbook.md') {
                    await tab.locator('a[href="../ARCHITECTURE.md#notifications"]').click();
                    await tab.locator('h2#notifications').waitFor();
                }
                await tab.close();
            }
            assert.equal((await page.request.get('/guides/pom.xml')).status(), 404);
            await shortcut.click();
        } else {
            assert.equal(await steps.count(), 0);
            assert.equal((await page.request.get('/guides/SECURITY.md')).status(), 404);
            assert.equal((await page.request.get('/guides/ARCHITECTURE.md')).status(), 404);
            await page.click('#layout-config-button');
        }
        await page.locator('#preferences').waitFor();
        assert.equal(await page.locator('.p-themeconfigurator').count(), 0);
        assert.equal(await page.locator('.layout-options').count(), 1);
        await page.click('.layout-config-close');
        await visit('/empty.xhtml');
        await page.click('#user-display');
        await page.locator('.username', { hasText: 'Guest' }).waitFor();
        assert.equal(await page.locator('.account .pi-sign-in').count(), auth === 'none' ? 0 : 1);
        assert.equal(await page.locator('.account .pi-sign-out').count(), 0);
        await visit('/login.xhtml');
        assert.equal(await page.locator('#j_username').count(), auth === 'form' ? 1 : 0);
        for (const path of ['/profile.xhtml', '/profile.jsf', '/admin/index.xhtml', '/admin/index.jsf']) {
            const response = await page.request.get(path, { maxRedirects: 0 });
            if (auth === 'form' || auth === 'oidc') {
                assert([302, 303].includes(response.status()), path + ' must redirect to login');
                assert.match(response.headers().location, auth === 'form' ? /login[.]xhtml/ : /[?&]client_id=/);
            } else {
                assert([401, 403].includes(response.status()), path + ' returned ' + response.status());
                assert.equal(/^Basic/i.test(response.headers()['www-authenticate'] || ''), auth === 'basic');
            }
        }
        assert.deepEqual(errors, []);
        console.log('Guest navigation and protected pages passed.');
    } finally {
        await browser.close();
    }
})();
