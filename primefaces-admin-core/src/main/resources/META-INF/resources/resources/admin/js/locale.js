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
