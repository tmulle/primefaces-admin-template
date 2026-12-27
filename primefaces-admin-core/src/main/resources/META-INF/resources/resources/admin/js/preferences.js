// Keep PrimeFaces' live token editing separate from the portal's Save boundary.
window.AdminEditor = (() => {
    const appearance = window.AdminAppearance;
    const { key, stored, parse, validTokens, initialPreset } = appearance;
    const root = document.documentElement;
    const state = () => document.querySelector('.dt-state').dataset;
    const draft = { tokens: {} };
    const configurator = window.connectAdminConfigurator?.({ draft, copyTheme, selectPreset, paint });
    let closing = false;
    let committed;
    let switching = false;

    // The PrimeFaces configurator holds a reference to both settings and tokens.
    // Restore them in place so subsequent slider edits cannot revive discarded values.
    function copyTheme(source) {
        const tokens = draft.tokens;
        for (const name of Object.keys(tokens)) delete tokens[name];
        for (const name of ['scheme', 'input', 'density']) draft[name] = source[name];
        Object.assign(tokens, validTokens(source));
    }

    function selectPreset(name) {
        appearance.selectPreset(name);
        configurator?.markPreset();
    }

    function paint() {
        appearance.apply(draft);
        configurator?.syncAnimations();
    }

    // Fixed themes share the configurator's scheme field without loading its token editor.
    function previewScheme(value) {
        draft.scheme = value === 'light' || value === 'dark' ? value : undefined;
        paint();
    }

    function markScheme() {
        const scheme = draft.scheme || 'system';
        configurator?.markScheme(scheme);
        for (const input of document.querySelectorAll('input[name="admin-scheme"]')) {
            input.checked = input.value === scheme;
        }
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
        configurator?.resetPalettes();
        layout(committed.menuMode);
        copyTheme(parse(committed.theme));
        selectPreset(committed.preset || initialPreset);
        paint();
        markScheme();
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
        const params = configurator ? [{name: 'preset', value: appearance.preset}, {name: 'theme', value: JSON.stringify(draft)}] : [];
        if (!configurator && document.querySelector('input[name="admin-scheme"]')) {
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
    if (configurator && state().initialized === 'true') {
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
        $(document).on('pfAjaxComplete', () => { configurator?.markPreset(); markScheme(); });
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
    function beforeThemeUpdate(response) {
        configurator?.beforeThemeUpdate(response);
    }

    return { beforeThemeUpdate, switchScheme, schemeSaved, loaded, preview, previewScheme, cancel, cancelled, save, saved };
})();
