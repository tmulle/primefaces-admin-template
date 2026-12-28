// Run against a local form-profile demo. The application supplies all sample data.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8083';
const origin = new URL(baseURL);
assert(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) &&
    ['http:', 'https:'].includes(origin.protocol), 'Use a local demo server');
const output = path.resolve(__dirname, '../docs/screenshots');
const desktop = {width: 1440, height: 1024};

async function capture(browser, staging) {
    const context = await browser.newContext({
        baseURL, viewport: desktop, deviceScaleFactor: 1, locale: 'en-US',
        timezoneId: 'America/New_York', colorScheme: 'light', reducedMotion: 'reduce'
    });
    // Avoid following a redirect to an external identity provider or third-party site.
    await context.route('**/*', route => new URL(route.request().url()).origin === origin.origin
        ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const photos = [];
    const idle = () => page.waitForFunction(() => PrimeFaces.ajax.Queue.isEmpty());
    async function visit(view) {
        const response = await page.goto('/' + view + '.xhtml', {waitUntil: 'networkidle'});
        assert.equal(response.status(), 200, view);
        assert.equal(new URL(page.url()).pathname, '/' + view + '.xhtml', view);
    }

    async function shot(name, fullPage = false) {
        await page.mouse.move(0, 0);
        await idle();
        await page.evaluate(() => document.fonts.ready);
        assert.deepEqual(errors, []);
        const file = name + '.png';
        const dest = path.join(staging, file);
        await fs.mkdir(path.dirname(dest), {recursive: true});
        await page.screenshot({path: dest, fullPage, animations: 'disabled', caret: 'hide'});
        photos.push(file);
        console.log(file);
    }

    async function configure(theme, scheme = 'light', mode = 'horizontal') {
        await page.click('#layout-config-button');
        const option = page.locator('[id="config-form:menuMode"] input[value="' + mode + '"]');
        if (!await option.isChecked()) {
            await option.evaluate(input => document.querySelector('label[for="' + input.id + '"]').click());
            await page.waitForSelector('.layout-menu-' + mode);
            await idle();
        }
        await page.click('[data-tc-preset="' + theme + '"]');
        await page.waitForFunction(preset => [...document.styleSheets].some(sheet =>
            sheet.href?.includes('ln=primefaces-' + preset + '&')), theme);
        await page.click('[data-tc-setting=scheme] input[value="' + scheme + '"] + label');
        await page.click('.pref-save');
        await page.locator('#preferences').waitFor({state: 'hidden'});
        await idle();
        await page.waitForFunction(value => getComputedStyle(document.documentElement).colorScheme === value, scheme);
    }

    await visit('login');
    assert(await page.locator('#j_username').count(), 'Start the demo with ./mvnw -Pform quarkus:dev');
    await shot('features/login');
    await page.fill('#j_username', 'jordan');
    await page.fill('#j_password', 'both-demo');
    await page.click('form[action*="j_security_check"] button');
    await page.waitForURL('**/profile.xhtml');
    await visit('index');
    await page.locator('.request-stage-icon').first().waitFor();

    // Quarkus Light is also the README hero. Reuse the file in the theme gallery.
    for (const theme of ['quarkus', 'aura', 'glass', 'ocean']) {
        for (const scheme of ['light', 'dark']) {
            await configure(theme, scheme);
            await shot(theme === 'quarkus' && scheme === 'light' ? 'dashboard' : 'themes/' + theme + '-' + scheme);
        }
    }

    await visit('examples/notifications');
    const group = page.locator('#m_components > summary');
    async function revealExamples() {
        if (!await page.locator('#m_notices').isVisible()) await group.click();
        await page.locator('#m_notices').waitFor();
    }
    for (const mode of ['horizontal', 'static', 'overlay', 'popup']) {
        await configure('glass', 'light', mode);
        if (!await group.isVisible()) await page.click('#menu-button');
        await revealExamples();
        await shot('navigation/' + mode);
        await page.keyboard.press('Escape');
    }

    await visit('index');
    await configure('quarkus');
    await page.click('#layout-config-button');
    await page.locator('#preferences').evaluate(panel => panel.scrollTop = 0);
    await shot('features/preferences');
    await page.locator('#themeOptions').evaluate(el => el.scrollIntoView({block: 'start'}));
    await shot('features/configurator');
    await page.click('.pref-cancel');
    await idle();
    await visit('profile');
    await page.locator('#profile-deadlines [role=timer]').first().waitFor();
    await shot('features/profile', true);
    await visit('examples/datatable');
    await page.locator('tbody tr[data-ri]').first().waitFor();
    await shot('features/data-table', true);
    await configure('ocean');
    await visit('examples/new-request');
    await page.fill('[id$=":subject"]', 'Replace the conference room display');
    await page.fill('[id$=":requester"]', 'Jordan Lee');
    await page.click('.brand');
    const keep = page.getByRole('button', {name: 'Keep editing'});
    await keep.waitFor();
    await shot('features/unsaved-changes');
    await keep.click();
    await page.click('.brand');
    await page.getByRole('button', {name: 'Discard changes'}).click();
    await page.waitForURL('**/index.xhtml');
    await configure('glass');
    await page.setViewportSize({width: 390, height: 844});
    await visit('index');
    await shot('mobile/dashboard');
    await page.click('#menu-button');
    await revealExamples();
    await shot('mobile/navigation');
    await page.setViewportSize(desktop);

    // Advance only the isolated browser clock. Keep the actual server policy intact.
    await page.clock.install();
    await visit('index');
    const warning = page.locator('#sessionCountdown');
    const idleSeconds = Number(await warning.getAttribute('data-idle'));
    const lead = Number(await warning.getAttribute('data-warning'));
    assert(idleSeconds > lead && lead > 1, 'Enable the demo idle policy');
    await page.clock.fastForward((idleSeconds - lead + 1) * 1000);
    await warning.waitFor();
    await shot('features/idle-warning');
    return photos;
}

async function main() {
    const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || 'chrome'});
    const staging = await fs.mkdtemp(path.join(os.tmpdir(), 'admin-gallery-'));
    try {
        const photos = await capture(browser, staging);
        for (const file of photos) {
            const dest = path.join(output, file);
            await fs.mkdir(path.dirname(dest), {recursive: true});
            await fs.copyFile(path.join(staging, file), dest);
        }
        console.log('Updated', photos.length, 'screenshots in', output);
    } finally {
        await browser.close();
        await fs.rm(staging, {recursive: true, force: true});
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

