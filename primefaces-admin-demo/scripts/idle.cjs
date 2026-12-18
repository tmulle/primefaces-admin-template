// Run against the form demo with the default idle policy.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
        assert(['localhost','127.0.0.1'].includes(new URL(baseURL).hostname));
        const context = await browser.newContext({ baseURL, locale: 'en-US' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('dialog', async dialog => { errors.push(dialog.type()); await dialog.accept(); });
        context.setDefaultTimeout(8000);
        await page.goto('/login.xhtml');
        assert.equal(await page.locator('#sessionCountdown').count(), 0);
        await page.fill('#j_username', 'alex');
        await page.fill('#j_password', 'user-demo');
        await page.click('form[action*="j_security_check"] button');
        await page.waitForURL('**/profile.xhtml');
        await page.clock.install();
        await page.goto('/examples/new-request.xhtml');
        await page.waitForLoadState('networkidle');
        const timer = page.locator('#sessionCountdown');
        const idle = Number(await timer.getAttribute('data-idle'));
        const warning = Number(await timer.getAttribute('data-warning'));
        assert(idle > warning && warning > 0);
        const second = await context.newPage();
        await second.goto('/index.xhtml');
        await second.waitForLoadState('networkidle');
        await page.fill('[id$=":subject"]', 'Unsaved request');
        await page.click('#user-display');
        await page.locator('#account').getByText('Sign out', {exact:true}).click();
        await page.getByRole('button', {name:'Keep editing'}).click();
        assert(await page.evaluate(() => AdminChanges.isDirty('create')));
        await page.clock.fastForward((idle - warning - 10) * 1000);
        await second.mouse.move(120, 140);
        await page.waitForTimeout(200);
        await page.clock.fastForward(15000);
        assert.equal(await timer.isVisible(), false);
        await page.clock.fastForward((idle - warning - 10) * 1000);
        await timer.waitFor();
        assert.match(await timer.locator('[role=timer]').innerText(), /^\d+:\d\d$/);
        const remaining = await timer.locator('[role=timer]').innerText();
        await page.clock.fastForward(2000);
        assert.notEqual(await timer.locator('[role=timer]').innerText(), remaining);
        await page.getByRole('button', {name: 'Stay signed in'}).click();
        await timer.waitFor({state:'hidden'});
        assert(await page.evaluate(() => AdminChanges.isDirty('create')));
        await page.clock.fastForward((idle - warning + 1) * 1000);
        await timer.waitFor();
        await page.clock.fastForward(warning * 1000);

        await page.locator('.username', { hasText:'Guest' }).waitFor();
        await second.locator('.username', { hasText:'Guest' }).waitFor();
        await page.goto('/profile.xhtml');
        await page.waitForSelector('#j_username');
        assert.deepEqual(errors, []);
        console.log('Guest exclusion, activity across tabs, renewal and automatic logout with unsaved changes passed.');
    } finally {
        await browser.close();
    }
})();
