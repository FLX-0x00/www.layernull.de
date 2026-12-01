// Layer 0 · Progressive Client Enhancements
// Zero dependencies · CSP 'self' compliant · Reduced-motion aware

const prefersMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');

// === 1. Responsive Site Navigation (Popover <-> Inline) ===
(() => {
    const header = document.querySelector('.site-header');
    const inner = header?.querySelector('.header-inner');
    const menuBtn = header?.querySelector('.menu-button');
    const menu = document.getElementById('site-menu');
    if (!header || !inner || !menuBtn || !menu) return;

    const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
    let lastCollapsedWidth = 0;

    const syncLayout = (forceMeasure = false) => {
        const currentlyWide = header.classList.contains('is-wide');
        const headerWidth = header.clientWidth;

        if (!forceMeasure && !currentlyWide && headerWidth <= lastCollapsedWidth) {
            return;
        }

        const wasOpen = supportsPopover
            ? menu.matches(':popover-open')
            : menu.classList.contains('is-open');

        header.classList.add('is-measuring', 'is-wide');
        menu.removeAttribute('popover');

        const fitsInline = inner.scrollWidth <= inner.clientWidth;

        if (fitsInline) {
            menu.classList.remove('is-open');
            menuBtn.setAttribute('aria-expanded', 'false');
            lastCollapsedWidth = 0;
        } else {
            header.classList.remove('is-wide');
            lastCollapsedWidth = headerWidth;
            menu.setAttribute('popover', 'auto');
            if (wasOpen) {
                if (supportsPopover) {
                    menu.showPopover();
                } else {
                    menu.classList.add('is-open');
                    menuBtn.setAttribute('aria-expanded', 'true');
                }
            }
        }

        requestAnimationFrame(() => {
            header.classList.remove('is-measuring');
        });
    };

    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => syncLayout(false));
        ro.observe(header);
    }
    syncLayout(true);

    if (supportsPopover) {
        menu.addEventListener('toggle', (event) => {
            menuBtn.setAttribute('aria-expanded', String(event.newState === 'open'));
        });
    } else {
        menuBtn.addEventListener('click', () => {
            const open = menu.classList.toggle('is-open');
            menuBtn.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', (event) => {
            if (menu.classList.contains('is-open') && !header.contains(event.target)) {
                menu.classList.remove('is-open');
                menuBtn.setAttribute('aria-expanded', 'false');
            }
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                menu.classList.remove('is-open');
                menuBtn.setAttribute('aria-expanded', 'false');
                menuBtn.focus();
            }
        });
    }

    menu.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || header.classList.contains('is-wide')) return;
        if (supportsPopover && menu.hasAttribute('popover') && menu.matches(':popover-open')) {
            menu.hidePopover();
        } else {
            menu.classList.remove('is-open');
            menuBtn.setAttribute('aria-expanded', 'false');
        }
    });
})();

// === 2. Scrollspy (Native CSS scroll-target-group + IO Fallback) ===
(() => {
    const navLinks = Array.from(document.querySelectorAll('#site-menu a.nav-link'));
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    if (!navLinks.length || !sections.length) return;

    const setAriaCurrent = (activeLink) => {
        for (const link of navLinks) {
            if (link === activeLink) {
                link.setAttribute('aria-current', 'true');
            } else {
                link.removeAttribute('aria-current');
            }
        }
    };

    if (CSS.supports('scroll-target-group: auto')) {
        const syncNativeCurrent = () => {
            const active = document.querySelector('#site-menu a.nav-link:target-current');
            setAriaCurrent(active);
        };
        syncNativeCurrent();
        document.addEventListener('scrollend', syncNativeCurrent, { passive: true });
    } else if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    const targetHref = `#${entry.target.id}`;
                    let matched = null;
                    for (const link of navLinks) {
                        const isMatch = link.getAttribute('href') === targetHref;
                        link.classList.toggle('target-current', isMatch);
                        if (isMatch) matched = link;
                    }
                    setAriaCurrent(matched);
                }
            },
            { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
        );
        for (const section of sections) io.observe(section);
    }
})();

// === 3. Scroll Progress Bar Fallback (for browsers without animation-timeline: scroll()) ===
(() => {
    if (CSS.supports('animation-timeline', 'scroll()') || !prefersMotion.matches) return;
    const progress = document.getElementById('scroll-progress');
    if (!progress) return;

    const updateProgress = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        progress.style.scale = `${ratio} 1`;
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
})();

// === 4. Ticker Pause / Resume Control (WCAG 2.2.2) ===
(() => {
    const bar = document.querySelector('.ticker-bar');
    const btn = document.getElementById('ticker-toggle');
    if (!bar || !btn) return;

    btn.addEventListener('click', () => {
        const paused = bar.classList.toggle('is-paused');
        btn.textContent = paused ? '[ Resume ]' : '[ Pause ]';
    });
})();

// === 5. Terminal Typing Effect (Progressive, Reduced-Motion Safe) ===
(() => {
    const target = document.getElementById('typer');
    const cursor = document.querySelector('.cursor');
    if (!target || !prefersMotion.matches) return;

    const fullText = target.textContent.trim() || 'Physical Privilege Escalation.';
    target.textContent = '';
    cursor?.classList.add('is-typing');

    let index = 0;
    const tick = () => {
        if (index <= fullText.length) {
            target.textContent = fullText.slice(0, index);
            index += 1;
            window.setTimeout(tick, 42 + Math.random() * 38);
        }
    };
    window.setTimeout(tick, 260);
})();

// === 6. Mail Obfuscation & One-Click Copy ===
(() => {
    const decode = (encoded) => atob(encoded.split('').reverse().join(''));
    const liveStatus = document.getElementById('live-status');

    for (const anchor of document.querySelectorAll('a[data-mail]')) {
        const addr = decode(anchor.dataset.mail);
        const params = new URLSearchParams();
        if (anchor.dataset.subject) {
            params.set('subject', anchor.dataset.subject);
        }
        if (anchor.dataset.body) {
            params.set('body', anchor.dataset.body.split('|').join('\n'));
        }
        const query = params.toString().replace(/\+/g, '%20');
        anchor.href = `mailto:${addr}${query ? `?${query}` : ''}`;
        if (anchor.hasAttribute('data-mail-show')) {
            anchor.textContent = addr;
        }
    }

    for (const copyBtn of document.querySelectorAll('.copy-mail-btn[data-mail]')) {
        const addr = decode(copyBtn.dataset.mail);
        copyBtn.hidden = false;
        copyBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(addr);
                copyBtn.dataset.copied = 'true';
                copyBtn.textContent = '[ Copied ]';
                if (liveStatus) {
                    liveStatus.textContent = 'Adresse in die Zwischenablage kopiert.';
                }
                window.setTimeout(() => {
                    delete copyBtn.dataset.copied;
                    copyBtn.textContent = '[ Copy ]';
                }, 2200);
            } catch {
                window.location.href = `mailto:${addr}`;
            }
        });
    }
})();

// === 7. Scroll-Driven Reveal Fallback ===
(() => {
    if (
        CSS.supports('(animation-timeline: view()) and (animation-range: entry)') ||
        !prefersMotion.matches
    ) {
        return;
    }

    const els = document.querySelectorAll('.reveal, .stagger-group > *');
    if (!els.length || !('IntersectionObserver' in window)) return;

    document.documentElement.classList.add('js-reveal-ready');
    const io = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    io.unobserve(entry.target);
                }
            }
        },
        { threshold: 0.12 }
    );
    for (const el of els) io.observe(el);
})();
