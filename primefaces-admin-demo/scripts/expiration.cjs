// Use the local Keycloak demo with a short ID token lifetime, or allow a full token cycle.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
    const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
    const local = url => assert(['localhost', '127.0.0.1'].includes(new URL(url).hostname));
    local(baseURL);
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const page = await browser.newPage({baseURL, locale: 'en-US'});
        await page.goto('/profile.xhtml');
        await page.waitForURL('**/realms/portal/**');
        local(page.url());
        await page.fill('#username', 'alex');
        await page.fill('#password', 'user-demo');
        await page.click('#kc-login');
        await page.waitForURL('**/profile.xhtml');
        const timer = page.locator('#sessionCountdown');
        const [issued, expires, kind] = (await timer.getAttribute('data-clock')).split(',');
        const warning = Number(await timer.getAttribute('data-warning'));
        console.log('Initial session lifetime in ms', expires - issued, kind);
        assert.equal(kind, 'REFRESH');
        await timer.waitFor({timeout: expires - issued + 5000});
        const [minutes, seconds] = (await timer.locator('[role=timer]').innerText()).split(':').map(Number);
        assert(Math.abs(minutes * 60 + seconds - warning) <= 2);
        const response = page.waitForResponse(r => r.request().method() === 'POST' && r.request().postData()?.includes('sessionRenew'));
        await page.getByRole('button', {name:'Stay signed in'}).click();
        const clock = await (await response).headerValue('X-Session-Clock');
        assert(clock && Number(clock.split(',')[1]) > Number(expires), 'Expected a refreshed ID token');
        await timer.waitFor({state:'hidden', timeout:5000});
        const nextExpiry = Number(clock.split(',')[1]);
        await page.waitForFunction(expected => [...document.querySelectorAll('#profile-deadlines time')]
            .some(stamp => Date.parse(stamp.dateTime) === expected), nextExpiry, {timeout:5000});
        assert.equal(await page.locator('#oidc-panel time').last().evaluate(el => Date.parse(el.dateTime)), nextExpiry);
        console.log('Keycloak warning and server-confirmed renewal passed.');
    } finally {
        await browser.close();
    }
})();
