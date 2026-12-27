// Observe the actual document before the body scripts can initialize the preference editor.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const demo = process.argv[2] === 'demo';
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({
            baseURL: process.env.BASE_URL, locale: 'en-US', colorScheme: 'light'
        });
        page.setDefaultTimeout(10000);
        // Simulate a cold load so an initially open menu cannot hide behind fast startup.
        await page.route('**/*layout.js*', async route => {
            await new Promise(resolve => setTimeout(resolve, 300));
            await route.continue();
        });
        await page.addInitScript(() => {
            window.startupOverlays = new Set();
            function sample() {
                for (const el of document.querySelectorAll('#topbar-menu, #preferences, .layout-ajax-loader-icon')) {
                    if (el.getClientRects().length) window.startupOverlays.add(el.id || el.className);
                }
                if (document.readyState !== 'complete') requestAnimationFrame(sample);
            }
            requestAnimationFrame(sample);
            const observe = new MutationObserver(() => {
                if (!document.body) return;
                observe.disconnect();
                const link = document.querySelector('link[href*="theme.css"][href*="ln=primefaces-"]');
                window.initialAppearance = {
                    scheme: document.documentElement.style.colorScheme,
                    preset: new URL(link.href).searchParams.get('ln')
                };
                requestAnimationFrame(() => {
                    const style = getComputedStyle(document.body);
                    window.firstFrame = [style.backgroundColor, style.backgroundImage];
                });
            });
            observe.observe(document, { childList: true, subtree: true });
        });
        const visit = path => page.goto(path, { waitUntil: 'networkidle' });
        await visit('/index.xhtml');
        assert.equal(await page.evaluate(() => typeof window.connectAdminConfigurator === 'function'), demo,
            'Only portals with theme preferences enabled should load the configurator adapter');
        const checkStartup = async () => {
            assert.deepEqual(await page.evaluate(() => [...window.startupOverlays]), []);
            assert.ok(await page.locator('#topbar-menu').isHidden());
        };
        await checkStartup();
        await page.reload({ waitUntil: 'networkidle' });
        await checkStartup();
        await page.click('#user-display');
        await page.locator('#topbar-menu').waitFor();
        await page.click('#user-display');
        await page.locator('#topbar-menu').waitFor({ state: 'hidden' });
        const preset = demo ? 'primefaces-ocean' : await page.evaluate(() => window.initialAppearance.preset);
        await page.click('#layout-config-button');
        if (demo) {
            await page.click('[data-tc-preset=ocean]');
            await page.click('[data-tc-setting=scheme] input[value=dark] + label');
        } else {
            await page.check('input[name="admin-scheme"][value="dark"]');
        }
        await page.click('.pref-save');
        await page.waitForFunction(() => !document.querySelector('#preferences.layout-config-active')
            && PrimeFaces.ajax.Queue.isEmpty());
        async function check(path, scheme) {
            await visit(path);
            assert.deepEqual(await page.evaluate(() => window.initialAppearance), { scheme, preset }, path);
            const final = await page.evaluate(() => {
                const style = getComputedStyle(document.body);
                return [style.backgroundColor, style.backgroundImage];
            });
            assert.deepEqual(await page.evaluate(() => window.firstFrame), final, path);
            assert.equal(await page.evaluate(() => document.documentElement.style.colorScheme), scheme);
        }
        await check('/about.xhtml', 'dark');
        await page.click('.scheme-toggle');
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await check('/index.xhtml', 'light');
        await page.click('.scheme-toggle');
        await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
        await check('/errors/403.xhtml', 'dark');
        // A new server session must recover the browser's saved appearance without the sidebar.
        await page.context().clearCookies();
        await page.evaluate(() => sessionStorage.clear());
        await check('/index.xhtml', 'dark');
        console.log(preset, 'saved appearance and quick switches matched the first frame');
    } finally {
        await browser.close();
    }
})();
