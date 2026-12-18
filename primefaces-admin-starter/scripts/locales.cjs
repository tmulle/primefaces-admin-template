const assert = require('node:assert/strict');
const auth = 'none';
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8082';
        const page = await browser.newPage({ baseURL, locale: 'en-US', timezoneId: 'America/New_York' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.setDefaultTimeout(8000);
        const visit = async (path, status = 200) => {
            const response = await page.goto(path, { timeout: 30000 });
            assert.equal(response.status(), status, path);
            assert.doesNotMatch(await page.locator('body').innerText(), /\?\?\?/);
        };
        await visit('/index.xhtml');
        assert.equal(await page.title(), 'Home');
        await page.click('#layout-config-button');
        await page.click('[id$=":language_label"]');
        await page.click('li[data-label="Español (España)"]');
        await page.locator('.pref-save').getByText('Guardar', { exact: true }).waitFor();
        assert.equal(await page.locator('html').getAttribute('lang'), 'en-US');
        await page.click('.pref-save');
        await page.waitForSelector('html[lang=es-ES]');
        await page.waitForFunction(() => Boolean(window.PrimeFaces?.locales?.es));
        assert.equal(await page.title(), 'Inicio');
        await page.click('#layout-config-button');
        await page.locator('.dt-editor').getByText('Fecha y hora', { exact: true }).waitFor();
        const checkError = async (path, heading, status) => {
            await visit(path, status);
            assert.equal(await page.locator('h1').innerText(), heading);
            assert.match(await page.locator('main').innerText(), /Inicio/);
        };
        for (const [code, heading] of [[403, 'Acceso denegado'], [404, 'Página no encontrada'], [500, 'Error interno del servidor']]) {
            await checkError('/errors/' + code + '.xhtml', heading, 200);
        }
        await checkError('/error.xhtml', 'Error interno del servidor', 200);
        await checkError('/missing-page.xhtml', 'Página no encontrada', 404);
        await checkError('/session-expired.xhtml', 'Sesión caducada', 200);
        await visit('/login.xhtml');
        assert.equal(await page.locator('#j_username').count(), auth === 'form' ? 1 : 0);
        const fallback = await browser.newPage({ baseURL, locale: 'es-ES', javaScriptEnabled: false });
        await fallback.goto('/index.xhtml');
        assert.equal(await fallback.title(), 'Inicio');
        await visit('/about.xhtml');
        assert.equal(await page.innerText('#numberExample'), '1.234.567,89');
        assert.match(await page.innerText('#currencyExample'), /^1\.234\.567,89\s+€$/);
        assert.match(await page.innerText('#regionalSettings'), /Formato numérico/);
        assert.deepEqual(errors, []);
        console.log('Language selection, browser detection and localized errors passed.');
    } finally {
        await browser.close();
    }
})();
