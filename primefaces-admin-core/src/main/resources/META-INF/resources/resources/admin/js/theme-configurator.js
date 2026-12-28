// Optional bridge between the PrimeFaces configurator and the application's editable draft.
// Only the example configurator needs to intercept immediate saves and preset reloads.
window.connectAdminConfigurator = ({ draft, copyTheme, selectPreset, paint }) => {
    const panel = document.querySelector('.pref-theme')?.parentElement;
    const theme = window.PrimeFacesTheme;
    if (!panel || !theme) return null;

    const appearance = window.AdminAppearance;
    let palettes = {};

    // Translate just the built-in configurator without modifying its handlers or token values.
    function translateConfigurator() {
        const editor = panel.querySelector('.p-themeconfigurator');
        const labels = new Map(Array.from(panel.querySelectorAll('#configurator-labels [data-source]'),
            entry => [entry.dataset.source, entry.textContent]));
        if (!editor || !labels.size || editor.dataset.translated) return;
        editor.dataset.translated = "true";
        const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const key = node.data.trim();
            if (labels.has(key)) node.data = node.data.replace(key, labels.get(key));
        }
        editor.querySelectorAll('[title], [aria-label]').forEach(element => {
            for (const attr of ['title', 'aria-label']) {
                const key = element.getAttribute(attr);
                if (labels.has(key)) element.setAttribute(attr, labels.get(key));
            }
        });
    }
    $(translateConfigurator);
    $(document).on('pfAjaxComplete', translateConfigurator);

    function syncAnimations() {
        if (appearance.preset) $.fx.off = draft.tokens['--p-transition-duration'] === '0s';
    }

    function markPreset() {
        for (const choice of panel.querySelectorAll('[data-tc-preset]')) {
            const active = choice.dataset.tcPreset === appearance.preset;
            choice.setAttribute('aria-pressed', String(active));
            // PrimeFaces renders the selected preset as a filled button. Previewing a
            // stylesheet does not rerender the buttons, so mirror that markup here.
            choice.classList.toggle('p-button-outlined', !active);
            choice.classList.toggle('p-button-secondary', !active);
        }
    }

    // M3 binds configurator events once per widget instance. When Faces replaces the
    // editor, dispose its old controls before PrimeFaces reuses their client IDs.
    function beforeThemeUpdate(response) {
        const editor = panel?.querySelector('.pref-theme');
        if (editor && response?.querySelector('update[id="' + CSS.escape(editor.id) + '"]')) {
            $(editor).empty();
            PrimeFaces.ajax.Response.destroyDetachedComponents();
        }
    }

    function markScheme(scheme) {
        const control = panel.querySelector('[data-tc-setting="scheme"]');
        // Let SelectOneButton maintain its radio state, focus and visual selection.
        const widget = control && PrimeFaces.getComponentById(control.id);
        if (widget && widget.getSelectedValue() !== scheme) {
            widget.selectValue(scheme);
        }
    }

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

    function resetPalettes() {
        palettes = {};
    }

    return { syncAnimations, beforeThemeUpdate, markPreset, markScheme, resetPalettes };
};
