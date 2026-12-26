/**
 * Cyber ECG Pulse —— 装饰性心电波形背景（Canvas 2D，无依赖）。
 *
 * 只是视觉示意，不读取、也不代表任何网络测速或服务器状态。
 *
 * 性能思路：波形只在尺寸或主题变化时描一次，存成一条“视口宽 + 一个循环周期”的长图；
 * 之后每帧只按偏移贴图。长图本身是周期性的，因此循环处没有接缝。
 * 两块画布（首屏 / 全站底层）共用一个 requestAnimationFrame 循环，看不见的那块不绘制。
 */

const bump = (t: number, center: number, width: number) => Math.exp(-(((t - center) / width) ** 2));
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** 一次心跳，t ∈ [0,1)：平稳基线 → 短波 → 尖峰 → 回落 → 恢复波 → 基线。首尾都回到 0。 */
export function heartbeat(t: number, gain = 1): number {
  return (
    0.11 * bump(t, 0.17, 0.026) -
    0.13 * gain * bump(t, 0.278, 0.009) +
    gain * bump(t, 0.3, 0.0105) -
    0.32 * gain * bump(t, 0.324, 0.0115) +
    0.22 * bump(t, 0.47, 0.04) +
    0.035 * bump(t, 0.58, 0.02)
  );
}

/** 连续波形：每一拍的峰高按 gains 轮换，整体以 period × gains.length 为周期。 */
export function wave(x: number, period: number, gains: readonly number[]): number {
  const u = mod(x / period, gains.length);
  const i = Math.floor(u);
  return heartbeat(u - i, gains[i] ?? 1);
}

export const easeInOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

interface LayerSpec {
  /** 基线位置（画布内的 CSS 像素） */
  y: number;
  amp: number;
  period: number;
  gains: readonly number[];
  /** 向左流动的速度，像素/秒 */
  speed: number;
  alpha: number;
  color: string;
  core: string;
  line: number;
  glow: boolean;
  /** 滚动视差系数，各层不同 */
  depth: number;
  particles: number;
}

interface Layer extends LayerSpec {
  strip: HTMLCanvasElement;
  loop: number;
  top: number;
  height: number;
}

const GAINS_A = [1, 0.82, 0.94];
const GAINS_B = [0.9, 1, 0.7, 0.85];
const GAINS_C = [0.75, 1];
const INTRO_MS = 1500;

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/** 把一层波形描成长图。发光用几遍由粗到细的描边叠出来，比 shadowBlur 便宜得多。 */
function buildLayer(spec: LayerSpec, width: number, dpr: number): Layer {
  const pad = spec.glow ? 14 : 4;
  const top = spec.amp * 1.02 + pad;
  const height = top + spec.amp * 0.36 + pad;
  const loop = spec.period * spec.gains.length;
  const strip = makeCanvas((width + loop) * dpr, height * dpr);
  const g = strip.getContext('2d')!;
  g.scale(dpr, dpr);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  for (let x = -2; x <= width + loop + 2; x += 1.25) g.lineTo(x, top - wave(x, spec.period, spec.gains) * spec.amp);
  const passes: [number, number, string][] = spec.glow
    ? [[16, 0.05, spec.color], [9, 0.09, spec.color], [4.5, 0.22, spec.color], [spec.line, 1, spec.core]]
    : [[spec.line, 1, spec.core]];
  for (const [w, a, color] of passes) {
    g.lineWidth = w;
    g.globalAlpha = a;
    g.strokeStyle = color;
    g.stroke();
  }
  return { ...spec, strip, loop, top, height };
}

/** 光点与扫描光带的贴图 */
function makeSprite(color: string) {
  const c = makeCanvas(48, 48);
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  r.addColorStop(0, '#f0fffb');
  r.addColorStop(0.14, color);
  r.addColorStop(0.4, color + '40');
  r.addColorStop(1, color + '00');
  g.fillStyle = r;
  g.fillRect(0, 0, 48, 48);
  return c;
}
function makeBeam(color: string) {
  const c = makeCanvas(128, 1);
  const g = c.getContext('2d')!;
  const l = g.createLinearGradient(0, 0, 128, 0);
  l.addColorStop(0, color + '00');
  l.addColorStop(0.7, color + '2e');
  l.addColorStop(1, color + '00');
  g.fillStyle = l;
  g.fillRect(0, 0, 128, 1);
  return c;
}

class Scene {
  readonly ctx: CanvasRenderingContext2D;
  layers: Layer[] = [];
  w = 0;
  h = 0;
  dpr = 1;
  last = 0;
  color = '#5eead4';
  sprite!: HTMLCanvasElement;
  beam!: HTMLCanvasElement;
  private key = '';

  readonly canvas: HTMLCanvasElement;
  readonly hero: HTMLElement | null;

  constructor(canvas: HTMLCanvasElement, hero: HTMLElement | null) {
    this.canvas = canvas;
    this.hero = hero;
    this.ctx = canvas.getContext('2d')!;
  }

  /** 重新量尺寸；只有宽度、主题或层数变化时才重画长图。 */
  measure(dark: boolean, lite: boolean) {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    const small = w < 768;
    // 首屏最高 1.75 倍、手机 1.5 倍；底层是淡背景，用 1 倍即可
    this.dpr = this.hero ? Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75) : 1;
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    const specs = this.hero ? this.heroSpecs(small, lite) : this.ambientSpecs(small, lite, dark);
    const key = JSON.stringify([w, this.dpr, specs.map((s) => ({ ...s, y: 0 }))]);
    if (key === this.key) {
      specs.forEach((s, i) => (this.layers[i]!.y = s.y));
      return;
    }
    this.key = key;
    this.color = this.hero || dark ? '#5eead4' : '#0d9488';
    this.sprite = makeSprite(this.color);
    this.beam = makeBeam(this.color);
    this.layers = specs.map((s) => buildLayer(s, w, this.dpr));
  }

  private heroSpecs(small: boolean, lite: boolean): LayerSpec[] {
    const { h } = this;
    const main = { gains: GAINS_A, color: '#10b981', core: '#7ff5df', line: 2, glow: true };
    const soft = { color: '#5eead4', core: '#5eead4', line: 1.25, glow: false, particles: 0 };
    if (this.w < 1024) {
      // 手机：主波形走文字与演示卡片之间的空隙，辅助波形贴近首屏底部
      const text = this.hero!.querySelector<HTMLElement>('.hero-grid > :first-child');
      const end = text ? text.offsetTop + text.offsetHeight : h * 0.8;
      this.hero!.style.setProperty('--veil-end', `${Math.round(end)}px`);
      const list: LayerSpec[] = [
        { ...main, y: end + 58, amp: 48, period: small ? 190 : 260, speed: 78, alpha: 0.9, depth: 0.12, particles: 2 },
        { ...soft, y: h - 22, amp: 26, period: 150, gains: GAINS_B, speed: 42, alpha: 0.34, depth: 0.3 },
      ];
      return lite ? list.slice(0, 1) : list;
    }
    const amp = Math.min(150, h * 0.19);
    const list: LayerSpec[] = [
      { ...main, y: h - amp * 0.36 - 14, amp, period: 330, speed: 112, alpha: 0.95, depth: 0.16, particles: 4 },
      { ...soft, y: Math.max(64, h * 0.14), amp: 58, period: 250, gains: GAINS_B, speed: 66, alpha: 0.34, depth: 0.42 },
      { ...soft, y: h * 0.54, amp: 96, period: 420, gains: GAINS_C, speed: 38, alpha: 0.13, depth: 0.28 },
    ];
    return lite ? list.slice(0, 1) : list;
  }

  private ambientSpecs(small: boolean, lite: boolean, dark: boolean): LayerSpec[] {
    const { h } = this;
    const tone = dark ? { color: '#5eead4', core: '#5eead4' } : { color: '#0d9488', core: '#0d9488' };
    const base = { ...tone, line: 1.4, glow: false, particles: 0 };
    const k = dark ? 1 : 0.85;
    const list: LayerSpec[] = [
      { ...base, y: h * 0.62, amp: small ? 48 : 92, period: small ? 200 : 340, gains: GAINS_A, speed: small ? 40 : 54, alpha: 0.3 * k, depth: 0.12, particles: 1 },
      { ...base, y: h * 0.24, amp: 54, period: 260, gains: GAINS_B, speed: 34, alpha: 0.17 * k, depth: 0.2 },
      { ...base, y: h * 0.9, amp: 70, period: 430, gains: GAINS_C, speed: 22, alpha: 0.12 * k, depth: 0.07 },
    ];
    return small || lite ? list.slice(0, 1) : list;
  }

  /**
   * @param t      动画时间（秒）
   * @param scroll 当前滚动位置
   * @param reveal 开场绘制进度 0–1
   * @param still  静态模式：不画光点与扫描光
   */
  draw(t: number, scroll: number, reveal: number, still: boolean) {
    const { ctx, w, h, dpr } = this;
    if (!this.layers.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const shown = w * reveal;
    const beamW = Math.min(420, w * 0.4);
    const beamX = mod(t * (this.hero ? 230 : 110), w + beamW * 2.4) - beamW;

    for (const l of this.layers) {
      // 首屏各层随滚动下沉；底层在视口内循环移动，永远不会滚空
      const y = this.hero ? l.y + scroll * l.depth : mod(l.y - scroll * l.depth, h + l.height) - (l.height - l.top);
      if (y - l.top > h || y + l.height < 0) continue;
      const off = mod(t * l.speed, l.loop);
      ctx.globalAlpha = l.alpha;
      if (shown > 0) ctx.drawImage(l.strip, off * dpr, 0, shown * dpr, l.height * dpr, 0, y - l.top, shown, l.height);
      if (still) continue;

      // 扫描光经过时，把这一段波形再叠亮一次
      if (l.glow && reveal === 1) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) {
          const a = Math.max(0, beamX + beamW * (0.34 + i * 0.1));
          const b = Math.min(w, beamX + beamW * (0.44 + i * 0.1));
          if (b <= a) continue;
          ctx.globalAlpha = [0.12, 0.26, 0.42, 0.56, 0.42, 0.16][i]!;
          ctx.drawImage(l.strip, (off + a) * dpr, 0, (b - a) * dpr, l.height * dpr, a, y - l.top, b - a, l.height);
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // 沿波形移动的信号光点，带三段拖尾
      for (let i = 0; i < l.particles; i++) {
        const head = mod(t * (l.speed * 0.9 + i * 17) + (i * w) / l.particles, w + 80) - 40;
        for (let k = 0; k < 3; k++) {
          const px = head - k * 7;
          if (px > shown) continue;
          const size = (this.hero ? 20 : 14) - k * 4;
          ctx.globalAlpha = (this.hero ? 0.9 : 0.4) * (1 - k * 0.32);
          ctx.drawImage(this.sprite, px - size / 2, y - wave(px + off, l.period, l.gains) * l.amp - size / 2, size, size);
        }
      }
      if (reveal < 1 && l.glow) {
        ctx.globalAlpha = 1;
        ctx.drawImage(this.sprite, shown - 17, y - wave(shown + off, l.period, l.gains) * l.amp - 17, 34, 34);
      }
    }
    if (!still) {
      ctx.globalAlpha = (this.hero ? 0.62 : 0.2) * reveal;
      ctx.drawImage(this.beam, beamX, 0, beamW, h);
    }
    ctx.globalAlpha = 1;
  }
}

/** 是否播放开场绘制：从站外进入或刷新首页时播放，站内跳转与后退不重复播放。不写任何浏览器存储。 */
function shouldPlayIntro(): boolean {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (nav?.type === 'reload') return true;
  if (nav?.type === 'back_forward') return false;
  return !document.referrer.startsWith(location.origin + '/');
}

export function startEcg(): void {
  const ambientEl = document.querySelector<HTMLCanvasElement>('canvas[data-ecg="ambient"]');
  const heroEl = document.querySelector<HTMLCanvasElement>('canvas[data-ecg="hero"]');
  const scenes = [heroEl, ambientEl].filter((c): c is HTMLCanvasElement => Boolean(c?.getContext('2d')));
  if (!scenes.length) return;

  const heroSection = heroEl?.closest<HTMLElement>('.hero') ?? null;
  const hero = heroEl && heroSection ? new Scene(heroEl, heroSection) : null;
  const ambient = ambientEl ? new Scene(ambientEl, null) : null;
  const heroGrid = heroSection?.querySelector<HTMLElement>('.hero-bg .grid') ?? null;
  const heroGlow = heroSection?.querySelector<HTMLElement>('.hero-bg .glow') ?? null;
  const ambientGrid = document.querySelector<HTMLElement>('.ecg-grid');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  let raf = 0;
  let clock = 0; // 动画时间；暂停期间不走，恢复后不会跳帧
  let prev = 0;
  let intro = heroSection?.dataset.intro === 'true' && !reduced.matches && shouldPlayIntro() ? 0 : INTRO_MS;
  let heroEnd = 0;
  let gridShift = -1;
  let lite = false;
  let slow = 0;
  let sampled = 0;

  const isStill = () => reduced.matches;
  const measure = () => {
    heroEnd = heroSection ? heroSection.offsetTop + heroSection.offsetHeight : 0;
    const dark = root.dataset.theme === 'dark';
    hero?.measure(dark, lite);
    ambient?.measure(dark, lite);
  };
  const setState = (s: string) => {
    for (const x of [hero, ambient]) if (x && x.canvas.dataset.state !== s) x.canvas.dataset.state = s;
  };

  const paint = (now: number, force: boolean) => {
    const still = isStill();
    const y = still ? 0 : window.scrollY;
    const mobile = window.innerWidth < 768;
    const reveal = easeInOut(Math.min(1, intro / INTRO_MS));
    if (hero && (force || (y < heroEnd && now - hero.last >= (mobile || lite ? 32 : 15.5)))) {
      hero.last = now;
      hero.draw(clock / 1000, y, reveal, still);
    }
    // 首屏仍占满视口时，底层被完全遮住，不必绘制
    if (ambient && (force || (y + window.innerHeight > heroEnd && now - ambient.last >= 32))) {
      ambient.last = now;
      ambient.draw(clock / 1000 + 7, y, 1, still);
    }
    if (y !== gridShift) {
      gridShift = y;
      if (heroGrid && y < heroEnd) heroGrid.style.transform = `translate3d(0,${(y * 0.1).toFixed(1)}px,0)`;
      if (heroGlow && y < heroEnd) heroGlow.style.transform = `translate3d(0,${(y * 0.05).toFixed(1)}px,0)`;
      if (ambientGrid) ambientGrid.style.transform = `translate3d(0,${(-mod(y * 0.05, 44)).toFixed(1)}px,0)`;
    }
  };

  const frame = (now: number) => {
    // 运行中途开启“减少动态效果”：不依赖 change 事件是否及时送达
    if (isStill()) {
      sync();
      return;
    }
    raf = requestAnimationFrame(frame);
    const dt = prev ? now - prev : 16;
    prev = now;
    clock += Math.min(dt, 64);
    if (intro < INTRO_MS) intro += Math.min(dt, 64);
    // 头几秒持续掉帧的设备，降为单层、30 帧
    if (!lite && sampled < 150) {
      sampled += 1;
      if (sampled > 20 && dt > 34) slow += 1;
      if (sampled === 150 && slow > 60) {
        lite = true;
        measure();
      }
    }
    paint(now, false);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    prev = 0;
  };
  const sync = () => {
    stop();
    if (isStill()) {
      intro = INTRO_MS;
      setState('static');
      paint(performance.now(), true);
    } else if (document.hidden) setState('paused');
    else {
      setState('running');
      raf = requestAnimationFrame(frame);
    }
  };

  measure();
  sync();

  let pending = 0;
  const remeasure = () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      measure();
      paint(performance.now(), true);
    });
  };
  const ro = new ResizeObserver(remeasure);
  for (const s of [hero, ambient]) if (s) ro.observe(s.canvas);
  new MutationObserver(remeasure).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', (e) => e.persisted && sync());
  reduced.addEventListener('change', sync);
}
