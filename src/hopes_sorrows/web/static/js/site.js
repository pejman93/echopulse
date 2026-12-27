// Shared page behaviour: mobile menu, header state, scroll reveal
(function () {
    const nav = document.querySelector('.nav-bar');
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('site-menu');

    function setMenu(open) {
        if (!nav || !toggle) return;
        nav.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    if (toggle && menu) {
        toggle.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
        menu.addEventListener('click', (e) => {
            if (e.target.closest('a')) setMenu(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') setMenu(false);
        });
        document.addEventListener('click', (e) => {
            if (nav.classList.contains('menu-open') && !nav.contains(e.target)) setMenu(false);
        });
        window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
            if (e.matches) setMenu(false);
        });
    }

    // Header gets a firmer edge once the page scrolls
    if (nav) {
        const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Reveal content blocks as they enter the viewport
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = document.querySelectorAll(
        '.feature-card, .stat-card, .tech-card, .category-detail, .step, .chart-container, .detail-card, .section-header'
    );
    if (!reduceMotion && 'IntersectionObserver' in window && targets.length) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

        targets.forEach((el, i) => {
            el.classList.add('reveal');
            el.style.setProperty('--reveal-delay', `${(i % 4) * 60}ms`);
            io.observe(el);
        });
    }
})();
