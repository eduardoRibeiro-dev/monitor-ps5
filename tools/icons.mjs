// Gera os ícones PNG do app (sem dependências): fundo azul arredondado com gráfico de preço caindo até o alvo.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "icons");
mkdirSync(out, { recursive: true });

const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };

function png(S, maskable) {
  const px = Buffer.alloc(S * S * 4);
  const r = maskable ? 0 : S * 0.22; // cantos
  const pad = maskable ? S * 0.2 : S * 0.14;
  const pts = [[0, 0.18], [0.22, 0.32], [0.42, 0.26], [0.62, 0.55], [0.8, 0.5], [1, 0.82]].map(([x, y]) => [pad + x * (S - 2 * pad), pad + y * (S - 2 * pad)]);
  const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const target = pad + 0.82 * (S - 2 * pad);
  const lw = S * 0.045;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    // fora do cantos arredondados = transparente
    const cx = Math.max(r - x, 0, x - (S - 1 - r)), cy = Math.max(r - y, 0, y - (S - 1 - r));
    let a = r && cx > 0 && cy > 0 ? Math.max(0, Math.min(1, r + 0.5 - Math.hypot(cx, cy))) : 1;
    const g = (x + y) / (2 * S);
    let R = 10 + g * 5, G = 42 + g * 18, B = 102 + g * 41; // #0a2a66 -> #0f3c8f
    // linha tracejada do alvo (verde)
    if (Math.abs(y - target) < S * 0.018 && Math.floor((x - pad) / (S * 0.06)) % 2 === 0 && x > pad * 0.6 && x < S - pad * 0.6) { R = 34; G = 197; B = 94; }
    // linha do preço (branca)
    let d = Infinity; for (let k = 0; k < pts.length - 1; k++) d = Math.min(d, segDist(x, y, pts[k], pts[k + 1]));
    const lineA = Math.max(0, Math.min(1, lw / 2 + 0.5 - d));
    R = R + (255 - R) * lineA; G = G + (255 - G) * lineA; B = B + (255 - B) * lineA;
    // ponto final verde
    const e = pts.at(-1), dd = Math.hypot(x - e[0], y - e[1]);
    const dotA = Math.max(0, Math.min(1, S * 0.075 + 0.5 - dd));
    const ringA = Math.max(0, Math.min(1, S * 0.105 + 0.5 - dd));
    R = R + (255 - R) * ringA; G = G + (255 - G) * ringA; B = B + (255 - B) * ringA;
    R = R + (22 - R) * dotA; G = G + (163 - G) * dotA; B = B + (74 - B) * dotA;
    px[i] = R; px[i + 1] = G; px[i + 2] = B; px[i + 3] = Math.round(a * 255);
  }
  const raw = Buffer.alloc(S * (S * 4 + 1));
  for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

writeFileSync(join(out, "icon-192.png"), png(192, false));
writeFileSync(join(out, "icon-512.png"), png(512, false));
writeFileSync(join(out, "maskable-512.png"), png(512, true));
writeFileSync(join(out, "apple-touch-icon.png"), png(180, true));
console.log("ícones gerados em", out);
