import * as THREE from 'three';
import type { Team, Venue } from '../data';

export function randomSeed(seed: number) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n; return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}

export function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!, canvas);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

export function createCourtTexture(team: Team, venue: Venue) {
  const rand = randomSeed(394);
  const texture = canvasTexture(2048, 1152, ctx => {
    const scale = 64;
    ctx.fillStyle = venue === 'park' ? '#485e62' : '#b38b58'; ctx.fillRect(0, 0, 2048, 1152);
    if (venue === 'arena') {
      for (let y = 0; y < 1152; y += 15) {
        let x = -(rand() * 240);
        while (x < 2048) {
          const w = 180 + rand() * 160;
          const hue = 31 + rand() * 5, sat = 41 + rand() * 15, lum = 55 + rand() * 14;
          ctx.fillStyle = `hsl(${hue} ${sat}% ${lum}%)`; ctx.fillRect(x, y, w, 15);
          ctx.strokeStyle = 'rgba(75,43,22,.18)'; ctx.lineWidth = .8; ctx.strokeRect(x, y, w, 15);
          for (let i = 0; i < 6; i++) {
            ctx.strokeStyle = `rgba(${rand() > .6 ? '240,208,151' : '92,55,25'},${.04 + rand() * .08})`;
            ctx.lineWidth = .45 + rand() * .4;
            const yy = y + rand() * 15;
            ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + w * .3, yy - 2, x + w * .6, yy + 2, x + w, yy); ctx.stroke();
          }
          x += w;
        }
      }
      // Soft, broad light reflections leave the grain visible beneath the varnish.
      for (const [x, y] of [[600, 720], [1520, 610], [1100, 140]]) {
        const glow = ctx.createRadialGradient(x, y, 1, x, y, 500);
        glow.addColorStop(0, 'rgba(255,244,210,.18)'); glow.addColorStop(1, 'rgba(255,244,210,0)');
        ctx.fillStyle = glow; ctx.fillRect(0, 0, 2048, 1152);
      }
    } else {
      for (let i = 0; i < 80000; i++) {
        ctx.fillStyle = rand() > .5 ? 'rgba(235,234,220,.08)' : 'rgba(10,20,24,.08)';
        ctx.fillRect(rand() * 2048, rand() * 1152, 1.5, 1.5);
      }
    }
    const px = (x: number) => (x + 16) * scale, pz = (z: number) => (z + 9) * scale;
    ctx.fillStyle = venue === 'park' ? '#bf7657' : team.color;
    ctx.fillRect(0, 0, 2048, pz(-7.5)); ctx.fillRect(0, pz(7.5), 2048, 1152 - pz(7.5));
    ctx.fillRect(0, pz(-7.5), px(-14), 15 * scale); ctx.fillRect(px(14), pz(-7.5), 128, 15 * scale);
    const line = (x1: number, z1: number, x2: number, z2: number) => { ctx.beginPath(); ctx.moveTo(px(x1), pz(z1)); ctx.lineTo(px(x2), pz(z2)); ctx.stroke(); };
    const arc = (x: number, z: number, radius: number, start = 0, end = Math.PI * 2) => { ctx.beginPath(); ctx.arc(px(x), pz(z), radius * scale, start, end); ctx.stroke(); };
    const keyColor = venue === 'park' ? '#b37458' : team.color;
    ctx.fillStyle = keyColor;
    ctx.fillRect(px(-14), pz(-2.44), 5.8 * scale, 4.88 * scale);
    ctx.fillRect(px(8.2), pz(-2.44), 5.8 * scale, 4.88 * scale);
    ctx.strokeStyle = venue === 'park' ? '#e0ded3' : '#f8efd5'; ctx.lineWidth = 4.2;
    ctx.strokeRect(px(-14), pz(-7.5), 28 * scale, 15 * scale);
    line(0, -7.5, 0, 7.5); arc(0, 0, 1.84); arc(0, 0, .63);
    for (const side of [-1, 1]) {
      ctx.strokeRect(px(side === -1 ? -14 : 8.2), pz(-2.44), 5.8 * scale, 4.88 * scale);
      arc(side * 8.2, 0, 1.83, side === -1 ? -Math.PI / 2 : Math.PI / 2, side === -1 ? Math.PI / 2 : Math.PI * 1.5);
      ctx.save(); ctx.setLineDash([10, 10]); arc(side * 8.2, 0, 1.83, side === -1 ? Math.PI / 2 : -Math.PI / 2, side === -1 ? Math.PI * 1.5 : Math.PI / 2); ctx.restore();
      arc(side * 12.3, 0, 1.25, side === -1 ? -Math.PI / 2 : Math.PI / 2, side === -1 ? Math.PI / 2 : Math.PI * 1.5);
      const r = 7.05, angle = Math.asin(6.6 / r), join = 12.3 - Math.cos(angle) * r;
      if (side === 1) arc(12.3, 0, r, Math.PI - angle, Math.PI + angle);
      else arc(-12.3, 0, r, -angle, angle);
      line(side * 14, -6.6, side * join, -6.6); line(side * 14, 6.6, side * join, 6.6);
      for (const s of [-1, 1]) for (let n = 0; n < 4; n++) line(side * (10.7 - n * .75), s * 2.44, side * (10.7 - n * .75), s * 2.72);
      ctx.save(); ctx.translate(px(side * 15.05), pz(0)); ctx.rotate(side * Math.PI / 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f7eee1';
      ctx.font = '700 46px "Barlow Condensed", "CourtK", Arial, sans-serif';
      ctx.fillText(venue === 'park' ? '나루터 계단 • 열린 코트' : `${team.city.toUpperCase()} ${team.name.toUpperCase()}`, 0, 0);
      ctx.restore();
    }
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = venue === 'park' ? '#dbdbca' : '#332c31';
    ctx.font = '700 25px Manrope, "CourtK", Arial, sans-serif'; ctx.fillText(venue === 'park' ? '나루터 계단 농구 코트' : team.arena.toUpperCase(), px(0), pz(-5.4));
    ctx.font = '800 35px "Barlow Condensed", "CourtK", Arial, sans-serif'; ctx.fillText('코트 연대기', px(0), pz(6.2));
    ctx.restore();
    if (venue === 'park') {
      ctx.save(); ctx.translate(px(0), pz(0)); ctx.rotate(-.12); ctx.textAlign = 'center';
      ctx.fillStyle = '#e4ddd0'; ctx.font = '800 92px "Barlow Condensed", "CourtK", Arial, sans-serif'; ctx.fillText('도심 코트', 0, 23); ctx.restore();
    }
  });
  if (venue === 'arena') {
    const logo = new Image(); logo.src = `./assets/${team.logo}.svg`;
    logo.onload = () => {
      const ctx = (texture.image as HTMLCanvasElement).getContext('2d')!;
      ctx.drawImage(logo, 825, 377, 398, 398); texture.needsUpdate = true;
    };
  }
  return texture;
}

export function createJerseyTexture(team: Team, name: string, number: number, back = false) {
  return canvasTexture(256, 256, ctx => {
    ctx.clearRect(0, 0, 256, 256); ctx.textAlign = 'center';
    ctx.fillStyle = team.secondary;
    ctx.font = `700 ${back ? 28 : 32}px "CourtK", "Arial Narrow", sans-serif`;
    ctx.fillText(back ? name.toUpperCase() : team.name.toUpperCase(), 128, back ? 61 : 66, 226);
    ctx.font = '800 132px "Barlow Condensed", "CourtK", Arial, sans-serif'; ctx.fillText(String(number), 128, 194);
    ctx.fillStyle = team.secondary; ctx.fillRect(115, 213, 26, 5);
  });
}

export function createBallTexture() {
  return canvasTexture(512, 256, ctx => {
    const rand = randomSeed(431); ctx.fillStyle = '#b85a22'; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = rand() > .4 ? 'rgba(40,16,4,.17)' : 'rgba(250,177,74,.25)';
      ctx.beginPath(); ctx.arc(rand() * 512, rand() * 256, .35 + rand() * .7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#2c211c'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * 128, 0); ctx.lineTo(i * 128, 256); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(512, 128); ctx.stroke();
    ctx.beginPath(); for (let x = 0; x <= 512; x++) { const y = 128 + Math.sin(x / 512 * Math.PI * 4) * 86; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
    ctx.font = 'bold 20px "CourtK", Arial'; ctx.fillStyle = '#2d2017'; ctx.textAlign = 'center'; ctx.fillText('코트 연대기', 62, 84);
  });
}

export function labelTexture(text: string, options: { color?: string; background?: string; width?: number; height?: number; fontSize?: number; subtext?: string } = {}) {
  return canvasTexture(options.width || 1024, options.height || 128, (ctx, canvas) => {
    ctx.fillStyle = options.background || '#111318'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = options.color || '#eeece6';
    ctx.font = `800 ${options.fontSize || 62}px "Barlow Condensed", "CourtK", Arial, sans-serif`;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * .93);
    if (options.subtext) { ctx.font = '500 25px Manrope, "CourtK", Arial'; ctx.fillText(options.subtext, canvas.width / 2, canvas.height * .82); }
  });
}

export function createWindowTexture() {
  return canvasTexture(256, 512, ctx => {
    const rand = randomSeed(35); ctx.fillStyle = '#232c38'; ctx.fillRect(0, 0, 256, 512);
    for (let y = 10; y < 512; y += 27) for (let x = 8; x < 256; x += 23) {
      ctx.fillStyle = rand() > .58 ? '#aaa083' : '#33404b'; ctx.fillRect(x, y, 10, 14);
      ctx.fillStyle = 'rgba(10,12,15,.3)'; ctx.fillRect(x + 5, y, 1, 14);
    }
  });
}
