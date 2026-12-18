// Each Faces page owns one shell. PrimeFaces continues to manage the controls inside it.
document.addEventListener('DOMContentLoaded', () => {
    const find = id => document.getElementById(id);
    const shell = document.querySelector('.layout-wrapper');
    if (!shell) return;

    const nav = find('portal-navigation');
    const trigger = find('menu-button');
    const narrow = matchMedia('(max-width: 64rem)');
    const horizontal = () => !narrow.matches && shell.classList.contains('layout-menu-horizontal');
    const pinned = () => !narrow.matches && shell.classList.contains('layout-menu-static');
    const account = find('user-display');
    const panel = find('topbar-menu');
    const gear = find('layout-config-button');
    const editor = find('preferences');
    const guest = document.querySelector('.dt-state')?.dataset.local === 'true';
    const system = matchMedia('(prefers-color-scheme: dark)');

    function refreshScheme() {
        const value = getComputedStyle(document.documentElement).colorScheme;
        const night = value === 'dark' || (value !== 'light' && system.matches);
        const action = night ? 'light' : 'dark';
        for (const scheme of document.querySelectorAll('.scheme-toggle')) {
            scheme.dataset.target = action;
            scheme.title = scheme.dataset[action];
            scheme.setAttribute('aria-label', scheme.title);
            scheme.querySelector('i').className = night ? 'pi pi-sun' : 'pi pi-moon';
        }
        const color = document.querySelector('meta[name="theme-color"]');
        if (color) color.content = getComputedStyle(shell.querySelector('header')).backgroundColor;
    }
    document.addEventListener('click', ({target}) => {
        const button = target.closest('.scheme-toggle');
        if (button) AdminEditor.switchScheme(button.dataset.target);
    });
    $(document).on('pfAjaxComplete', refreshScheme);
    document.addEventListener('p-theme-change', refreshScheme);
    system.addEventListener('change', refreshScheme);
    refreshScheme();

    const groups = Array.from(nav.querySelectorAll('details'));
    const key = 'portal.nav.' + nav.querySelector('a')?.pathname;
    const normalize = path => path.replace(/\.xhtml$/, '').replace(/\/index$/, '/');
    const current = Array.from(nav.querySelectorAll('a')).find(link =>
        normalize(link.pathname) === normalize(location.pathname));
    current?.setAttribute('aria-current', 'page');

    function showNav(show) {
        nav.hidden = !show;
        trigger.setAttribute('aria-expanded', String(show));
    }

    // Guest inline groups remember their state within the tab. Flyouts start closed.
    function arrange() {
        // PrimeFaces paints the bar backdrop on a pseudo-element so the flyout
        // can filter the page behind it. A drawer is itself the overlay.
        const bar = horizontal();
        nav.classList.toggle('p-backdrop-navigation', bar);
        nav.classList.toggle('p-backdrop-overlay', !bar);
        for (const flyout of nav.querySelectorAll(':scope > details > .flyout')) {
            flyout.classList.toggle('p-backdrop-overlay', bar);
        }
        showNav(bar || pinned());
        let saved = [];
        try {
            const ids = guest && JSON.parse(sessionStorage.getItem(key));
            if (Array.isArray(ids)) saved = ids;
        } catch { /* Storage is optional. */ }
        for (const group of groups) {
            group.open = !bar && (group.contains(current) || saved.includes(group.id));
        }
    }
    for (const group of groups) {
        group.addEventListener('toggle', () => {
            if (!guest || horizontal()) return;
            try {
                sessionStorage.setItem(key, JSON.stringify(groups.filter(g => g.open).map(g => g.id)));
            } catch { /* Navigation also works without storage. */ }
        });
    }
    trigger.addEventListener('click', () => showNav(nav.hidden));
    narrow.addEventListener('change', arrange);
    document.addEventListener('portal-navigation-change', arrange);
    arrange();
    shell.setAttribute('data-nav-ready', '');

    function closeNavigation() {
        if (horizontal()) groups.forEach(group => group.open = false);
        else if (!pinned()) showNav(false);
    }
    function showAccount(show) {
        panel.hidden = !show;
        account.setAttribute('aria-expanded', String(show));
    }
    showAccount(false);
    account.addEventListener('click', () => showAccount(panel.hidden));
    panel.addEventListener('input', ({ target }) => {
        if (target.type !== 'search') return;
        const term = target.value.trim().toLocaleLowerCase();
        const entries = panel.querySelectorAll(':scope > :is(a, details, button)');
        for (const entry of entries) {
            entry.hidden = !entry.textContent.toLocaleLowerCase().includes(term);
            if (entry instanceof HTMLDetailsElement) entry.open = !!term && !entry.hidden;
        }
        panel.querySelector('.account-empty').hidden = Array.from(entries).some(entry => !entry.hidden);
    });

    function edit() {
        if (editor.classList.contains('layout-config-active')) return AdminEditor.cancel();
        editor.classList.add('layout-config-active');
        gear.setAttribute('aria-expanded', 'true');
        editor.querySelector('.layout-config-close').focus();
    }
    gear?.addEventListener('click', edit);
    editor?.querySelector('.layout-config-close').addEventListener('click', () => {
        AdminEditor.cancel();
        gear.focus();
    });
    panel.querySelector('.account-preferences')?.addEventListener('click', () => {
        showAccount(false);
        edit();
    });

    document.addEventListener('click', ({target}) => {
        if (!target.closest('.account')) showAccount(false);
        if (!nav.contains(target) && !trigger.contains(target)) closeNavigation();
        // Date selectors can attach their suggestion list outside the preference editor.
        if (editor?.classList.contains('layout-config-active') &&
            !target.closest('.scheme-toggle, #preferences, #layout-config-button, .account-preferences, .dt-options')) {
            AdminEditor.cancel();
        }
    });
    document.addEventListener('focusin', ({target}) => {
        if (!target.closest('.account')) showAccount(false);
        if (horizontal() && !nav.contains(target)) closeNavigation();
    });
    document.addEventListener('keydown', event => {
        const target = event.target;
        if (event.key === 'Enter' && target.matches('#topbar-menu input')) event.preventDefault();
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        if (!panel.hidden) {
            showAccount(false);
            account.focus();
        } else if (horizontal() && nav.contains(target)) {
            const group = target.closest('details[open]');
            if (group) {
                group.open = false;
                group.querySelector('summary').focus();
            }
        } else if (!pinned() && !horizontal() && !nav.hidden) {
            showNav(false);
            trigger.focus();
        }
    });
});
