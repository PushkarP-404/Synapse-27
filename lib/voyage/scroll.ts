// Scroll -> voyage progress (0..1). Lenis smooths the wheel and touch input; GSAP ScrollTrigger
// measures progress across the #voyage track. Add more ScrollTriggers here for DOM animations.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { REDUCED_MOTION } from './config';

gsap.registerPlugin(ScrollTrigger);

export function initScroll(track: HTMLElement) {
  const state = { progress: 0 };

  let lenis: Lenis | null = null;
  const raf = (time: number) => lenis?.raf(time * 1000);
  if (!REDUCED_MOTION) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf); // one RAF loop for Lenis + GSAP
    gsap.ticker.lagSmoothing(0);
  }

  const trigger = ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => { state.progress = self.progress; },
  });

  /** scroll the page so the voyage lands on progress t */
  function scrollToProgress(t: number, immediate = false) {
    const y = trigger.start + (trigger.end - trigger.start) * t;
    if (lenis) lenis.scrollTo(y, { immediate, duration: 2.2 });
    else window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' });
  }

  function dispose() {
    trigger.kill();
    gsap.ticker.remove(raf);
    lenis?.destroy();
  }

  return { state, scrollToProgress, lenis, trigger, dispose };
}
