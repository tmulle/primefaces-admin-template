// Keep PrimeFaces' live token editing separate from the portal's Save boundary.
window.AdminEditor = (() => {
    const appearance = window.AdminAppearance;
    const { key, stored, parse, validTokens, initialPreset } = appearance;
    const root = document.documentElement;
    const state = () => document.querySelector('.dt-state').dataset;
    const panel = document.querySelector('.pref-theme')?.parentElement;
    const theme = window.PrimeFacesTheme;
    const draft = { tokens: {} };
    let palettes = {};
    let closing = false;
    let committed;
    let switching = false;

    // The PF 17 M2 configurator holds a reference to both settings and tokens.
    // Restore them in place so subsequent slider edits cannot revive discarded values.
    function copyTheme(source) {
        const tokens = draft.tokens;
        for (const name of Object.keys(tokens)) delete tokens[name];
        for (const name of ['scheme', 'input', 'density']) draft[name] = source[name];
        Object.assign(tokens, validTokens(source));
    }

    function selectPreset(name) {
        appearance.selectPreset(name);
        markPreset();
    }

    function markPreset() {
        if (!panel) return;
        for (const choice of panel.querySelectorAll('[data-tc-preset]')) {
            const active = choice.dataset.tcPreset === appearance.preset;
            choice.setAttribute('aria-pressed', String(active));
            // PrimeFaces renders the selected preset as a filled button. Previewing a
            // stylesheet does not rerender the buttons, so mirror that markup here.
            choice.classList.toggle('p-button-outlined', !active);
            choice.classList.toggle('p-button-secondary', !active);
        }
    }

    function paint() {
        appearance.apply(draft);
        if (theme && appearance.preset) $.fx.off = draft.tokens['--p-transition-duration'] === '0s';
    }

    // Fixed themes share the configurator's scheme field without loading its token editor.
    function previewScheme(value) {
        draft.scheme = value === 'light' || value === 'dark' ? value : undefined;
        paint();
    }

    function markScheme() {
        for (const choice of document.querySelectorAll('[data-tc-scheme]')) {
            const active = choice.dataset.tcScheme === (draft.scheme || 'system');
            choice.classList.toggle('p-state-active', active);
            choice.setAttribute('aria-pressed', String(active));
        }
        for (const input of document.querySelectorAll('input[name="admin-scheme"]')) {
            input.checked = input.value === (draft.scheme || 'system');
        }
    }

    if (panel && theme) {
        // The stock widget persists every click, and its preset buttons write a cookie and reload.
        // Use the public apply operation for previews. The portal owns persistence.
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
            if (next === appearance.preset) return;
            // Keep preview colors with their preset until Save or Cancel.
            const colors = {};
            for (const name of Object.keys(draft.tokens)) {
                if (name === '--p-primary-base' || name.startsWith('--p-surface-')) {
                    colors[name] = draft.tokens[name];
                    delete draft.tokens[name];
                }
            }
            palettes[appearance.preset] = colors;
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
        committed = snapshot();
        palettes = {};
        layout(committed.menuMode);
        copyTheme(parse(committed.theme));
        selectPreset(committed.preset || initialPreset);
        paint();
        markScheme();
        markPreset();
    }

    function loaded() {
        applySaved();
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
        const params = panel ? [{name: 'preset', value: appearance.preset}, {name: 'theme', value: JSON.stringify(draft)}] : [];
        if (!panel && document.querySelector('input[name="admin-scheme"]')) {
            const settings = parse(state().theme);
            settings.scheme = draft.scheme;
            params.push({name: 'theme', value: JSON.stringify(settings)});
        }
        for (const field of document.querySelectorAll('.dt-pattern')) {
            // Save can run before the debounced AJAX preview has submitted the latest text.
            params.push({name: field.dataset.field, value: field.value});
        }
        saveAdminPreferences(params);
    }

    function saved(args) {
        if (args?.validationFailed) return;
        close();
        applySaved();
        persistGuest();
        if (committed.languageTag !== root.lang) location.reload();
    }

    function persistGuest() {
        if (state().local === 'true') {
            try {
                localStorage.setItem(key(), JSON.stringify(committed));
            } catch {
                // The active session remains usable when the browser blocks storage.
            }
        }
    }

    // A switch is independent of Save. Keep any other edits in the active draft.
    function switchScheme(scheme) {
        if (!committed || switching || state().initialized !== 'true') return;
        switching = true;
        previewScheme(scheme);
        markScheme();
        switchAdminScheme([{name: 'scheme', value: scheme}]);
    }

    function schemeSaved(args) {
        if (!switching) return;
        switching = false;
        if (args && !args.validationFailed) {
            committed.theme = state().theme;
            persistGuest();
        } else {
            previewScheme(parse(committed.theme).scheme);
        }
        markScheme();
    }

    // Populate the controls before PrimeFaces initializes the configurator on DOMContentLoaded.
    if (panel && state().initialized === 'true') {
        copyTheme(parse(state().theme));
        selectPreset(state().preset || initialPreset);
        paint();
    }

    $(function () {
        const initial = state();
        // The request supplies the locale. Only the browser knows the device time zone.
        let browserZone = 'UTC';
        try {
            browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || browserZone;
        } catch {
            // Restricted browsers retain the server's UTC fallback.
        }
        $(document).on('pfAjaxComplete', () => { markPreset(); markScheme(); });
        if (initial.initialized !== 'true' || initial.browser !== browserZone) {
            const local = initial.local === 'true' ? stored() : {};
            const params = ['languageTag', 'dateTime', 'menuMode', 'preset', 'theme']
                .filter(name => typeof local[name] === 'string').map(name => ({ name, value: local[name] }));
            params.push({ name: 'browserZone', value: browserZone });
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
    window.addEventListener('pageshow', event => {
        // A page restored from history may belong to a previous sign-in.
        if (event.persisted) location.reload();
    });
    return { switchScheme, schemeSaved, loaded, preview, previewScheme, cancel, cancelled, save, saved };
})();
