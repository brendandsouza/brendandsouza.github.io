(() => {
    const html = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const progressBar = document.getElementById('scroll-progress');
    const navLinks = Array.from(document.querySelectorAll('.nav-link, .mobile-link'));
    const sections = Array.from(document.querySelectorAll('main section[id]'));

    // ------------------------------------------------------------------
    // Dynamic years of experience (since June 2020) & footer year
    // ------------------------------------------------------------------
    const now = new Date();
    const currentYearEl = document.getElementById('current-year');
    if (currentYearEl) {
        currentYearEl.textContent = String(now.getFullYear());
    }

    const yearsExpEl = document.getElementById('years-exp');
    if (yearsExpEl) {
        const start = new Date(2020, 5, 1); // June 2020
        const months =
            (now.getFullYear() - start.getFullYear()) * 12 +
            (now.getMonth() - start.getMonth());
        const years = Math.max(5, Math.floor(months / 12));
        yearsExpEl.textContent = `${years}+ yrs`;
    }

    // ------------------------------------------------------------------
    // Theme toggle (persisted)
    // ------------------------------------------------------------------
    const updateMetaTheme = (theme) => {
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            meta.setAttribute('content', theme === 'light' ? '#f8fafc' : '#090b10');
        }
    };

    updateMetaTheme(html.getAttribute('data-theme') || 'dark');

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const current = html.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            const next = current === 'light' ? 'dark' : 'light';
            html.setAttribute('data-theme', next);
            updateMetaTheme(next);
            try {
                localStorage.setItem('theme', next);
            } catch (e) {
                // ignore storage errors
            }
        });
    }

    // ------------------------------------------------------------------
    // Mobile menu toggle
    // ------------------------------------------------------------------
    const closeMobileMenu = () => {
        if (!menuToggle || !mobileMenu) return;
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.classList.remove('open');
        mobileMenu.hidden = true;
    };

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener('click', () => {
            const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
            if (isOpen) {
                closeMobileMenu();
            } else {
                menuToggle.setAttribute('aria-expanded', 'true');
                mobileMenu.hidden = false;
                mobileMenu.classList.add('open');
            }
        });

        mobileMenu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', closeMobileMenu);
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 900) {
                closeMobileMenu();
            }
        });
    }

    // ------------------------------------------------------------------
    // Scroll progress bar
    // ------------------------------------------------------------------
    let ticking = false;
    const updateProgress = () => {
        if (progressBar) {
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
            progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
        }
        ticking = false;
    };

    window.addEventListener(
        'scroll',
        () => {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(updateProgress);
            }
        },
        { passive: true }
    );
    updateProgress();

    // ------------------------------------------------------------------
    // Active nav highlighting via IntersectionObserver
    // ------------------------------------------------------------------
    if ('IntersectionObserver' in window && sections.length > 0) {
        const setActiveLink = (id) => {
            navLinks.forEach((link) => {
                const match = link.getAttribute('href') === `#${id}`;
                link.classList.toggle('active', match);
            });
        };

        const sectionObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
                if (visible.length > 0) {
                    const id = visible[0].target.id;
                    if (id === 'home') {
                        navLinks.forEach((link) => link.classList.remove('active'));
                    } else {
                        setActiveLink(id);
                    }
                }
            },
            {
                rootMargin: '-25% 0px -55% 0px',
                threshold: [0.1, 0.25, 0.5, 0.75]
            }
        );

        sections.forEach((section) => sectionObserver.observe(section));
    }

    // ------------------------------------------------------------------
    // Scroll reveal animations
    // ------------------------------------------------------------------
    const revealEls = document.querySelectorAll('.reveal');
    const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { rootMargin: '0px 0px -60px 0px', threshold: 0.08 }
        );

        revealEls.forEach((el) => revealObserver.observe(el));
    }

    // ------------------------------------------------------------------
    // Skills category filter
    // ------------------------------------------------------------------
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const skillCards = Array.from(document.querySelectorAll('.skill-card'));
    const skillsGrid = document.getElementById('skills-grid');

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter') || 'all';

            filterButtons.forEach((b) => {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-selected', String(isActive));
            });

            skillCards.forEach((card) => {
                const matches = filter === 'all' || card.getAttribute('data-category') === filter;
                card.classList.toggle('is-hidden', !matches);
                if (matches) {
                    card.classList.add('is-visible');
                }
            });

            if (skillsGrid) {
                skillsGrid.style.gridTemplateColumns = filter === 'all' ? '' : '1fr';
            }
        });
    });

    // ------------------------------------------------------------------
    // One-click email copy
    // ------------------------------------------------------------------
    const copyBtn = document.getElementById('copy-email');
    const copyLabel = document.getElementById('copy-email-label');
    const copyStatus = document.getElementById('copy-status');
    let copyTimer = null;

    if (copyBtn && copyLabel) {
        copyBtn.addEventListener('click', async () => {
            const email = copyBtn.getAttribute('data-email') || '';
            if (!email) return;

            let copied = false;
            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(email);
                    copied = true;
                }
            } catch (e) {
                copied = false;
            }

            if (!copied) {
                const temp = document.createElement('textarea');
                temp.value = email;
                temp.setAttribute('readonly', '');
                temp.style.position = 'fixed';
                temp.style.opacity = '0';
                document.body.appendChild(temp);
                temp.select();
                try {
                    copied = document.execCommand('copy');
                } catch (e) {
                    copied = false;
                }
                document.body.removeChild(temp);
            }

            if (copied) {
                copyBtn.classList.add('copied');
                copyLabel.textContent = 'Copied!';
                if (copyStatus) {
                    copyStatus.textContent = 'Email address copied to clipboard.';
                }
                clearTimeout(copyTimer);
                copyTimer = setTimeout(() => {
                    copyBtn.classList.remove('copied');
                    copyLabel.textContent = 'Copy Email';
                    if (copyStatus) {
                        copyStatus.textContent = '';
                    }
                }, 2200);
            }
        });
    }
})();
