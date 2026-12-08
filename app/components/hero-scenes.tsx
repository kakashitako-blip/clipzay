/* Pure motion-graphic scenes for the hero panel (owner, 2026-12-08: "pure animation", no photos).
 * Each scene is a function of time, drawn in a 1600×900 SVG space, so the wide "long video" and the
 * 9:16 clip cropped out of it stay frame-for-frame in sync. Colours from MOTION.md (dark mode). */

export type SceneId = "podcast" | "trailer" | "reality" | "stream" | "vlog";

export const SCENE_W = 1600;
export const SCENE_H = 900;
/** The 9:16 reframe box, in scene units: tall enough to read, short enough to survive a wide crop. */
export const BOX_Y = 150;
export const BOX_H = 600;
export const BOX_W = (BOX_H * 9) / 16;

const ORANGE = "#FFA463";
const PANEL = "#111829";
const MIST = "#192136";
const LINE = "#243049";
const NIGHT = "#05080F";

const tau = Math.PI * 2;

/** Shared gradients, defined once per <svg> (ids are prefixed so two svgs on a page don't clash). */
function Defs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-brand`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F5680F" />
        <stop offset="1" stopColor="#D4370A" />
      </linearGradient>
      <linearGradient id={`${p}-cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".22" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0A0F1E" />
        <stop offset="1" stopColor="#1A2340" />
      </linearGradient>
      <radialGradient id={`${p}-glow`}>
        <stop offset="0" stopColor="#FF8A3D" stopOpacity=".45" />
        <stop offset="1" stopColor="#FF8A3D" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/* ---------- podcast: two speakers, a mic, a live waveform; the talking side lights up ---------- */
function Podcast({ s, p }: { s: number; p: string }) {
  const talk = Math.floor(s / 1.6) % 2; // 0 left, 1 right
  const bars = 72;
  return (
    <g>
      <rect width={SCENE_W} height={SCENE_H} fill={PANEL} />
      <circle cx={talk ? 1080 : 520} cy={380} r={330} fill={`url(#${p}-glow)`} />
      {[520, 1080].map((x, i) => {
        const on = talk === i;
        const pulse = on ? 1 + 0.04 * Math.sin(s * tau * 1.6) : 1;
        return (
          <g key={x} transform={`translate(${x} 380) scale(${pulse})`}>
            <circle r={150} fill={MIST} stroke={on ? ORANGE : LINE} strokeWidth={on ? 6 : 3} />
            <circle cy={-30} r={46} fill="#fff" opacity={on ? 0.85 : 0.35} />
            <path d="M -80 82 Q 0 -10 80 82 Z" fill="#fff" opacity={on ? 0.85 : 0.35} />
          </g>
        );
      })}
      {/* mic */}
      <g transform="translate(800 330)">
        <rect x={-34} y={-80} width={68} height={130} rx={34} fill="#fff" opacity=".9" />
        <path d="M -58 10 Q -58 90 0 90 Q 58 90 58 10" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={8} />
        <rect x={-4} y={90} width={8} height={90} fill="#fff" opacity=".5" />
        <rect x={-50} y={176} width={100} height={10} rx={5} fill="#fff" opacity=".5" />
      </g>
      {/* waveform */}
      {Array.from({ length: bars }, (_, i) => {
        const x = 110 + i * ((SCENE_W - 220) / (bars - 1));
        const side = i < bars / 2 ? 0 : 1;
        const amp = side === talk ? 1 : 0.28;
        const h = 14 + amp * 110 * Math.abs(Math.sin(i * 0.55 + s * 5.2) * Math.sin(i * 0.21 - s * 2.3));
        return <rect key={i} x={x - 5} y={760 - h / 2} width={10} height={h} rx={5} fill={side === talk ? ORANGE : "#fff"} opacity={side === talk ? 0.9 : 0.25} />;
      })}
    </g>
  );
}

/* ---------- movie trailer: letterboxed night city, parallax skyline, the moon ---------- */
function Trailer({ s, p }: { s: number; p: string }) {
  const back = Array.from({ length: 14 }, (_, i) => ({ w: 120 + ((i * 53) % 90), h: 220 + ((i * 97) % 260) }));
  const front = Array.from({ length: 11 }, (_, i) => ({ w: 150 + ((i * 71) % 110), h: 160 + ((i * 131) % 230) }));
  const row = (list: { w: number; h: number }[], speed: number, fill: string, op: number, windows: boolean) => {
    const total = list.reduce((a, b) => a + b.w + 18, 0);
    let x = -((s * speed) % total);
    const out: React.ReactNode[] = [];
    for (let rep = 0; rep < 2; rep++)
      list.forEach((b, i) => {
        const bx = x;
        x += b.w + 18;
        if (bx > SCENE_W || bx + b.w < 0) return;
        out.push(
          <g key={`${rep}-${i}`}>
            <rect x={bx} y={790 - b.h} width={b.w} height={b.h} fill={fill} opacity={op} />
            {windows &&
              Array.from({ length: Math.floor(b.h / 46) * 3 }, (_, k) => {
                const lit = (Math.sin(k * 12.9898 + i * 78.233 + Math.floor(s * 0.8 + k) * 3.1) + 1) / 2 > 0.62;
                return lit ? <rect key={k} x={bx + 22 + (k % 3) * ((b.w - 44) / 3)} y={790 - b.h + 26 + Math.floor(k / 3) * 46} width={16} height={22} fill={ORANGE} opacity={0.55} /> : null;
              })}
          </g>,
        );
      });
    return out;
  };
  return (
    <g>
      <rect width={SCENE_W} height={SCENE_H} fill={`url(#${p}-sky)`} />
      <circle cx={1150} cy={300} r={260} fill={`url(#${p}-glow)`} />
      <circle cx={1150} cy={300} r={82} fill={`url(#${p}-brand)`} />
      {row(back, 18, "#fff", 0.07, false)}
      {row(front, 46, "#0A0F1E", 1, true)}
      <rect y={790} width={SCENE_W} height={110} fill="#0A0F1E" />
      {/* letterbox */}
      <rect width={SCENE_W} height={96} fill={NIGHT} />
      <rect y={SCENE_H - 96} width={SCENE_W} height={96} fill={NIGHT} />
    </g>
  );
}

/* ---------- reality show: stage, two sweeping spotlights, a podium, slow confetti ---------- */
function Reality({ s, p }: { s: number; p: string }) {
  const cone = (x: number, ang: number) => {
    const len = 820;
    const half = 0.2;
    const a1 = ang - half;
    const a2 = ang + half;
    return <polygon points={`${x},40 ${x + Math.sin(a1) * len},${40 + Math.cos(a1) * len} ${x + Math.sin(a2) * len},${40 + Math.cos(a2) * len}`} fill={`url(#${p}-cone)`} />;
  };
  return (
    <g>
      <rect width={SCENE_W} height={SCENE_H} fill={PANEL} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={140 + i * 170} y={120} width={26} height={520} fill="#fff" opacity={0.04 + 0.05 * ((Math.sin(s * 2 + i) + 1) / 2)} />
      ))}
      {cone(380, 0.42 * Math.sin(s * 0.9) + 0.35)}
      {cone(1220, 0.42 * Math.sin(s * 0.9 + 2.2) - 0.35)}
      <ellipse cx={800} cy={760} rx={620} ry={90} fill={MIST} />
      <ellipse cx={800} cy={752} rx={300} ry={40} fill="#fff" opacity=".08" />
      {/* two contestants behind the desk, the winner's side glows and nods */}
      {[720, 880].map((x, i) => {
        const win = Math.floor(s / 2.2) % 2 === i;
        const bob = win ? Math.sin(s * tau * 1.2) * 6 : 0;
        return (
          <g key={x} transform={`translate(${x} ${470 + bob})`}>
            <circle cy={-40} r={44} fill="#fff" opacity={win ? 0.9 : 0.4} />
            <path d="M -78 96 Q -78 18 0 18 Q 78 18 78 96 Z" fill={win ? ORANGE : "#fff"} opacity={win ? 0.9 : 0.3} />
          </g>
        );
      })}
      <rect x={690} y={560} width={220} height={190} fill={MIST} stroke={LINE} strokeWidth={3} />
      <rect x={690} y={560} width={220} height={14} fill={`url(#${p}-brand)`} />
      {Array.from({ length: 26 }, (_, i) => {
        const x = (i * 211) % SCENE_W;
        const y = ((s * (40 + (i % 5) * 12) + i * 97) % 760) + 60;
        const r = s * 60 + i * 40;
        return <rect key={i} x={x} y={y} width={14} height={8} fill={i % 3 ? "#fff" : ORANGE} opacity={i % 3 ? 0.35 : 0.8} transform={`rotate(${r} ${x + 7} ${y + 4})`} />;
      })}
    </g>
  );
}

/* ---------- live stream: game floor grid, a turning crystal, health bars, chat rising ---------- */
function Stream({ s, p }: { s: number; p: string }) {
  const chat = [0.7, 0.45, 0.85, 0.55, 0.65, 0.4, 0.8];
  const step = 92;
  const off = (s * 46) % step;
  const spin = Math.sin(s * 1.4);
  return (
    <g>
      <rect width={SCENE_W} height={SCENE_H} fill="#0A0F1E" />
      {/* perspective floor */}
      {Array.from({ length: 13 }, (_, i) => (
        <line key={`v${i}`} x1={640} y1={430} x2={640 + (i - 6) * 210} y2={SCENE_H} stroke="#fff" strokeOpacity=".08" strokeWidth={2} />
      ))}
      {Array.from({ length: 7 }, (_, i) => {
        const k = ((i + (s * 0.6) % 1) / 7) ** 2;
        const y = 430 + k * 470;
        return <line key={`h${i}`} x1={0} y1={y} x2={1100} y2={y} stroke="#fff" strokeOpacity={0.03 + k * 0.08} strokeWidth={2} />;
      })}
      <circle cx={640} cy={400} r={300} fill={`url(#${p}-glow)`} />
      <g transform={`translate(640 ${400 + Math.sin(s * 2) * 18})`}>
        <polygon points={`0,-170 ${120 * spin},0 0,170 ${-120 * spin},0`} fill={`url(#${p}-brand)`} />
        <polygon points={`0,-170 ${120 * spin},0 0,0`} fill="#fff" opacity=".18" />
      </g>
      {/* HUD */}
      <rect x={70} y={70} width={110} height={44} rx={8} fill="#fff" />
      <circle cx={96} cy={92} r={8} fill="#FB7185" />
      <text x={112} y={101} fontFamily="ui-monospace, monospace" fontSize={26} fontWeight={700} fill="#0D1630">LIVE</text>
      <rect x={70} y={136} width={320} height={14} rx={7} fill="#fff" opacity=".12" />
      <rect x={70} y={136} width={320 * (0.55 + 0.25 * Math.sin(s * 0.7))} height={14} rx={7} fill={ORANGE} />
      {/* chat */}
      <rect x={1130} y={0} width={470} height={SCENE_H} fill={PANEL} />
      {chat.map((w, i) => {
        const y = SCENE_H - 60 - i * step - off;
        return (
          <g key={i} opacity={Math.min(1, Math.max(0, y / 200))}>
            <circle cx={1185} cy={y} r={22} fill={i % 3 === 0 ? ORANGE : MIST} />
            <rect x={1222} y={y - 26} width={330 * w} height={52} rx={12} fill="#fff" opacity=".1" />
          </g>
        );
      })}
    </g>
  );
}

/* ---------- vlog: a map, a route drawing itself, pins, a travelling dot ---------- */
const ROUTE: [number, number][] = [
  [180, 700], [360, 560], [560, 620], [720, 420], [900, 470], [1060, 300], [1260, 360], [1420, 200],
];
function Vlog({ s, p }: { s: number; p: string }) {
  const seg = ROUTE.slice(1).map((pt, i) => Math.hypot(pt[0] - ROUTE[i][0], pt[1] - ROUTE[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  const prog = ((s * 0.16) % 1.15) / 1.0;
  const drawn = Math.min(1, prog) * total;
  let acc = 0;
  let dot: [number, number] = ROUTE[0];
  for (let i = 0; i < seg.length; i++) {
    if (acc + seg[i] >= drawn) {
      const f = (drawn - acc) / seg[i];
      dot = [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * f, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * f];
      break;
    }
    acc += seg[i];
    dot = ROUTE[i + 1];
  }
  const d = `M ${ROUTE.map((pt) => pt.join(" ")).join(" L ")}`;
  return (
    <g>
      <rect width={SCENE_W} height={SCENE_H} fill={PANEL} />
      <path d="M -40 520 C 200 380 420 470 560 330 S 900 120 1120 210 S 1500 160 1660 60 L 1660 900 L -40 900 Z" fill={MIST} />
      <path d="M -40 760 C 260 640 560 760 860 650 S 1360 600 1660 520 L 1660 900 L -40 900 Z" fill="#fff" opacity=".04" />
      <circle cx={1330} cy={170} r={200} fill={`url(#${p}-glow)`} />
      <circle cx={1330} cy={170} r={56} fill={`url(#${p}-brand)`} />
      <path d={d} fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth={6} strokeDasharray="4 18" strokeLinecap="round" />
      <path d={d} fill="none" stroke={ORANGE} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total - drawn} />
      {ROUTE.filter((_, i) => i % 2 === 1 || i === ROUTE.length - 1).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y - 34})`}>
          <path d="M 0 34 C -26 4 -26 -26 0 -26 C 26 -26 26 4 0 34 Z" fill="#fff" opacity=".85" />
          <circle cy={-6} r={9} fill={PANEL} />
        </g>
      ))}
      <circle cx={dot[0]} cy={dot[1]} r={18} fill={ORANGE} />
      <circle cx={dot[0]} cy={dot[1]} r={18 + 14 * ((s * 1.5) % 1)} fill="none" stroke={ORANGE} strokeOpacity={1 - ((s * 1.5) % 1)} strokeWidth={4} />
    </g>
  );
}

const SCENES: Record<SceneId, (a: { s: number; p: string }) => React.ReactNode> = {
  podcast: Podcast,
  trailer: Trailer,
  reality: Reality,
  stream: Stream,
  vlog: Vlog,
};

/** The scene as an SVG. `view` crops it (the 9:16 clip); default is the full 16:9 frame. */
export function Scene({ id, s, view, idPrefix, className, children }: { id: SceneId; s: number; view?: string; idPrefix: string; className?: string; children?: React.ReactNode }) {
  const Draw = SCENES[id];
  return (
    <svg viewBox={view ?? `0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <Defs p={idPrefix} />
      <Draw s={s} p={idPrefix} />
      {children}
    </svg>
  );
}
