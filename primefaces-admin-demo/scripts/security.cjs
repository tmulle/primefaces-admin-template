// Run with the same mode as the local Maven profile, e.g. node scripts/security.cjs oidc.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const mode = process.argv[2] || 'guest';
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
assert(['guest', 'form', 'basic', 'oidc'].includes(mode));
assert(['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname));

(async () => {
    const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
    try {
        const guest = await browser.newPage({ baseURL, locale: 'en-US' });
        await guest.goto('/index.xhtml');
        await guest.locator('.username', { hasText: 'Guest' }).waitFor();
        assert.equal(await guest.locator('.auth-mode').count(), 0);
        assert.equal(await guest.locator('.account .pi-sign-in').count(), mode === 'guest' ? 0 : 1);
        if (mode === 'guest' || mode === 'basic') {
            for (const path of ['/profile.xhtml', '/profile.jsf', '/admin/index.xhtml', '/admin/index.jsf',
                '/examples/restricted.xhtml', '/examples/restricted.jsf',
                '/examples/either-role.xhtml', '/examples/either-role.jsf',
                '/examples/both-roles.xhtml', '/examples/both-roles.jsf']) {
                const response = await guest.request.get(path, { maxRedirects: 0 });
                assert([401, 403].includes(response.status()), path);
                assert.equal(/^Basic/i.test(response.headers()['www-authenticate'] || ''), mode === 'basic');
            }
        }
        if (mode === 'guest') {
            console.log('Public portal and protected routes passed.');
            return;
        }
        for (const [username, password, status] of [['alex', 'user-demo', 403], ['samantha', 'admin-demo', 200], ['jordan', 'both-demo', 200]]) {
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
            assert.equal(await page.locator('.profile-summary strong').innerText(), username);
            const spacing = await page.locator('.profile-grid').evaluate(grid => ({
                actual: grid.getBoundingClientRect().top - grid.previousElementSibling.getBoundingClientRect().bottom,
                expected: parseFloat(getComputedStyle(grid).rowGap)
            }));
            assert.ok(spacing.expected > 0 && Math.abs(spacing.actual - spacing.expected) < 1,
                'The summary should have the same spacing as the other profile cards');
            assert.equal(await page.locator('.topbar .auth-mode').count(), 0);
            const badge = page.locator('#identity-panel .auth-mode');
            assert.equal(await badge.getAttribute('data-mode'), mode);
            assert.equal((await badge.innerText()).trim().toLowerCase(), mode);
            assert.deepEqual((await page.locator('#identity-panel dd').allTextContents()),
                [username, username, username, status === 200 ? 'Yes' : 'No', 'InMemoryUserPreferencesStore', 'Yes']);
            assert.match(await page.locator('#profile-roles').innerText(), status === 200 ? /admin/ : /user/);
            assert.equal(await page.locator('#session-panel dl time[data-zone]').count(), 2);
            const deadlines = page.locator('#profile-deadlines');
            const timers = deadlines.locator('[role=timer]');
            await timers.first().waitFor();
            assert.equal(await timers.count(), mode === 'basic' ? 2 : 3);
            assert.match(await deadlines.innerText(), /HTTP session expiry/);
            if (mode === 'form') assert.match(await deadlines.innerText(), /Form cookie expiry/);
            if (mode === 'oidc') assert.match(await deadlines.innerText(), /OIDC refresh opportunity/);
            const first = await timers.first().innerText();
            assert.match(first, /^\d+:\d{2}:\d{2}$/);
            await page.waitForFunction(value => document.querySelector('#profile-deadlines [role=timer]').textContent !== value, first);
            assert.equal(await page.locator('[data-browser-zone]').innerText(), 'America/New_York');
            assert.equal(await page.locator('#oidc-panel').count(), mode === 'oidc' ? 1 : 0);
            if (mode === 'form' && username === 'jordan') {
                // Preview in place, discard, then save and verify the committed zone on a fresh view.
                const zone = name => page.waitForFunction(expected => {
                    const stamps = document.querySelectorAll('#session-panel time');
                    return stamps.length === 5 && [...stamps].every(t => t.dataset.zone === expected);
                }, name);
                const preview = async () => {
                    await page.click('#layout-config-button');
                    await page.click('[id$="dateTime:mode_label"]');
                    await page.locator('.dt-options:visible li').filter({hasText:'UTC'}).first().click();
                    await zone('UTC');
                };
                await zone('America/New_York');
                await preview();
                await page.click('.pref-cancel');
                await zone('America/New_York');
                await page.reload();
                await zone('America/New_York');
                await preview();
                await page.click('.pref-save');
                await page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
                await page.reload();
                await zone('UTC');
            }
            if (mode === 'basic') {
                const timer = page.locator('#sessionCountdown');
                await page.clock.install();
                await page.clock.fastForward(Number(await timer.getAttribute('data-idle')) * 1000 + 2000);
                await timer.waitFor();
                assert.equal(await page.locator('[id="feedback:sessionLogout"]').count(), 0);
                await page.getByRole('button', {name:'Stay signed in'}).click();
                await timer.waitFor({state:'hidden'});
            }
            if (mode === 'oidc') {
                assert.equal(await page.locator('#oidc-panel time').count(), 2);
                assert.match(await page.locator('#oidc-panel').innerText(), /realms\/portal/);
                assert.ok((await page.locator('.profile-summary').innerText()).includes(username + '@example.invalid'));
            }
            assert.deepEqual(await page.locator('#access-panel dd').allInnerTexts(),
                ['Allowed', 'Allowed', status === 200 ? 'Allowed' : 'Denied', username === 'samantha' ? 'Denied' : 'Allowed',
                 'Allowed', username === 'jordan' ? 'Allowed' : 'Denied']);
            await page.setViewportSize({ width: 360, height: 800 });
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
                && document.querySelector('.brand').getBoundingClientRect().right
                    <= document.querySelector('#user-display').getBoundingClientRect().left));
            await page.setViewportSize({ width: 1280, height: 900 });
            for (const ext of ['xhtml', 'jsf']) {
                const response = await page.goto('/admin/index.' + ext);
                assert.equal(response.status(), status);
                const restricted = await page.goto('/examples/restricted.' + ext);
                assert.equal(restricted.status(), username === 'samantha' ? 403 : 200);
                const either = await page.goto('/examples/either-role.' + ext);
                assert.equal(either.status(), 200);
                const both = await page.goto('/examples/both-roles.' + ext);
                assert.equal(both.status(), username === 'jordan' ? 200 : 403);
            }
            await page.goto('/index.xhtml');
            await page.click('#user-display');
            const profileLink = page.locator('#topbar-menu > a[href$="/profile.xhtml"]');
            await profileLink.click();
            await page.waitForURL('**/profile.xhtml');
            await page.locator('#identity-panel').waitFor();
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
