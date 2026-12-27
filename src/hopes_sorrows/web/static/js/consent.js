/** Nothing is recorded or sent until the visitor ticks the consent box. */
(() => {
    const box = document.getElementById('consent-box');
    const checkbox = document.getElementById('consent-checkbox');
    const hint = document.getElementById('consent-hint');
    const recordButton = document.getElementById('record-button');

    function showHint(show) {
        hint.hidden = !show;
        box.classList.toggle('needs-consent', show);
    }

    function guard(event) {
        const sharing = event.type === 'submit'
            ? event.target.id === 'text-demo-form'
            : recordButton.contains(event.target);
        // A running recording can always be stopped.
        if (!sharing || checkbox.checked || recordButton.classList.contains('recording')) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        showHint(true);
        checkbox.focus();
    }

    // Capture on the document runs before the page's own click and submit code.
    document.addEventListener('click', guard, true);
    document.addEventListener('submit', guard, true);
    checkbox.addEventListener('change', () => showHint(false));
})();
