/**
 * ai-bg.js — Premium AI background: soft aurora + neural-network particles.
 * Integrates as window.Portfolio.aiBg.init(). Does not touch layout or content.
 *
 * Accessibility: respects prefers-reduced-motion.
 * Performance: rAF loop, DPR-capped canvas, fewer nodes on mobile / low-end.
 */
(() => {
  "use strict";

  const P = (window.Portfolio = window.Portfolio || {});

  const COLORS = {
    aurora: [
      { r: 30, g: 60, b: 140 },
      { r: 20, g: 140, b: 180 },
      { r: 90, g: 50, b: 160 },
    ],
    node: "rgba(120, 200, 255, 0.55)",
    nodeCore: "rgba(200, 230, 255, 0.85)",
    line: "rgba(100, 180, 255, 0.12)",
    lineHot: "rgba(160, 120, 255, 0.18)",
  };

  function isLowEnd() {
    try {
      const mem = navigator.deviceMemory;
      const cores = navigator.hardwareConcurrency;
      if (typeof mem === "number" && mem <= 4) return true;
      if (typeof cores === "number" && cores <= 4) return true;
    } catch (_) {}
    return window.matchMedia("(max-width: 768px)").matches;
  }

  function createCanvas(host) {
    const canvas = document.createElement("canvas");
    canvas.className = "ai-bg__canvas";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    return canvas;
  }

  function init() {
    const host = document.querySelector(".bg");
    if (!host) return;
    if (host.classList.contains("bg--ai")) return;

    const reduce =
      (P.utils && typeof P.utils.prefersReducedMotion === "function"
        ? P.utils.prefersReducedMotion()
        : window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    host.classList.add("bg--ai");
    if (reduce) {
      host.classList.add("bg--ai-static");
      return;
    }

    const canvas = createCanvas(host);
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const low = isLowEnd();
    const nodeCount = low ? 28 : 48;
    const maxDist = low ? 110 : 140;
    const mouseInfluence = 48;

    let w = 0, h = 0, dpr = 1, raf = 0, last = 0;
    let mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let running = true;
    let nodes = [];
    let auroraPhase = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.75);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedNodes() {
      nodes = [];
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: 1.2 + Math.random() * 1.6,
          pulse: Math.random() * Math.PI * 2,
        });
      }
    }

    function onMove(e) {
      const t = e.touches ? e.touches[0] : e;
      if (!t) return;
      mouse.tx = t.clientX;
      mouse.ty = t.clientY;
    }

    function onLeave() {
      mouse.tx = -9999;
      mouse.ty = -9999;
    }

    function drawAurora(t) {
      auroraPhase = t * 0.00008;
      const centers = [
        { x: w * (0.2 + 0.05 * Math.sin(auroraPhase)), y: h * 0.15, c: COLORS.aurora[0], s: Math.max(w, h) * 0.55 },
        { x: w * (0.75 + 0.04 * Math.cos(auroraPhase * 0.8)), y: h * 0.35, c: COLORS.aurora[1], s: Math.max(w, h) * 0.5 },
        { x: w * 0.45, y: h * (0.85 + 0.03 * Math.sin(auroraPhase * 1.2)), c: COLORS.aurora[2], s: Math.max(w, h) * 0.6 },
      ];
      centers.forEach((g) => {
        const grd = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.s);
        const { r, g: gg, b } = g.c;
        grd.addColorStop(0, `rgba(${r},${gg},${b},0.14)`);
        grd.addColorStop(0.45, `rgba(${r},${gg},${b},0.05)`);
        grd.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
      });
    }

    function step(now) {
      if (!running) return;
      raf = requestAnimationFrame(step);
      const dt = Math.min(32, now - last || 16);
      last = now;

      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;

      ctx.clearRect(0, 0, w, h);
      drawAurora(now);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx * (dt / 16);
        n.y += n.vy * (dt / 16);
        n.pulse += 0.02 * (dt / 16);
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        n.x = Math.max(0, Math.min(w, n.x));
        n.y = Math.max(0, Math.min(h, n.y));

        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < mouseInfluence * mouseInfluence && d2 > 1) {
          const d = Math.sqrt(d2);
          const f = (1 - d / mouseInfluence) * 0.04;
          n.x += (dx / d) * f * 6;
          n.y += (dy / d) * f * 6;
        }
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > maxDist) continue;
          const alpha = (1 - dist / maxDist) * 0.35;
          ctx.strokeStyle = `rgba(120, 170, 255, ${alpha * 0.45})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const glow = 0.55 + 0.25 * Math.sin(n.pulse);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(100, 180, 255, ${0.06 * glow})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.nodeCore;
        ctx.globalAlpha = 0.55 + 0.25 * glow;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    function onVisibility() {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    }

    resize();
    seedNodes();
    window.addEventListener("resize", () => { resize(); if (nodes.length !== nodeCount) seedNodes(); }, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  P.aiBg = { init };

  function autoBoot() {
    try {
      if (P.aiBg && !document.querySelector(".ai-bg__canvas") && !document.querySelector(".bg--ai"))
        P.aiBg.init();
    } catch (e) {
      console.warn("[aiBg]", e);
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => setTimeout(autoBoot, 0));
  else setTimeout(autoBoot, 0);
})();
