const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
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
        const formats = page.locator('#regional-formats');
        const values = formats.locator('dd');
        assert.equal(await values.nth(1).innerText(), '12,345.67');
        assert.equal(await values.nth(2).innerText(), '$12,345.67');
        await page.click('#layout-config-button');
        await page.click('[id$=":language_label"]');
        await page.click('li[data-label="Español (España)"]');
        await page.locator('.pref-save').getByText('Guardar', { exact: true }).waitFor();
        assert.equal(await page.locator('html').getAttribute('lang'), 'en-US');
        await page.click('.pref-save');
        await page.waitForSelector('html[lang=es-ES]');
        await page.waitForFunction(() => Boolean(window.PrimeFaces?.locales?.es));
        await page.waitForSelector('time[data-zone="America/New_York"]');
        assert.equal(await values.nth(1).innerText(), '12.345,67');
        assert.match(await values.nth(2).innerText(), /^12\.345,67\s+€$/);
        await page.click('#layout-config-button');
        await page.locator('.p-themeconfigurator').getByText('Esquema de color', { exact: false }).first().waitFor();
        const checkError = async (path, heading, status) => {
            await visit(path, status);
            assert.equal(await page.locator('h1').innerText(), heading);
            assert.match(await page.locator('main').innerText(), /Panel principal/);
        };
        for (const [code, heading] of [[403, 'Acceso denegado'], [404, 'Página no encontrada'], [500, 'Error interno del servidor']]) {
            await checkError('/errors/' + code + '.xhtml', heading, 200);
        }
        await checkError('/error.xhtml', 'Error interno del servidor', 200);
        await checkError('/missing-page.xhtml', 'Página no encontrada', 404);
        await visit('/examples/new-request.xhtml');
        await page.getByText('Siguiente', { exact: true }).click();
        await page.getByText('El campo Asunto es obligatorio.').first().waitFor();
        await page.fill('input[id$=":subject"]', '   ');
        await page.fill('input[id$=":requester"]', 'Alex');
        await page.getByText('Siguiente', { exact: true }).click();
        await page.waitForFunction(() => !document.querySelector('#create input[id$=":requester"]').getAttribute('aria-invalid'));
        await page.getByText('El campo Asunto es obligatorio.').first().waitFor();
        const subject = page.locator('input[id$=":subject"]');
        await subject.fill('X'.repeat(101));
        await page.getByText('Siguiente', { exact: true }).click();
        await page.getByText('Asunto debe tener como máximo 100 caracteres.').first().waitFor();
        assert.equal((await subject.inputValue()).length, 101);
        await visit('/examples/datatable.xhtml');
        await page.locator('tbody tr[data-ri]').first().getByTitle('Editar').click();
        await page.fill('[id="editor:subject"]', 'Pedido de prueba');
        await page.getByRole('button', { name: 'Guardar', exact: true }).click();
        await page.getByText('Solicitud guardada', { exact: true }).filter({ visible: true }).first().waitFor();
        await page.getByText('Solicitud 1018', { exact: true }).first().waitFor();
        await visit('/login.xhtml');
        const submit = page.locator('form[action*="j_security_check"] button');
        await submit.click();
        assert.equal(await page.locator('#j_username').evaluate(input => input.validationMessage),
            'Introduce tu nombre de usuario.');
        await page.fill('#j_username', 'alex');
        await submit.click();
        assert.equal(await page.locator('#j_password').evaluate(input => input.validationMessage),
            'Introduce tu contraseña.');
        await page.fill('#j_password', 'user-demo');
        await page.click('form[action*="j_security_check"] button');
        await page.waitForURL('**/profile.xhtml');
        assert.equal((await page.locator('#identity-panel .auth-mode').innerText()).trim(), 'Formulario');
        assert.equal(await page.locator('#session-panel h3').innerText(), 'Sesión del navegador');
        assert.match(await page.locator('#access-panel').innerText(), /Denegado/);
        await checkError('/admin/index.xhtml', 'Acceso denegado', 403);
        assert.match(await page.locator('main').innerText(), /Mi perfil/);
        const fallback = await browser.newPage({ baseURL, locale: 'es-ES', javaScriptEnabled: false });
        await fallback.goto('/index.xhtml');
        assert.equal(await fallback.title(), 'Panel principal');
        assert.match(await fallback.locator('time').innerText(), /UTC/);
        assert.deepEqual(errors, []);
        console.log('Language switch, regional formats, UTC fallback, errors, validation and localized toasts passed.');
    } finally {
        await browser.close();
    }
})();
