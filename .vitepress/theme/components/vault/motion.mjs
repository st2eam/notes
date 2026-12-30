import { animate } from "motion";

export const springs = {
  thumb: { type: "spring", stiffness: 800, damping: 80, mass: 4 },
  tabs: { type: "spring", stiffness: 245, damping: 36, mass: 1.2 },
  layout: { type: "spring", stiffness: 360, damping: 32, mass: 0.6 },
  press: { type: "spring", stiffness: 500, damping: 30, mass: 0.6 },
  panel: { type: "spring", stiffness: 420, damping: 40, mass: 0.5 },
  progress: { type: "spring", stiffness: 120, damping: 30, mass: 0.6 },
  swap: { type: "spring", stiffness: 460, damping: 30, mass: 0.55 },
  timeline: { type: "spring", stiffness: 120, damping: 24, mass: 1 },
  glide: { type: "spring", stiffness: 700, damping: 50, mass: 0.5 },
};
export const reduced = () =>
  typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const animations = new WeakMap();
export function move(element, keyframes, preset = "layout") {
  animations.get(element)?.stop();
  if (reduced()) {
    for (const [name, value] of Object.entries(keyframes))
      element.style[name] = Array.isArray(value) ? value.at(-1) : value;
    return;
  }
  const controls = animate(element, keyframes, springs[preset]);
  animations.set(element, controls);
  return controls;
}

// A shared highlight moves from the previous selected rectangle. The DOM always
// holds the final selected state, even if a transition is interrupted.
export const vGlide = {
  mounted(el, binding) {
    const target = () => el.querySelector(binding.value);
    let previous = target();
    const observer = new MutationObserver(() => {
      const next = target();
      if (next === previous) return;
      const old = previous;
      previous = next;
      if (!next || !old?.isConnected || reduced()) return;
      const a = old.getBoundingClientRect(),
        b = next.getBoundingClientRect();
      if (!a.width || !b.width || Math.abs(a.top - b.top) > el.clientHeight) return;
      const indicator = next.querySelector(".selection-fill");
      if (!indicator) return;
      move(indicator, {
        transform: [
          `translate(${a.left - b.left}px,${a.top - b.top}px) scaleX(${a.width / b.width})`,
          "translate(0px,0px) scaleX(1)",
        ],
      });
    });
    observer.observe(el, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-current", "aria-pressed", "aria-selected"],
    });
    el.stopGlide = () => observer.disconnect();
  },
  unmounted(el) {
    el.stopGlide?.();
  },
};
export function bindPress(root) {
  const selector =
    ".rail-link,.icon-button,.browse-name,.dir-toggle,.desk-page button:not(.vp-doc *),.workspace-sheet button,.switcher button,.lab-control button,.vault-modal button,.graph-settings button,.history-browser button,.fileline,.cover";
  let down;
  function up() {
    if (down) move(down, { scale: 1 }, "press");
    down = undefined;
  }
  function start(e) {
    if (e.button !== 0 || reduced()) return;
    up();
    const item = e.target.closest(selector);
    if (!item || item.disabled) return;
    down = item;
    move(
      item,
      { scale: item.classList.contains("rail-link") ? 0.98 : item.offsetWidth > 150 ? 0.985 : 0.97 },
      "press",
    );
  }
  root.addEventListener("pointerdown", start);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("blur", up);
  return () => {
    root.removeEventListener("pointerdown", start);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    window.removeEventListener("blur", up);
  };
}
