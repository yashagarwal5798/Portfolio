/**
 * main.js — application entry point.
 * Boots each module in dependency order; one failing module never stops the others.
 *
 * Load order (index.html): utils → theme → animations → ui → github → leetcode → ai-bg → main
 * Everything shares the window.Portfolio namespace (no build step, works from file://).
 */
(() => {
  "use strict";

  const P = window.Portfolio;
  if (!P || !P.utils) { console.error("[portfolio] utils.js did not load; scripts are out of order."); return; }

  const MODULES = ["theme", "animations", "ui", "github", "leetcode", "aiBg"];

  function boot() {
    MODULES.forEach((name) => {
      const mod = P[name];
      if (!mod || typeof mod.init !== "function") { console.warn(`[portfolio] module "${name}" is missing — check the <script> order.`); return; }
      try { mod.init(); } catch (err) { console.error(`[portfolio] module "${name}" failed to start`, err); }
    });

    // Premium hero load + subtle mouse parallax
    const hero = document.querySelector(".hero--premium");
    const card = document.getElementById("profile-card");
    if (hero) {
      requestAnimationFrame(() => hero.classList.add("is-loaded"));

      if (card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let raf = null;
        const onMove = (e) => {
          if (raf) return;
          raf = requestAnimationFrame(() => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = `translateY(-6px) rotateX(${y * -6}deg) rotateY(${x * 8}deg) scale(1.02)`;
            raf = null;
          });
        };
        const onLeave = () => { card.style.transform = ""; };
        card.addEventListener("mousemove", onMove, { passive: true });
        card.addEventListener("mouseleave", onLeave);
      }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
