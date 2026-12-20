/**
 * SATVIK – GSAP Animation Helpers
 *
 * Centralised ScrollTrigger and GSAP animations.
 * Respects prefers-reduced-motion and cleans up all ScrollTriggers.
 */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { RefObject } from "react";

gsap.registerPlugin(ScrollTrigger);

const REDUCED_MOTION = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Register all ScrollTriggers so they can be killed in cleanup. */
const registeredTriggers: ScrollTrigger[] = [];

export function registerTrigger(trig: ScrollTrigger) {
  registeredTriggers.push(trig);
}

export function killAllTriggers() {
  registeredTriggers.forEach((t) => t.kill());
  registeredTriggers.length = 0;
}

/** Reveal text lines with stagger (slide up + fade). */
export function revealLines(
  ref: RefObject<HTMLElement>,
  options: { delay?: number; duration?: number; stagger?: number; y?: number } = {}
) {
  if (REDUCED_MOTION) {
    gsap.set(ref.current, { clearProps: "all" });
    const children = ref.current?.querySelectorAll<HTMLElement>(".reveal-line");
    children?.forEach((el) => gsap.set(el, { clearProps: "all" }));
    return;
  }

  const { delay = 0, duration = 0.8, stagger = 0.1, y = 30 } = options;

  const tl = gsap.timeline({ delay });
  tl.from(ref.current?.querySelectorAll<HTMLElement>(".reveal-line"), {
    y,
    opacity: 0,
    duration,
    stagger,
    ease: "power3.out",
  });
  return tl;
}

/** Reveal a single element (fade + translateY). */
export function revealElement(
  ref: RefObject<HTMLElement>,
  options: { delay?: number; duration?: number; y?: number; opacity?: number } = {}
) {
  if (REDUCED_MOTION) {
    gsap.set(ref.current, { clearProps: "all" });
    return;
  }

  const { delay = 0, duration = 0.8, y = 30, opacity = 0 } = options;

  return gsap.from(ref.current, {
    y,
    opacity,
    duration,
    delay,
    ease: "power3.out",
  });
}

/** Stagger reveal for a list of cards/elements. */
export function revealStagger(
  ref: RefObject<HTMLElement>,
  options: { delay?: number; duration?: number; stagger?: number; y?: number; selector?: string } = {}
) {
  if (REDUCED_MOTION) {
    const sel = options.selector || ".reveal-card";
    ref.current?.querySelectorAll<HTMLElement>(sel).forEach((el) => gsap.set(el, { clearProps: "all" }));
    return;
  }

  const { delay = 0, duration = 0.8, stagger = 0.15, y = 30, selector = ".reveal-card" } = options;

  return gsap.from(ref.current?.querySelectorAll<HTMLElement>(selector), {
    y,
    opacity: 0,
    duration,
    delay,
    stagger,
    ease: "power3.out",
  });
}

/** Count-up animation for impact stats when scrolled into view. */
export function countUp(
  ref: RefObject<HTMLElement>,
  endValue: number,
  options: { duration?: number; delay?: number; prefix?: string; suffix?: string; decimals?: number } = {}
) {
  if (REDUCED_MOTION) {
    const el = ref.current;
    if (el) {
      const { prefix = "", suffix = "", decimals = 0 } = options;
      el.textContent = `${prefix}${endValue.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
    }
    return;
  }

  const { duration = 1.5, delay = 0, prefix = "", suffix = "", decimals = 0 } = options;
  const el = ref.current;
  if (!el) return;

  const obj = { value: 0 };

  gsap.to(obj, {
    value: endValue,
    duration,
    delay,
    ease: "power2.out",
    snap: { value: 1 },
    onUpdate: () => {
      el.textContent = `${prefix}${Math.round(obj.value).toLocaleString()}${suffix}`;
    },
  });
}

/** Scroll-triggered count-up. */
export function countUpOnScroll(
  ref: RefObject<HTMLElement>,
  endValue: number,
  options: { trigger?: string; start?: string; duration?: number; prefix?: string; suffix?: string } = {}
) {
  if (REDUCED_MOTION) {
    const el = ref.current;
    if (el) {
      const { prefix = "", suffix = "" } = options;
      el.textContent = `${prefix}${endValue.toLocaleString()}${suffix}`;
    }
    return;
  }

  const { trigger = ".count-trigger", start = "top 85%", duration = 1.5, prefix = "", suffix = "" } = options;
  const el = ref.current;
  if (!el) return;

  const obj = { value: 0 };

  const trig = ScrollTrigger.create({
    trigger: el.closest(trigger) || el,
    start,
    once: true,
    onEnter: () => {
      gsap.to(obj, {
        value: endValue,
        duration,
        ease: "power2.out",
        snap: { value: 1 },
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(obj.value).toLocaleString()}${suffix}`;
        },
      });
    },
  });

  registerTrigger(trig);
  return trig;
}

/** Draw a line (SVG stroke) as user scrolls. */
export function drawLineOnScroll(
  ref: RefObject<SVGSVGElement | SVGLineElement | SVGPathElement>,
  options: { start?: string; end?: string; duration?: number } = {}
) {
  if (REDUCED_MOTION) {
    const el = ref.current;
    if (el) {
      el.style.strokeDasharray = "auto";
      el.style.strokeDashoffset = "0";
    }
    return;
  }

  const { start = "top 90%", end = "bottom 10%" } = options;
  const el = ref.current;
  if (!el) return;

  const length = "getTotalLength" in el ? el.getTotalLength() : 0;

  if (length > 0) {
    el.style.strokeDasharray = `${length} ${length}`;
    el.style.strokeDashoffset = `${length}`;
  }

  const trig = ScrollTrigger.create({
    trigger: el,
    start,
    end,
    scrub: true,
    onUpdate: (self) => {
      if ("getTotalLength" in el) {
        const length = el.getTotalLength();
        const progress = self.progress;
        el.style.strokeDashoffset = `${length * (1 - progress)}`;
      }
    },
  });

  registerTrigger(trig);
  return trig;
}

/** Parallax scrub on an element (moves slower than scroll). */
export function parallax(
  ref: RefObject<HTMLElement>,
  options: { speed?: number; start?: string; end?: string } = {}
) {
  if (REDUCED_MOTION) {
    gsap.set(ref.current, { clearProps: "transform" });
    return;
  }

  const { speed = 0.2, start = "top bottom", end = "bottom top" } = options;
  const el = ref.current;
  if (!el) return;

  const trig = ScrollTrigger.create({
    trigger: el,
    start,
    end,
    scrub: true,
    onUpdate: (self) => {
      const y = -(self.progress * 100) * speed;
      gsap.set(el, { y });
    },
  });

  registerTrigger(trig);
  return trig;
}

/** Pin a section for horizontal scroll timeline. */
export function pinHorizontalTimeline(
  ref: RefObject<HTMLElement>,
  options: { start?: string; end?: string } = {}
) {
  if (REDUCED_MOTION) return;

  const { start = "top top", end = "+=300%" } = options;
  const el = ref.current;
  if (!el) return;

  const trig = ScrollTrigger.create({
    trigger: el,
    start,
    end,
    pin: true,
    anticipatePin: 1,
  });

  registerTrigger(trig);
  return trig;
}

/** Fade/slide page transition. */
export function pageEnter(node: HTMLElement) {
  if (REDUCED_MOTION) {
    gsap.set(node, { clearProps: "all" });
    return;
  }
  return gsap.fromTo(
    node,
    { opacity: 0.92, y: 12 },
    { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "opacity,transform" }
  );
}

export function pageExit(node: HTMLElement) {
  if (REDUCED_MOTION) {
    gsap.set(node, { clearProps: "all" });
    return;
  }
  return gsap.to(node, {
    opacity: 0,
    y: -20,
    duration: 0.3,
    ease: "power2.in",
  });
}
