// The session is authoritative. Browser storage seeds a new session once.
window.AdminTime = (() => {
    const state = () => document.querySelector('.dt-state').dataset;
    let browser = 'UTC';
    try {
        browser = Intl.DateTimeFormat().resolvedOptions().timeZone || browser;
    } catch {
        // Keep the server-rendered UTC fallback in restricted browsers.
    }

    function settings() {
        const [mode, zone, style, clock, seconds, suffix] = state().settings.split('|');
        return { zone: mode === 'custom' ? zone : mode === 'utc' ? 'UTC' : browser,
            style, clock, seconds, suffix };
    }

    // A table may contain hundreds of identical format requests. Reuse the locale data.
    const formats = new Map();
    function formatter(options) {
        const locale = state().language || document.documentElement.lang;
        const id = locale + JSON.stringify(options);
        if (!formats.has(id)) {
            if (formats.size >= 64) formats.clear();
            formats.set(id, new Intl.DateTimeFormat(locale, options));
        }
        return formats.get(id);
    }

    function render(element, date, preferences) {
        const overrides = element.dataset;
        const zone = overrides.timeZone || preferences.zone;
        const style = overrides.dateStyle || preferences.style;
        const options = { timeZone: zone };
        if (overrides.type !== 'time') options.dateStyle = style === 'default' ? 'medium' : style;
        if (overrides.type !== 'date') {
            options.timeStyle = (overrides.seconds || preferences.seconds) === 'true' ? 'medium' : 'short';
            if (preferences.clock !== 'default') options.hourCycle = preferences.clock === '12' ? 'h12' : 'h23';
        }
        const suffix = (overrides.showZone || preferences.suffix) === 'true' ? ' · ' + zone : '';
        try {
            const text = formatter(options).format(date) + suffix;
            if (element.textContent !== text) element.textContent = text;
            element.dataset.zone = zone;
        } catch {
            // Some browsers ship older time zone databases. Retain the Java rendering.
        }
    }

    function preview(preferences) {
        const now = new Date();
        document.querySelectorAll('.dt-preview').forEach(element => render(element, now, preferences));
    }

    function refresh() {
        const preferences = settings();
        document.querySelectorAll('[data-browser-zone]').forEach(el => { el.textContent = browser; });
        document.querySelectorAll('time[data-local-time]').forEach(el => render(el, new Date(el.dateTime), preferences));
        preview(preferences);
    }

    $(function () {
        refresh();
        $(document).on('pfAjaxComplete', refresh);
        window.faces?.ajax?.addOnEvent(event => {
            if (event.status === 'success') refresh();
        });
        if (document.querySelector('.dt-preview')) {
            setInterval(() => {
                if (!document.hidden) preview(settings());
            }, 1000);
        }
    });
    return { browser, refresh, formatTime(element, date) { render(element, date, settings()); } };
})();
