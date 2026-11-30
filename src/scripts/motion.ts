/**
 * Smooth scrolling (Lenis) and restrained scroll animations (GSAP).
 * Nothing runs for visitors who ask their system for reduced motion.
 *
 * - [data-reveal]: fades and rises slightly when scrolled into view.
 *   Never put it on above-the-fold content (it would delay the page's main paint).
 * - [data-countup="42"]: counts up from 0 to the number when scrolled into view.
 */
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduce) {
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ autoRaf: false, anchors: { offset: -88 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Pause smooth scrolling while a modal dialog is open.
  new MutationObserver(() => {
    if (root.classList.contains('dialog-open')) lenis.stop();
    else lenis.start();
  }).observe(root, { attributes: true, attributeFilter: ['class'] });

  // Hand control from the CSS pre-hide to GSAP. fromTo() with explicit end values,
  // so the target state never depends on the (hidden) computed style.
  root.classList.add('motion-ready');
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
    gsap.fromTo(
      el,
      { y: 18, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      },
    );
  });

  gsap.utils.toArray<HTMLElement>('[data-countup]').forEach((el) => {
    const target = Number(el.dataset.countup);
    if (!Number.isFinite(target)) return;
    const counter = { value: 0 };
    el.textContent = '0';
    gsap.to(counter, {
      value: target,
      duration: 1.4,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => {
        el.textContent = Math.round(counter.value).toLocaleString();
      },
    });
  });
}
