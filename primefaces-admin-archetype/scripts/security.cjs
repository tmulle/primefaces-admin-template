// Run with the generated authentication mode, e.g. node scripts/security.cjs oidc.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const mode = process.argv[2] || 'guest';
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8082';
assert(['guest', 'form', 'basic', 'oidc'].includes(mode));
assert(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname));

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const guest = await browser.newPage({ baseURL, locale: 'en-US' });
        await guest.goto('/index.xhtml');
        await guest.locator('.username', { hasText: 'Guest' }).waitFor();
        const accounts = guest.locator('a[href$="/SECURITY.md#development-accounts"]');
        if (mode === 'guest') {
            assert.equal(await accounts.count(), 0);
            assert.equal(await guest.locator('.pi-sign-in').count(), 0);
            console.log('Public portal and account menu passed.');
            return;
        }
        let table;
        if (process.argv[3] === 'packaged') {
            assert.equal(await accounts.count(), 0);
        } else {
            const response = await guest.goto(await accounts.getAttribute('href'));
            assert.equal(response.status(), 200);
            await guest.locator('h2#development-accounts').waitFor();
            table = await guest.locator('table').first().innerText();
        }
        for (const [username, password, status] of [['alex', 'user-demo', 403], ['samantha', 'admin-demo', 200], ['jordan', 'both-demo', 200]]) {
            if (table !== undefined) assert(table.includes(username) && table.includes(password));
            const page = await browser.newPage({ baseURL, locale: 'en-US',
                timezoneId: 'America/New_York',
                httpCredentials: mode === 'basic' ? { username, password, origin: new URL(baseURL).origin } : undefined });
            page.setDefaultTimeout(15000);
            await page.goto('/index.xhtml');
            await page.click('#user-display');
            await page.getByText('Sign in', { exact: true }).click();
            if (mode !== 'basic') {
                const form = mode === 'form';
                if (!form) await page.waitForURL('**/realms/portal/**');
                assert(['localhost', '127.0.0.1'].includes(new URL(page.url()).hostname));
                await page.fill(form ? '#j_username' : '#username', username);
                await page.fill(form ? '#j_password' : '#password', password);
                await page.click(form ? 'form[action*="j_security_check"] button' : '#kc-login');
            }
            await page.waitForURL('**/profile.xhtml');
            assert.equal(await page.locator('#identity-panel .auth-mode').getAttribute('data-mode'), mode);
            assert.match(await page.locator('#profile-roles').innerText(), /admin|user/);
            await page.locator('#session-panel [role=timer]').first().waitFor();
            assert.equal(await page.locator('#oidc-panel').count(), mode === 'oidc' ? 1 : 0);
            assert.equal(await page.locator('#access-panel').count(), 0);
            if (mode === 'form') {
                const cookies = await page.context().cookies();
                assert(cookies.some(cookie => cookie.name.endsWith('-auth') && cookie.httpOnly));
            }
            assert.equal(await page.locator('.username').innerText(), username);
            for (const ext of ['xhtml', 'jsf']) {
                assert.equal((await page.goto('/profile.' + ext)).status(), 200);
                assert.equal((await page.goto('/admin/index.' + ext)).status(), status);
            }
            await page.goto('/profile.xhtml');
            await page.click('#user-display');
            const logout = page.locator('#account').getByText('Sign out', { exact: true });
            if (mode === 'basic') {
                assert.equal(await logout.count(), 0);
            } else {
                await logout.click();
                await page.locator('.username', { hasText: 'Guest' }).waitFor();
                await page.goto('/profile.xhtml');
                await page.waitForSelector(mode === 'form' ? '#j_username' : '#username');
            }
            await page.close();
        }
        console.log(mode + ' login, roles and account actions passed.');
    } finally {
        await browser.close();
    }
})();
