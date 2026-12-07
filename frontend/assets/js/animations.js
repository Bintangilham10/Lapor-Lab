(() => {
  // The static file preview keeps native scrolling without Express vendor routes.
  if (!['http:', 'https:'].includes(location.protocol)) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mouseScroll = matchMedia('(hover: hover) and (pointer: fine)');
  const vendor = new URL('../vendor/', document.currentScript.src);
  const scripts = new Map();
  let cleanup = () => {};
  let view;
  let revision = 0;

  function load(name) {
    if (!scripts.has(name)) {
      scripts.set(name, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL(name, vendor);
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      }).catch(error => {
        scripts.delete(name);
        throw error;
      }));
    }
    return scripts.get(name);
  }

  function reset() {
    revision += 1;
    cleanup();
    cleanup = () => {};
  }

  async function render(page, root) {
    view = { page, root };
    const current = ++revision;
    if (reducedMotion.matches) return;

    try {
      if (page === 'beranda') {
        const smoothWheel = mouseScroll.matches;
        await load('gsap.js');
        await Promise.all([load('scroll-trigger.js'), smoothWheel && load('lenis.js')]);
        if (current !== revision || reducedMotion.matches) return;

        const { gsap, ScrollTrigger, Lenis } = window;
        gsap.registerPlugin(ScrollTrigger);
        const context = gsap.context(() => {
          gsap.utils.toArray('.preparation section').forEach(section => {
            gsap.from(section, {
              y: 10,
              opacity: 0.8,
              duration: 0.45,
              ease: 'power2.out',
              scrollTrigger: { trigger: section, start: 'top 85%', once: true },
            });
          });
        }, root);
        cleanup = () => context.revert();

        if (smoothWheel) {
          const stylesheet = document.createElement('link');
          stylesheet.rel = 'stylesheet';
          stylesheet.href = new URL('lenis.css', vendor);
          document.head.append(stylesheet);
          const lenis = new Lenis({ smoothWheel: true, syncTouch: false });
          const tick = time => lenis.raf(time * 1000);
          lenis.on('scroll', ScrollTrigger.update);
          gsap.ticker.add(tick);
          cleanup = () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
            stylesheet.remove();
            context.revert();
          };
        }
      } else if (page === 'diterima') {
        const code = root.querySelector('#report-code');
        if (!code) return;
        await load('motion.js');
        if (current !== revision || reducedMotion.matches) return;
        const animation = window.Motion.animate(code, { y: [6, 0] }, { duration: 0.24, ease: 'easeOut' });
        cleanup = () => animation.cancel();
      }
    } catch {
      // Content stays usable if an animation asset cannot be loaded.
      if (current === revision) reset();
    }
  }

  function refreshPreferences() {
    reset();
    if (view) void render(view.page, view.root);
  }

  reducedMotion.addEventListener('change', refreshPreferences);
  mouseScroll.addEventListener('change', refreshPreferences);
  window.laporLabAnimations = { reset, render };
})();
