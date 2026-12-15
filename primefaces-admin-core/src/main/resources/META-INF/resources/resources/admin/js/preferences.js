// Keep PrimeFaces' live token editing separate from the portal's Save boundary.
window.AdminEditor = (() => {
    const root = document.documentElement;
    const state = () => document.querySelector('.dt-state').dataset;
    const key = () => 'admin.preferences.v1:' + state().scope;
    const sheet = document.querySelector('link[href*="theme.css"][href*="ln=primefaces-"]');
    const initialPreset = sheet && new URL(sheet.href).searchParams.get('ln').slice('primefaces-'.length);
    const panel = document.querySelector('#preferences .pref-theme')?.parentElement;
    const theme = window.PrimeFacesTheme;
    const standalone = document.querySelector('.saved-appearance');
    const draft = { tokens: {} };
    let preset = initialPreset;
    let palettes = {};
    let closing = false;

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
            saved.dateTime ||= localStorage.getItem('admin.clock.v1:' + state().scope);
            // Older demo preferences stored the example theme separately.
            if (saved.branding && saved.branding !== 'default' && state().presets.split(',').includes(saved.branding)) {
                saved.preset = saved.branding;
            }
            return saved;
        } catch {
            return {};
        }
    }

    // The PF 17 M2 configurator holds a reference to both settings and tokens.
    // Restore them in place so subsequent slider edits cannot revive discarded values.
    function copyTheme(source) {
        const tokens = draft.tokens;
        for (const name of Object.keys(tokens)) delete tokens[name];
        for (const name of ['scheme', 'input', 'density']) draft[name] = source[name];
        for (const [name, value] of Object.entries(source.tokens || {})) {
            if (/^--p-[a-z0-9-]+$/.test(name) && typeof value === 'string'
                    && !/[;{}\\]|url\s*\(/i.test(value)) tokens[name] = value;
        }
    }

    function selectPreset(name) {
        if (!sheet || (!panel && !standalone)) return;
        const allowed = (standalone?.dataset || state()).presets.split(',');
        if (!name || !allowed.includes(name)) return;
        root.dataset.preset = name;
        if (name !== preset) {
            const url = new URL(sheet.href);
            url.searchParams.set('ln', 'primefaces-' + name);
            sheet.href = url.href;
            preset = name;
        }
        markPreset();
    }

    function markPreset() {
        if (!panel) return;
        for (const choice of panel.querySelectorAll('[data-tc-preset]')) {
            const active = choice.dataset.tcPreset === preset;
            choice.setAttribute('aria-pressed', String(active));
            // PrimeFaces renders the selected preset as a filled button. Previewing a
            // stylesheet does not rerender the buttons, so mirror that markup here.
            choice.classList.toggle('p-button-outlined', !active);
            choice.classList.toggle('p-button-secondary', !active);
        }
    }

    function paint() {
        if (!theme || (!panel && !standalone)) return;
        root.toggleAttribute('data-user-primary', Boolean(draft.tokens['--p-primary-base']));
        root.toggleAttribute('data-user-surface', Boolean(draft.tokens['--p-surface-500']));
        theme.apply(draft);
        if (standalone) return;
        $.fx.off = draft.tokens['--p-transition-duration'] === '0s';
        document.dispatchEvent(new Event('p-theme-change'));
    }

    // Fixed themes share the configurator's scheme field without loading its token editor.
    function previewScheme(value) {
        draft.scheme = value === 'light' || value === 'dark' ? value : undefined;
        root.style.colorScheme = draft.scheme || '';
        document.dispatchEvent(new CustomEvent('p-theme-change'));
    }

    function markScheme() {
        for (const input of document.querySelectorAll('input[name="admin-scheme"]')) {
            input.checked = input.value === (draft.scheme || 'system');
        }
    }

    // Error views share the saved appearance without depending on the editor or menu widget.
    if (standalone) {
        copyTheme(parse(standalone.dataset.theme));
        if (!theme) {
            previewScheme(draft.scheme);
            return;
        }
        selectPreset(standalone.dataset.preset);
        paint();
        return;
    }

    // Faces may relocate this script even when the error page has no theme editor.
    if (!document.querySelector('.dt-state')) return;

    if (panel && theme) {
        // The stock widget persists every click, and its preset buttons write a cookie and reload.
        // Use the public apply operation for previews. Only our Save action writes storage.
        const load = theme.load;
        theme.load = () => {
            theme.load = load;
            return draft;
        };
        theme.save = value => {
            if (value !== draft) copyTheme(value);
            paint();
        };
        document.addEventListener('click', event => {
            const choice = event.target.closest('[data-tc-preset]');
            if (!choice || !panel.contains(choice)) return;
            event.stopPropagation();
            const next = choice.dataset.tcPreset;
            if (next === preset) return;
            // Keep preview colors with their preset until Save or Cancel.
            const colors = {};
            for (const name of Object.keys(draft.tokens)) {
                if (name === '--p-primary-base' || name.startsWith('--p-surface-')) {
                    colors[name] = draft.tokens[name];
                    delete draft.tokens[name];
                }
            }
            palettes[preset] = colors;
            Object.assign(draft.tokens, palettes[next]);
            // The native click handler normally reloads the page. Keep the swatches
            // in sync with the draft when switching stylesheets in place instead.
            const surface = draft.tokens['--p-surface-500']?.match(/--p-([a-z]+)-500/)?.[1] || '';
            for (const swatch of panel.querySelectorAll('[data-tc-surface], [data-tc-primary]')) {
                const active = swatch.hasAttribute('data-tc-surface')
                    ? swatch.dataset.tcSurface === surface
                    : swatch.dataset.tcPrimary === (draft.tokens['--p-primary-base'] || '');
                swatch.setAttribute('aria-pressed', String(active));
                swatch.classList.toggle('p-state-active', active);
            }
            selectPreset(next);
            paint();
        }, true);
    }

    function layout(menuMode) {
        const wrapper = document.querySelector('.layout-wrapper');
        if (!wrapper.classList.contains('layout-menu-' + menuMode)) {
            wrapper.classList.remove('layout-menu-static', 'layout-menu-overlay', 'layout-menu-popup', 'layout-menu-horizontal');
            wrapper.classList.add('layout-menu-' + menuMode);
            document.dispatchEvent(new Event('portal-navigation-change'));
        }
        document.dispatchEvent(new Event('p-theme-change'));
    }

    function preview() {
        const menu = document.getElementById('config-form:menuMode');
        layout(menu?.querySelector('input:checked')?.value || state().menu);
    }

    function snapshot() {
        const s = state();
        return { languageTag: s.language, dateTime: s.settings, menuMode: s.menu,
            preset: s.preset, theme: s.theme };
    }

    function applySaved() {
        const committed = snapshot();
        palettes = {};
        layout(committed.menuMode);
        if (panel) {
            copyTheme(parse(committed.theme));
            selectPreset(committed.preset || initialPreset);
            paint();
        } else if (state().appearance === 'true') {
            previewScheme(parse(committed.theme).scheme);
            markScheme();
        }
        AdminTime.refresh();
        markPreset();
        return committed;
    }

    function loaded() {
        const committed = applySaved();
        if (committed.languageTag !== root.lang) location.reload();
    }

    function close() {
        const editor = document.getElementById('preferences');
        const button = document.getElementById('layout-config-button');
        const returnFocus = editor?.contains(document.activeElement);
        editor?.classList.remove('layout-config-active');
        button?.setAttribute('aria-expanded', 'false');
        if (returnFocus) button?.focus();
    }

    function cancel() {
        close();
        if (closing) return;
        closing = true;
        cancelAdminPreferences();
    }

    function cancelled() {
        closing = false;
        applySaved();
    }

    function save() {
        const params = panel ? [{name: 'preset', value: preset}, {name: 'theme', value: JSON.stringify(draft)}] : [];
        if (!panel && document.querySelector('input[name="admin-scheme"]')) {
            const settings = parse(state().theme);
            settings.scheme = draft.scheme;
            params.push({name: 'theme', value: JSON.stringify(settings)});
        }
        saveAdminPreferences(params);
    }

    function saved(args) {
        if (args?.validationFailed) return;
        close();
        const committed = applySaved();
        if (state().local === 'true') {
            try {
                localStorage.setItem(key(), JSON.stringify(committed));
            } catch {
                // The active session remains usable when the browser blocks storage.
            }
        }
        if (committed.languageTag !== root.lang) location.reload();
    }

    // Populate the controls before PrimeFaces initializes the configurator on DOMContentLoaded.
    if (panel && state().initialized === 'true') {
        copyTheme(parse(state().theme));
        selectPreset(state().preset || initialPreset);
        theme.apply(draft);
    }

    $(function () {
        const initial = state();
        $(document).on('pfAjaxComplete', panel ? markPreset : markScheme);
        if (initial.initialized !== 'true' || initial.browser !== AdminTime.browser) {
            const local = initial.local === 'true' ? stored() : {};
            const params = ['languageTag', 'dateTime', 'menuMode', 'preset', 'theme']
                .filter(name => typeof local[name] === 'string').map(name => ({ name, value: local[name] }));
            params.push({ name: 'browserZone', value: AdminTime.browser });
            syncAdminPreferences(params);
        } else {
            loaded();
        }
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !event.defaultPrevented && document.querySelector('#preferences.layout-config-active')) {
                cancel();
            }
        });
    });
    return { loaded, preview, previewScheme, cancel, cancelled, save, saved };
})();
