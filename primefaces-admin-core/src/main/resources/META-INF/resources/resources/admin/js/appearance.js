// Runs in the PrimeFaces head's last facet, after the preset link and before the body.
window.AdminAppearance = (() => {
    const root = document.documentElement;
    const config = document.currentScript.dataset;
    const presets = (config.presets || '').split(',');
    const key = () => 'admin.preferences.v1:' + config.scope;
    const sheet = document.querySelector('link[href*="theme.css"][href*="ln=primefaces-"]');
    const initialPreset = sheet && new URL(sheet.href).searchParams.get('ln').slice('primefaces-'.length);
    const theme = window.PrimeFacesTheme;
    let preset = initialPreset;

    function parse(text) {
        try {
            const result = JSON.parse(text || '{}');
            return result && typeof result === 'object' && !Array.isArray(result) ? result : {};
        } catch {
            return {};
        }
    }

    function stored() {
        try {
            const saved = parse(localStorage.getItem(key()));
            saved.dateTime ||= localStorage.getItem('admin.clock.v1:' + config.scope);
            // Older demo preferences stored the example theme separately.
            if (saved.branding && saved.branding !== 'default' && presets.includes(saved.branding)) {
                saved.preset = saved.branding;
            }
            return saved;
        } catch {
            return {};
        }
    }

    function validTokens(source) {
        const tokens = {};
        for (const [name, value] of Object.entries(source.tokens || {})) {
            if (/^--p-[a-z0-9-]+$/.test(name) && typeof value === 'string'
                    && !/[;{}\\]|url\s*\(/i.test(value)) tokens[name] = value;
        }
        return tokens;
    }

    function selectPreset(name) {
        if (!sheet || !name || !presets.includes(name)) return;
        root.dataset.preset = name;
        if (name === preset) return;
        // A fresh session may only know the browser's preset after receiving the HTML.
        const url = new URL(sheet.href);
        url.searchParams.set('ln', 'primefaces-' + name);
        if (!document.body) sheet.setAttribute("blocking", "render");
        sheet.href = url.href;
        preset = name;
    }

    function apply(settings) {
        const scheme = settings.scheme;
        if (config.presets && theme) {
            const tokens = settings.tokens;
            root.toggleAttribute('data-user-primary', Boolean(tokens['--p-primary-base']));
            root.toggleAttribute('data-user-surface', Boolean(tokens['--p-surface-500']));
            theme.apply(settings);
        } else {
            root.style.colorScheme = scheme === 'light' || scheme === 'dark' ? scheme : '';
        }
        document.dispatchEvent(new Event('p-theme-change'));
    }

    const saved = config.local === 'true' ? stored() : config;
    const settings = parse(saved.theme);
    settings.tokens = validTokens(settings);
    selectPreset(saved.preset || initialPreset);
    apply(settings);
    return { key, stored, parse, validTokens, selectPreset, apply, initialPreset,
        get preset() { return preset; } };
})();
