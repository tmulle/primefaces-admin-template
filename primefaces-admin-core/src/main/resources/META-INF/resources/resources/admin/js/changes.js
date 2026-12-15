// Each opted-in form owns a baseline. Keep previously visited wizard steps across AJAX replacements.
window.AdminChanges = (() => {
    const forms = new Map();
    let pending;
    let listening = false;

    function tracked(form) {
        return form?.id && (form.matches('[data-track-changes="true"]') ||
            form.querySelector('[data-track-changes="true"]'));
    }

    function state(form) {
        if (!forms.has(form.id)) forms.set(form.id, {initial: new Map(), changed: new Set(), manual: false});
        return forms.get(form.id);
    }

    function values(form) {
        const fields = new Map();
        for (const field of form.elements) {
            if (!field.name || field.disabled || !field.matches('input,textarea,select') ||
                field.closest('[data-ignore-changes]') || ['hidden','submit','button','image','reset'].includes(field.type)) continue;
            let value;
            if (field.type === 'checkbox' || field.type === 'radio') value = field.checked ? field.value : null;
            else if (field.type === 'file') value = Array.from(field.files, file => [file.name, file.size, file.lastModified]);
            else if (field.multiple && field.options) value = Array.from(field.selectedOptions, option => option.value);
            else value = field.value;
            if (!fields.has(field.name)) fields.set(field.name, []);
            fields.get(field.name).push(value);
        }
        return fields;
    }

    function scan(form) {
        if (!tracked(form)) return;
        const record = state(form);
        for (const [name, entries] of values(form)) {
            const value = JSON.stringify(entries);
            if (!record.initial.has(name)) record.initial.set(name, value);
            if (record.initial.get(name) === value) record.changed.delete(name);
            else record.changed.add(name);
        }
    }

    function isDirty(id) {
        const dirty = record => Boolean(record && (record.manual || record.changed.size));
        return id ? dirty(forms.get(id)) : [...forms.values()].some(dirty);
    }

    function beforeUnload(event) {
        event.preventDefault();
        event.returnValue = true;
    }

    // Install the native prompt only while edits exist, preserving normal back/forward caching.
    function watch() {
        const active = isDirty();
        if (active === listening) return;
        listening = active;
        if (active) window.addEventListener('beforeunload', beforeUnload);
        else window.removeEventListener('beforeunload', beforeUnload);
    }

    function refresh() {
        for (const [id] of forms) {
            if (!tracked(document.getElementById(id))) forms.delete(id);
        }
        for (const form of document.forms) scan(form);
        watch();
    }

    function reset(id) {
        forms.delete(id);
        scan(document.getElementById(id));
        watch();
    }

    function resetAll() {
        forms.clear();
        refresh();
    }

    function markDirty(id) {
        const form = document.getElementById(id);
        if (!tracked(form)) return;
        state(form).manual = true;
        watch();
    }

    function confirm(action, id) {
        if (!isDirty(id)) {
            action();
            return;
        }
        pending = {action, id};
        PF('changesDialog').show();
    }

    function discard() {
        const choice = pending;
        pending = null;
        PF('changesDialog').hide();
        if (!choice) return;
        if (choice.id) reset(choice.id);
        else resetAll();
        choice.action();
    }

    // PrimeFaces follows a Faces redirect before oncomplete. Only accept the expected save destination.
    function savedRedirect(id, xml, destination) {
        const url = xml?.querySelector('redirect')?.getAttribute('url');
        if (url && new URL(url, location.href).pathname === destination) reset(id);
    }

    $(function () {
        refresh();
        $(document).on('input.adminChanges change.adminChanges', event => {
            const form = event.target.form;
            if (!tracked(form)) return;
            scan(form);
            watch();
        }).on('pfAjaxComplete', refresh);
        document.addEventListener('reset', () => setTimeout(refresh, 0));
        window.faces?.ajax?.addOnEvent(event => {
            if (event.status === 'success') refresh();
        });

        // New tabs, downloads, fragment links and command links have their own behavior.
        document.addEventListener('click', event => {
            if (!isDirty() || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
                event.metaKey || event.shiftKey || event.altKey) return;
            const link = event.target.closest('a[href]');
            if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') ||
                link.getAttribute('href').startsWith('#') || link.origin !== location.origin ||
                (link.hash && link.pathname === location.pathname && link.search === location.search)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            confirm(() => location.assign(link.href));
        }, true);
    });

    return {isDirty, markDirty, reset, resetAll, confirm, discard, savedRedirect, dismiss() { pending = null; }};
})();
