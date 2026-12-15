// Let Growl render, escape and dismiss messages. Apply timing per item instead of per widget.
$(function () {
    const options = document.getElementById('toast-options')?.dataset;
    const host = document.getElementById('feedback:alerts_container');
    if (!host || !options) return;
    host.dataset.toastPosition = options.position;
    host.removeAttribute('aria-live'); // Each item has its own live region.
    function prepare(item) {
        if (!item.matches?.('.p-growl-item-container')) return;
        const severity = ['success', 'info', 'warn', 'error', 'fatal']
            .find(level => item.classList.contains('p-growl-' + level));
        if (!severity) return;
        const message = item.querySelector('.p-growl-item');
        message.setAttribute('role', ['error', 'fatal'].includes(severity) ? 'alert' : 'status');
        message.setAttribute('aria-atomic', 'true');
        if (severity === 'success') item.querySelector('.p-growl-severity').textContent = options.successLabel;

        const close = item.querySelector('.p-growl-icon-close');
        close.setAttribute('role', 'button');
        close.setAttribute('aria-label', options.dismiss);
        close.tabIndex = 0;
        close.addEventListener('keydown', event => {
            if (['Enter', ' ', 'Escape'].includes(event.key)) {
                event.preventDefault();
                event.stopPropagation();
                close.click();
            }
        });

        const life = Number(options[severity]);
        if (!(life > 0)) return;
        let timer;
        const pause = () => clearTimeout(timer);
        function resume() {
            pause();
            if (!item.matches(':hover, :focus-within')) timer = setTimeout(() => close.click(), life);
        }
        item.addEventListener('mouseenter', pause);
        item.addEventListener('mouseleave', resume);
        item.addEventListener('focusin', pause);
        item.addEventListener('focusout', () => queueMicrotask(resume));
        close.addEventListener('click', pause);
        resume();
    }
    new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(prepare)))
        .observe(host, { childList: true });
    Array.from(host.children).forEach(prepare);
});
