import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GameConfig } from './Simulation';
import { canvasTexture, createCourtTexture, createWindowTexture, labelTexture, randomSeed } from './textures';
import { mergeArenaStructure, mergeRigidParts } from './geometry';

export interface World { group: THREE.Group; nets: THREE.Group[]; scoreTexture: THREE.CanvasTexture; scoreboard: HTMLCanvasElement; clockTexture: THREE.CanvasTexture; clock: HTMLCanvasElement; }

const dark = new THREE.Color('#131820');
export function buildWorld(config: GameConfig, lightweight = false): World {
  const group = new THREE.Group();
  const material = (color: string, roughness = .8, metalness = 0) => lightweight ? new THREE.MeshLambertMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const charcoal = material('#161b24'); const structural = material('#303744', .5, .6);
  const white = material('#e9e7e1', .45); const padding = material(config.venue === 'park' ? '#273c42' : '#28222c');
  const add = (geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geometry, mat); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material = charcoal, parent: THREE.Object3D = group) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const beam = (a: THREE.Vector3, b: THREE.Vector3, radius: number, mat = structural, parent: THREE.Object3D = group) => {
    const vector = new THREE.Vector3().subVectors(b, a);
    const m = add(new THREE.CylinderGeometry(radius, radius, vector.length(), 8), mat, 0, 0, 0, parent);
    m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vector.normalize()); return m;
  };
  const floor = box(0, -.12, 0, 32, .2, 18, material('#554834'));
  floor.receiveShadow = true;
  const courtMap = createCourtTexture(config.home, config.venue);
  const courtMaterial = lightweight ? new THREE.MeshLambertMaterial({ map: courtMap, color: '#f1ddba' }) : new THREE.MeshPhysicalMaterial({ map: courtMap, color: config.venue === 'park' ? '#e2dfd8' : '#d4b887', roughness: config.venue === 'park' ? .94 : .33, metalness: .02, clearcoat: config.venue === 'park' ? 0 : .5, clearcoatRoughness: .23, envMapIntensity: .38 });
  const court = add(new THREE.PlaneGeometry(32, 18), courtMaterial, 0, .002, 0);
  court.rotation.x = -Math.PI / 2; court.receiveShadow = true;
  const nets: THREE.Group[] = [];
  const clock = document.createElement('canvas'); clock.width = 128; clock.height = 100;
  const clockTexture = new THREE.CanvasTexture(clock); clockTexture.colorSpace = THREE.SRGBColorSpace;
  const clockMaterial = new THREE.MeshBasicMaterial({ map: clockTexture });
  for (const side of [-1, 1]) {
    const stand = new THREE.Group(); group.add(stand);
    const base = box(side * 15.55, .53, 0, 1.72, 1.04, 1.35, padding, stand); base.castShadow = true;
    beam(new THREE.Vector3(side * 15.8, .95, 0), new THREE.Vector3(side * 14.15, 3.85, 0), .11, structural, stand);
    beam(new THREE.Vector3(side * 14.15, 3.85, 0), new THREE.Vector3(side * 13.16, 3.78, 0), .1, structural, stand);
    beam(new THREE.Vector3(side * 15.6, 1.4, 0), new THREE.Vector3(side * 13.3, 3.3, 0), .054, structural, stand);
    const glass = lightweight ? new THREE.MeshBasicMaterial({ color: '#c7e8ec', transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }) : new THREE.MeshPhysicalMaterial({ color: '#c7e8ec', transparent: true, opacity: .2, roughness: .06, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
    box(side * 13.04, 3.7, 0, .064, 1.12, 1.92, glass, stand);
    for (const z of [-.96, .96]) box(side * 13.02, 3.7, z, .08, 1.17, .042, white, stand);
    for (const y of [3.14, 4.26]) box(side * 13.02, y, 0, .08, .046, 1.96, white, stand);
    for (const z of [-.3, .3]) box(side * 12.991, 3.48, z, .081, .45, .024, white, stand);
    for (const y of [3.25, 3.705]) box(side * 12.991, y, 0, .081, .024, .625, white, stand);
    const rimMaterial = material('#d64f22', .36, .5);
    box(side * 12.81, 3.045, 0, .45, .05, .12, rimMaterial, stand);
    const rim = add(new THREE.TorusGeometry(.235, .024, 8, 30), rimMaterial, side * 12.3, 3.055, 0, stand); rim.rotation.x = Math.PI / 2; rim.castShadow = true;
    const net = new THREE.Group(); net.position.set(side * 12.3, 3.035, 0); stand.add(net); nets.push(net);
    const vertices: number[] = [];
    for (let row = 0; row < 5; row++) for (let i = 0; i < 12; i++) {
      const r1 = .224 - row * .019, r2 = .224 - (row + 1) * .019;
      const a = i / 12 * Math.PI * 2 + (row % 2) * Math.PI / 12;
      for (const s of [-1, 1]) {
        const b = a + s * Math.PI / 12;
        vertices.push(Math.cos(a) * r1, -row * .088, Math.sin(a) * r1, Math.cos(b) * r2, -(row + 1) * .088, Math.sin(b) * r2);
      }
    }
    const netGeo = new THREE.BufferGeometry(); netGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    net.add(new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: '#dee1e6', transparent: true, opacity: .89 })));
    const clockCase = box(side * 13.03, 4.64, 0, .15, .5, .67, charcoal, stand);
    const face = add(new THREE.PlaneGeometry(.6, .44), clockMaterial, side * 12.94, 4.64, 0, stand); face.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    clockCase.castShadow = true;
    const standLogo = labelTexture('코트 연대기', { width: 512, height: 192, fontSize: 72, background: '#28222c' });
    const sign = add(new THREE.PlaneGeometry(1.05, .45), new THREE.MeshBasicMaterial({ map: standLogo }), side * 14.67, .61, 0, stand); sign.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
  }

  const scoreboard = document.createElement('canvas'); scoreboard.width = 1024; scoreboard.height = 512;
  const scoreTexture = new THREE.CanvasTexture(scoreboard); scoreTexture.colorSpace = THREE.SRGBColorSpace;

  if (config.venue === 'arena') {
    const ground = add(new THREE.PlaneGeometry(120, 100), material('#121820'), 0, -.25, 0); ground.rotation.x = -Math.PI / 2;
    const ringGeometry = (rx: number, rz: number, width: number, y: number, depth = .55) => {
      const positions: number[] = [], indices: number[] = [];
      const n = lightweight ? 32 : 128;
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2;
        positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz, Math.cos(a) * (rx + width), y, Math.sin(a) * (rz + width), Math.cos(a) * rx, y - depth, Math.sin(a) * rz);
        if (i < n) { const p = i * 3; indices.push(p, p + 3, p + 1, p + 1, p + 3, p + 4, p, p + 2, p + 3, p + 2, p + 5, p + 3); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geo.setIndex(indices); geo.computeVertexNormals(); return geo;
    };
    const tiers: THREE.BufferGeometry[] = [], crowdBands: THREE.BufferGeometry[] = [];
    const fans: { x: number; y: number; z: number; angle: number; color: THREE.Color }[] = [];
    const rand = randomSeed(718);
    const colors = ['#8b8d86', '#656774', '#c2ad8e', '#8d7055', '#687b86', '#ddd6b6', '#373b4e', config.home.color, config.away.color, '#757d71'];
    for (let tier = 0; tier < 2; tier++) {
      const rows = tier === 0 ? 12 : 10;
      for (let row = 0; row < rows; row++) {
        const rx = 19 + row * .91 + tier * 13, rz = 10.3 + row * .78 + tier * 11;
        const y = .36 + row * .53 + tier * 7.6;
        tiers.push(ringGeometry(rx, rz, 1.05, y));
        if (lightweight) {
          const positions: number[] = [], uv: number[] = [], indices: number[] = [];
          const n = 48, repeats = (rx + rz) * Math.PI / 12.5;
          for (let i = 0; i <= n; i++) {
            const a = i / n * Math.PI * 2;
            positions.push(Math.cos(a) * (rx + .45), y + .26, Math.sin(a) * (rz + .38), Math.cos(a) * (rx + .45), y + 1.0, Math.sin(a) * (rz + .38));
            uv.push(i / n * repeats + row * .147, 0, i / n * repeats + row * .147, 1);
            if (i < n) { const v = i * 2; indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
          }
          const band = new THREE.BufferGeometry(); band.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); band.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); band.setIndex(indices); crowdBands.push(band);
          continue;
        }
        const amount = Math.floor((rx + rz) * Math.PI / .61);
        for (let i = 0; i < amount; i++) {
          const a = (i / amount) * Math.PI * 2;
          if (i % 32 < 3 || rand() < (lightweight ? .48 : .07)) continue;
          fans.push({ x: Math.cos(a) * (rx + .47), y: y + .33, z: Math.sin(a) * (rz + .4), angle: -a - Math.PI / 2, color: new THREE.Color(colors[Math.floor(rand() * colors.length)]).multiplyScalar(.12 + rand() * .16) });
        }
      }
    }
    const combined = mergeGeometries(tiers)!; tiers.forEach(g => g.dispose());
    group.add(new THREE.Mesh(combined, material('#11151c')));
    if (lightweight) {
      const crowdMap = canvasTexture(1024, 128, ctx => {
        ctx.clearRect(0, 0, 1024, 128);
        const jerseys = ['#303943', '#4c4e51', '#545447', '#38434b', '#686049', '#4c4240', '#4b535c', '#383f4a'];
        for (let i = 0; i < 25; i++) {
          const x = i * 41 + 20, y = 25 + rand() * 12;
          ctx.fillStyle = '#17212b'; ctx.fillRect(x - 17, 87, 34, 36);
          ctx.fillStyle = jerseys[Math.floor(rand() * jerseys.length)]; ctx.beginPath(); ctx.moveTo(x - 17, y + 25); ctx.quadraticCurveTo(x, y + 6, x + 17, y + 25); ctx.lineTo(x + 15, 113); ctx.lineTo(x - 15, 113); ctx.fill();
          ctx.fillStyle = ['#675141', '#584336', '#806651', '#4e4037'][i % 4]; ctx.beginPath(); ctx.ellipse(x, y, 9.4, 13, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#23252b'; ctx.beginPath(); ctx.ellipse(x, y - 7, 9.5, 6.5, 0, Math.PI, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0d182544'; ctx.fillRect(x - 17, y + 27, 7, 56);
        }
      });
      crowdMap.wrapS = THREE.RepeatWrapping;
      const geometry = mergeGeometries(crowdBands)!; crowdBands.forEach(b => b.dispose());
      group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: crowdMap, color: '#7c8792', alphaTest: .4, side: THREE.DoubleSide })));
    } else {
    const bodyMap = canvasTexture(32, 48, ctx => { ctx.clearRect(0, 0, 32, 48); ctx.fillStyle = '#dae0e6'; ctx.beginPath(); ctx.moveTo(4, 48); ctx.lineTo(2, 14); ctx.quadraticCurveTo(3, 2, 16, 2); ctx.quadraticCurveTo(29, 2, 30, 14); ctx.lineTo(28, 48); ctx.fill(); const shade = ctx.createLinearGradient(0, 0, 32, 0); shade.addColorStop(0, '#10223655'); shade.addColorStop(.55, '#dfe6ec00'); shade.addColorStop(1, '#10223699'); ctx.fillStyle = shade; ctx.globalCompositeOperation = 'source-atop'; ctx.fillRect(0, 0, 32, 48); });
    const headMap = canvasTexture(24, 32, ctx => { ctx.clearRect(0, 0, 24, 32); ctx.fillStyle = '#dfd9cb'; ctx.beginPath(); ctx.ellipse(12, 15, 9, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#25272b'; ctx.beginPath(); ctx.ellipse(12, 8, 9, 6, 0, Math.PI, Math.PI * 2); ctx.fill(); });
    const seats = new THREE.InstancedMesh(new THREE.PlaneGeometry(.44, .30), new THREE.MeshBasicMaterial({ color: '#16202d', side: THREE.DoubleSide }), fans.length);
    const bodies = new THREE.InstancedMesh(new THREE.PlaneGeometry(.32, .46), new THREE.MeshBasicMaterial({ map: bodyMap, color: '#c2cbd4', alphaTest: .5, side: THREE.DoubleSide }), fans.length);
    const heads = new THREE.InstancedMesh(new THREE.PlaneGeometry(.20, .27), new THREE.MeshBasicMaterial({ map: headMap, color: '#bbc8d7', alphaTest: .5, side: THREE.DoubleSide }), fans.length);
    const obj = new THREE.Object3D();
    fans.forEach((fan, i) => {
      obj.position.set(fan.x, fan.y, fan.z); obj.rotation.set(0, fan.angle, 0); obj.scale.set(1, 1, 1); obj.updateMatrix(); seats.setMatrixAt(i, obj.matrix);
      obj.position.y += .33; obj.scale.set(1, .95 + rand() * .15, .74); obj.updateMatrix(); bodies.setMatrixAt(i, obj.matrix); bodies.setColorAt(i, fan.color);
      obj.position.y += .30; obj.scale.set(1, 1.07, 1); obj.updateMatrix(); heads.setMatrixAt(i, obj.matrix); heads.setColorAt(i, new THREE.Color(['#ad8564', '#745340', '#cba781', '#89654c'][i % 4]).multiplyScalar(.25));
    });
    group.add(seats, bodies, heads);
    }
    const ribbon = (rx: number, rz: number, y: number, height: number, words: string) => {
      const points: number[] = [], uv: number[] = [], indices: number[] = [];
      for (let i = 0; i <= 160; i++) {
        const a = i / 160 * Math.PI * 2;
        points.push(Math.cos(a) * rx, y - height / 2, Math.sin(a) * rz, Math.cos(a) * rx, y + height / 2, Math.sin(a) * rz);
        uv.push(i / 160 * 14, 0, i / 160 * 14, 1);
        if (i < 160) { const p = i * 2; indices.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
      }
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(indices); geometry.computeVertexNormals();
      const map = labelTexture(words, { color: '#f1eae5', background: '#982c29', fontSize: 62 }); map.wrapS = THREE.RepeatWrapping;
      group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide })));
    };
    ribbon(31, 20.9, 7.28, .55, '이 코트의 주인은 당신입니다.     코트 연대기');
    ribbon(42.5, 30.2, 13.9, .68, `${config.home.league === 'north' ? '북부 리그' : '남부 리그'} 농구     •     나만의 경기를 만드세요`);
    // Hoop Almanac LED advertising, scorer's table, and team benches.
    const adTexts = ['코트 연대기', '이 코트의 주인은 당신입니다', `${config.home.league === 'north' ? '북부 리그' : '남부 리그'} 농구`, '나만의 경기를 만드세요'];
    for (let i = 0; i < 4; i++) {
      const x = -11.7 + i * 7.8;
      const map = labelTexture(adTexts[i], { width: 1024, height: 128, background: i % 2 ? '#e0e0d7' : '#18212a', color: i % 2 ? '#28262b' : '#dce5ec', fontSize: 58 });
      box(x, .45, -8.65, 7.3, .82, .24, charcoal);
      const ad = add(new THREE.PlaneGeometry(7.25, .78), new THREE.MeshBasicMaterial({ map }), x, .45, -8.49); ad.rotation.x = -.07;
    }
    const table = box(0, .58, 8.35, 5.8, 1.08, .72, material('#212530'));
    table.castShadow = true;
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
      box(side * (4.9 + i * .7), .43, 8.25, .5, .12, .5, charcoal);
      box(side * (4.9 + i * .7), .82, 8.48, .5, .64, .09, material('#353947'));
    }
    // Suspended four-sided scoreboard and its structural cables.
    box(0, 11.45, 0, 4.7, 2.55, 3.5, material('#141821', .6, .4));
    const scoreMat = new THREE.MeshBasicMaterial({ map: scoreTexture });
    for (const side of [-1, 1]) {
      const screen = add(new THREE.PlaneGeometry(4.46, 2.23), scoreMat, 0, 11.5, side * 1.766); if (side === -1) screen.rotation.y = Math.PI;
      const end = add(new THREE.PlaneGeometry(3.28, 2.23), scoreMat, side * 2.37, 11.5, 0); end.rotation.y = side * Math.PI / 2;
      beam(new THREE.Vector3(side * 1.8, 12.75, 0), new THREE.Vector3(side * 4, 22, 0), .035);
    }
    const under = box(0, 10.15, 0, 4.5, .08, 3.3, lightweight ? new THREE.MeshBasicMaterial({ color: '#6a737c' }) : new THREE.MeshStandardMaterial({ color: '#aeb5bb', emissive: '#9aa3ac', emissiveIntensity: .2 })); under.receiveShadow = false;
    // Roof trusses and the stadium's practical light banks.
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fff4dc' });
    for (const x of [-18, -6, 6, 18]) {
      beam(new THREE.Vector3(x, 20.5, -25), new THREE.Vector3(x, 20.5, 25), .11);
      beam(new THREE.Vector3(x, 21.6, -25), new THREE.Vector3(x, 21.6, 25), .075);
      for (let z = -24; z < 25; z += 4) beam(new THREE.Vector3(x, 20.5, z), new THREE.Vector3(x, 21.6, z + 2), .047);
      for (const z of [-8, 8]) {
        box(x, 19.95, z, 4.7, .22, 1.1, structural);
        box(x, 19.80, z, 4.35, .055, .8, lampMat);
      }
    }
    const beamMaterial = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'varying vec2 vUv; void main(){float edge=pow(sin(vUv.x*3.14159265),2.0);float fade=pow(vUv.y,1.5)*0.016;gl_FragColor=vec4(0.72,0.79,0.86,fade*edge);}',
    });
    if (!lightweight) for (const x of [-12, 12]) for (const z of [-5, 5]) add(new THREE.CylinderGeometry(.28, 5.3, 18, 24, 1, true), beamMaterial, x, 10.5, z);
  } else {
    const rand = randomSeed(22);
    const concrete = add(new THREE.PlaneGeometry(120, 100), material('#55585a'), 0, -.25, 0); concrete.rotation.x = -Math.PI / 2; concrete.receiveShadow = true;
    const windowTexture = createWindowTexture(); windowTexture.wrapS = windowTexture.wrapT = THREE.RepeatWrapping;
    const buildingMat = lightweight ? new THREE.MeshLambertMaterial({ map: windowTexture, color: '#9296a0' }) : new THREE.MeshStandardMaterial({ map: windowTexture, color: '#9296a0', emissiveMap: windowTexture, emissive: '#bbaa91', emissiveIntensity: .17, roughness: .9 });
    for (let i = 0; i < 24; i++) {
      const side = i < 15 ? -1 : 1; const x = -54 + (i % 15) * 8;
      const h = 8 + rand() * 30, w = 5 + rand() * 4;
      box(x, h / 2 - .3, side * (25 + rand() * 17), w, h, 8 + rand() * 8, buildingMat);
      box(x, h + .5, side * 30, w * .5, 1.1, 4, structural);
    }
    const fencePositions: number[] = [];
    for (const z of [-10.2, 10.2]) {
      for (let x = -17; x <= 17; x += 3.4) { beam(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 4.1, z), .05); }
      beam(new THREE.Vector3(-17, 4, z), new THREE.Vector3(17, 4, z), .045);
      for (let x = -20; x < 17; x += .38) {
        for (const side of [-1, 1]) {
          const startX = Math.max(-17, x), endX = Math.min(17, x + 4);
          if (endX > startX) fencePositions.push(startX, side === 1 ? startX - x : 4 - (startX - x), z, endX, side === 1 ? endX - x : 4 - (endX - x), z);
        }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(fencePositions, 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#84938f', transparent: true, opacity: .33 })));
    for (const x of [-17, 17]) for (const z of [-10.5, 10.5]) {
      beam(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 9, z), .08);
      box(x, 8.9, z, 1.1, .16, .65, new THREE.MeshBasicMaterial({ color: '#fff2d2' }));
    }
    const wall = box(0, 1.4, -13, 37, 2.8, .55, material('#283b43'));
    wall.receiveShadow = true;
    const cityMap = labelTexture('모든 전설은 이곳에서 시작됩니다.', { width: 2048, height: 256, fontSize: 151, color: '#e3b78c', background: '#283b43' });
    add(new THREE.PlaneGeometry(28, 2.15), new THREE.MeshBasicMaterial({ map: cityMap }), 0, 1.45, -12.70);
    for (const x of [-11, 11]) {
      box(x, .45, 11.5, 4, .13, .65, material('#79604b'));
      for (const side of [-1, 1]) box(x + side * 1.6, .2, 11.5, .12, .5, .55, structural);
    }
  }
  group.userData.dark = dark;
  mergeRigidParts(group, true);
  if (lightweight) mergeArenaStructure(group);
  return { group, nets, scoreTexture, scoreboard, clockTexture, clock };
}

export function disposeObject(object: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  object.traverse(child => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      geometries.add(child.geometry);
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(mat => { materials.add(mat); Object.values(mat).forEach(value => { if (value instanceof THREE.Texture) textures.add(value); }); });
    }
  });
  geometries.forEach(g => g.dispose()); textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose());
}
