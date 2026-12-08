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
        // power4.out is the GSAP form of the page curve cubic-bezier(0.22, 1, 0.36, 1).
        const ease = 'power4.out';
        const context = gsap.context(() => {
          gsap.utils.toArray('.reveal').forEach(element => {
            gsap.from(element, {
              y: 10,
              opacity: 0,
              duration: 0.48,
              ease,
              scrollTrigger: { trigger: element, start: 'top 88%', once: true },
            });
          });
          const flow = root.querySelector('.flow');
          if (flow) {
            gsap.timeline({ scrollTrigger: { trigger: flow, start: 'top 82%', once: true } })
              .from(flow.querySelectorAll('.flow-step'), { y: 10, opacity: 0, duration: 0.48, ease, stagger: 0.06 })
              .fromTo(flow.querySelectorAll('.flow-line'), { '--draw': 0 }, { '--draw': 1, duration: 0.44, ease, stagger: 0.12 }, 0.16);
          }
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
        const groups = root.querySelectorAll('.code-group');
        if (!groups.length) return;
        await load('motion.js');
        if (current !== revision || reducedMotion.matches) return;
        const { animate, stagger } = window.Motion;
        const animation = animate(groups, { opacity: [0, 1], y: [6, 0] }, {
          duration: 0.36,
          delay: stagger(0.05, { startDelay: 0.2 }),
          ease: [0.22, 1, 0.36, 1],
        });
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
