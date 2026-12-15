// Native login controls post directly to Quarkus. Follow the selected Faces locale.
document.addEventListener('invalid', function (event) {
    const field = event.target;
    if (field.dataset.requiredMessage && field.validity.valueMissing) {
        field.setCustomValidity(field.dataset.requiredMessage);
    }
}, true);
document.addEventListener('input', function (event) {
    if (event.target.dataset.requiredMessage) event.target.setCustomValidity('');
});

// Translate just the built-in configurator without modifying its handlers or token values.
function translateConfigurator() {
    const panel = document.querySelector('.p-themeconfigurator');
    const labels = new Map(Array.from(document.querySelectorAll('#configurator-labels [data-source]'),
        entry => [entry.dataset.source, entry.textContent]));
    if (!panel || !labels.size || panel.dataset.translated) return;
    panel.dataset.translated = "true";
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        const key = node.data.trim();
        if (labels.has(key)) node.data = node.data.replace(key, labels.get(key));
    }
    panel.querySelectorAll('[title], [aria-label]').forEach(element => {
        for (const attr of ['title', 'aria-label']) {
            const key = element.getAttribute(attr);
            if (labels.has(key)) element.setAttribute(attr, labels.get(key));
        }
    });
}
$(translateConfigurator);
$(document).on('pfAjaxComplete', translateConfigurator);
