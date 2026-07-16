type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  heat: number;
};

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function initEmbers(canvas: HTMLCanvasElement): () => void {
  if (prefersReducedMotion()) {
    canvas.style.display = "none";
    return () => undefined;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return () => undefined;

  let width = 0;
  let height = 0;
  let raf = 0;
  let running = true;
  const particles: Particle[] = [];
  const mouse = { x: 0.65, y: 0.55, active: false };
  let scrollBoost = 0;

  const resize = (): void => {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const spawn = (count: number): void => {
    for (let i = 0; i < count; i += 1) {
      const baseX = width * (0.55 + Math.random() * 0.42);
      particles.push({
        x: baseX + (mouse.active ? (mouse.x * width - baseX) * 0.08 : 0),
        y: height * (0.55 + Math.random() * 0.4),
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.35 - Math.random() * 1.1 - scrollBoost * 0.4,
        size: 1 + Math.random() * 2.4,
        life: 0,
        maxLife: 70 + Math.random() * 90,
        heat: 0.5 + Math.random() * 0.5,
      });
    }
  };

  const frame = (): void => {
    if (!running) return;
    ctx.clearRect(0, 0, width, height);

    if (particles.length < 70) spawn(2);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life += 1;
      p.x += p.vx + (mouse.active ? (mouse.x * width - p.x) * 0.0008 : 0);
      p.y += p.vy;
      p.vy *= 0.995;
      p.vx += (Math.random() - 0.5) * 0.03;

      const t = p.life / p.maxLife;
      if (t >= 1 || p.y < -10) {
        particles.splice(i, 1);
        continue;
      }

      const alpha = (1 - t) * p.heat * 0.9;
      ctx.beginPath();
      ctx.fillStyle = `rgba(225, 29, 46, ${alpha})`;
      ctx.shadowColor = `rgba(180, 19, 31, ${alpha})`;
      ctx.shadowBlur = 8;
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();

      // smoke trail
      ctx.beginPath();
      ctx.fillStyle = `rgba(242, 239, 233, ${alpha * 0.08})`;
      ctx.shadowBlur = 0;
      ctx.arc(p.x + p.vx * 4, p.y - 6, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    scrollBoost *= 0.9;
    raf = requestAnimationFrame(frame);
  };

  const onMove = (e: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) / rect.width;
    mouse.y = (e.clientY - rect.top) / rect.height;
    mouse.active = true;
  };

  const onLeave = (): void => {
    mouse.active = false;
  };

  const onScroll = (): void => {
    scrollBoost = Math.min(scrollBoost + 0.35, 2);
  };

  resize();
  spawn(40);
  raf = requestAnimationFrame(frame);
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerleave", onLeave);
  window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("scroll", onScroll);
  };
}
