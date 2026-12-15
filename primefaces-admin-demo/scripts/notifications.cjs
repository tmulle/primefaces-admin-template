const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({ locale: 'en-US', baseURL: process.env.BASE_URL || 'http://127.0.0.1:8083' });
        page.setDefaultTimeout(6000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const click = id => page.click('[id="notices:' + id + '"]');
        const toast = level => page.locator('.p-growl-item-container.p-growl-' + level);
        const close = level => toast(level).getByRole('button', { name: 'Dismiss notification' });
        await page.goto('/examples/notifications.xhtml', { timeout: 30000 });
        await click('error');
        await toast('error').waitFor();
        await click('success');
        await toast('success').waitFor();
        assert.equal(await toast('success').locator('.p-growl-title').innerText(), 'Changes saved');
        await close('success').focus();
        await page.waitForTimeout(3400);
        assert(await toast('success').isVisible());
        await page.keyboard.press('Enter');
        await toast('success').waitFor({ state: 'detached' });
        await click('duplicate');
        await toast('info').waitFor();
        assert.equal(await toast('info').count(), 1);
        assert.match(await toast('info').innerText(), /3 files added/);
        await click('warn');
        await toast('warn').waitFor();
        await click('fatal');
        await toast('fatal').waitFor();
        await toast('info').waitFor({ state: 'detached', timeout: 8000 });
        assert(await toast('error').isVisible());
        assert(await toast('fatal').isVisible());
        await page.fill('[id="aliasForm:alias"]', 'admin');
        await page.click('[id="aliasForm:check"]');
        await page.locator('#aliasForm').getByText('The username admin is reserved.').waitFor();
        assert.equal(await toast('error').count(), 1);
        await page.fill('[id="aliasForm:alias"]', '<b>Ali</b>');
        await page.click('[id="aliasForm:check"]');
        await toast('success').getByText('The username <b>Ali</b> is available.').waitFor();
        await click('redirect');
        await page.getByText('This message survived the redirect.').waitFor();
        await page.reload();
        assert.equal(await page.locator('.p-growl-item').count(), 0);
        const mobile = await browser.newPage({
            baseURL: process.env.BASE_URL || 'http://127.0.0.1:8083',
            locale: 'es-ES', viewport: { width: 375, height: 812 }, colorScheme: 'dark'
        });
        mobile.setDefaultTimeout(6000);
        await mobile.goto('/examples/notifications.xhtml');
        await mobile.click('[id="notices:success"]');
        const message = mobile.locator('.p-growl-success');
        await message.getByText('Cambios guardados').waitFor();
        const bounds = await message.boundingBox();
        assert(bounds.x >= 0 && bounds.x + bounds.width <= 375);
        const dismiss = message.getByRole('button', { name: 'Cerrar notificación' });
        await dismiss.focus();
        await mobile.keyboard.press('Space');
        await message.waitFor({ state: 'detached' });
        assert.deepEqual(errors, []);
        console.log('Severity, focus, keyboard, timing, duplicates, validation, escaping and flash passed.');
    } finally {
        await browser.close();
    }
})();
