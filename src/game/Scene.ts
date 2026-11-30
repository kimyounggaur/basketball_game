import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Camera, Settings } from '../data';
import { Simulation, type GameConfig, type Snapshot } from './Simulation';
import { PlayerModel } from './PlayerModel';
import { PlayerBatch } from './PlayerBatch';
import { buildWorld, disposeObject, type World } from './World';
import { createBallTexture } from './textures';
import { GameAudio } from './Audio';

export class BasketballScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, .1, 170);
  simulation: Simulation;
  world: World;
  audio = new GameAudio();
  models: PlayerModel[] = [];
  private playerBatch: PlayerBatch | null = null;
  settings: Settings;
  onSnapshot: (snapshot: Snapshot) => void;
  onCameraToggle: () => void;
  private ball: THREE.Mesh;
  private ballShadow: THREE.Mesh;
  private selected: THREE.Group;
  private target = new THREE.Vector3();
  private position = new THREE.Vector3();
  private frame = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private scoreboardTimer = 0;
  private resizeObserver: ResizeObserver;
  private destroyed = false;
  private directional: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private pointer = { x: 0, y: 0 };
  private environment: THREE.WebGLRenderTarget | null = null;
  private softwareRenderer = false;
  private onContextLost: (event: Event) => void;
  private onContextRestored: () => void;

  constructor(container: HTMLDivElement, config: GameConfig, settings: Settings, onSnapshot: (snapshot: Snapshot) => void, onCameraToggle: () => void, onError: (message: string) => void) {
    this.settings = settings; this.onSnapshot = onSnapshot; this.onCameraToggle = onCameraToggle;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    const gl = this.renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
    this.softwareRenderer = !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.softwareRenderer ? .7 : settings.quality === 'high' ? 1.7 : 1.2));
    this.renderer.shadowMap.enabled = !this.softwareRenderer; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.setAttribute('aria-label', '조작 가능한 3D 농구 코트');
    this.renderer.domElement.setAttribute('role', 'img'); this.renderer.domElement.tabIndex = 0;
    container.appendChild(this.renderer.domElement);
    if (import.meta.env.DEV) (this.renderer.domElement as HTMLCanvasElement & { __courtDebug?: BasketballScene }).__courtDebug = this;
    this.onContextLost = (event: Event) => { event.preventDefault(); this.pause(); onError('그래픽 연결이 끊어졌습니다. 코트를 다시 불러와 경기를 이어 가세요.'); };
    this.onContextRestored = () => { onError(''); };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
    if (!this.softwareRenderer) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const room = new RoomEnvironment(); this.environment = pmrem.fromScene(room, .04); this.scene.environment = this.environment.texture;
      room.dispose(); pmrem.dispose(); this.scene.environmentIntensity = .38;
    }
    this.hemi = new THREE.HemisphereLight('#cddcee', '#38302c', .9); this.scene.add(this.hemi);
    this.directional = new THREE.DirectionalLight('#fff0d8', 2.75); this.directional.position.set(-5, 18, 8);
    this.directional.castShadow = true; this.directional.shadow.mapSize.setScalar(this.softwareRenderer ? 512 : settings.quality === 'high' ? 2048 : 1024);
    Object.assign(this.directional.shadow.camera, { left: -22, right: 22, top: 17, bottom: -17, near: .5, far: 60 });
    this.directional.shadow.bias = -.00015; this.directional.shadow.normalBias = .025; this.directional.shadow.radius = 3;
    this.scene.add(this.directional);
    const fill = new THREE.DirectionalLight('#bdd4f2', .8); fill.position.set(4, 14, -9); this.scene.add(fill);
    for (const x of this.softwareRenderer ? [] : [-10, 10]) {
      const spot = new THREE.SpotLight('#faf5e9', 500, 70, Math.PI / 3.2, .85, 1.8);
      spot.position.set(x, 18, -1); spot.target.position.set(x * .5, 0, 0); this.scene.add(spot, spot.target);
    }
    this.simulation = new Simulation(config); this.world = buildWorld(config, this.softwareRenderer); this.scene.add(this.world.group);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(.233, 16, 12), this.softwareRenderer ? new THREE.MeshLambertMaterial({ map: createBallTexture(), color: '#f2c094' }) : new THREE.MeshStandardMaterial({ map: createBallTexture(), roughness: .84, color: '#f2c094' }));
    this.ball.castShadow = true; this.scene.add(this.ball);
    this.ballShadow = new THREE.Mesh(new THREE.CircleGeometry(.22, 24), new THREE.MeshBasicMaterial({ color: '#171212', transparent: true, opacity: .3, depthWrite: false }));
    this.ballShadow.rotation.x = -Math.PI / 2; this.ballShadow.position.y = .013; this.scene.add(this.ballShadow);
    this.selected = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(.49, .555, 48), new THREE.MeshBasicMaterial({ color: '#f26b50', side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; this.selected.add(ring);
    const point = new THREE.Mesh(new THREE.ConeGeometry(.13, .24, 3), new THREE.MeshBasicMaterial({ color: '#f3e6cf' }));
    point.rotation.z = -Math.PI / 2; point.rotation.y = Math.PI / 2; point.position.set(.72, .015, 0); this.selected.add(point);
    this.scene.add(this.selected);
    this.buildPlayers(); this.setAtmosphere(); this.updateScoreboard();
    this.resizeObserver = new ResizeObserver(() => {
      if (this.destroyed) return;
      const width = container.clientWidth, height = container.clientHeight;
      if (width > 0 && height > 0) { this.renderer.setSize(width, height, false); this.camera.aspect = width / height; this.camera.updateProjectionMatrix(); }
    });
    this.resizeObserver.observe(container);
    window.addEventListener('keydown', this.keydown); window.addEventListener('keyup', this.keyup);
    window.addEventListener('blur', this.blur); document.addEventListener('visibilitychange', this.visibility);
    this.renderer.domElement.addEventListener('pointermove', this.pointermove);
    this.updateCamera(1); this.audio.setVolume(settings.volume, settings.sound);
    this.frame = requestAnimationFrame(this.animate);
  }

  private buildPlayers() {
    if (this.playerBatch) { this.scene.remove(this.playerBatch.group); this.playerBatch.dispose(); this.playerBatch = null; }
    this.models.forEach(m => { this.scene.remove(m.group); m.dispose(); });
    this.models = this.simulation.players.map(p => {
      const model = new PlayerModel(p.team === 0 ? this.simulation.config.home : this.simulation.config.away, p, this.softwareRenderer);
      this.scene.add(model.group); return model;
    });
    if (this.softwareRenderer) { this.playerBatch = new PlayerBatch(this.models.map(model => model.group)); this.scene.add(this.playerBatch.group); }
    if (this.simulation.status === 'preview') {
      this.simulation.players.forEach(p => {
        p.x = (p.team === 0 ? -1 : 1) * (3.6 + p.slot * 1.65);
        p.z = [-1.8, 4.5, -4.4, 1.2, -2.5][p.slot];
        p.rotation = p.team === 0 ? 1.4 : -1.4;
      });
    }
  }

  private setAtmosphere() {
    const park = this.simulation.config.venue === 'park';
    this.scene.background = new THREE.Color(park ? '#a59791' : '#0b111b');
    this.scene.fog = new THREE.FogExp2(park ? '#afa49c' : '#101720', park ? .012 : .014);
    this.directional.color.set(park ? '#ffe1b9' : '#fff0d8'); this.directional.intensity = park ? 3.1 : 2.75;
    this.directional.position.set(park ? -20 : -5, park ? 15 : 18, 8);
    this.hemi.intensity = park ? 1.4 : .9;
    if (this.softwareRenderer) this.scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        Object.values(material).forEach(value => { if (value instanceof THREE.Texture) { value.anisotropy = 1; value.generateMipmaps = false; value.minFilter = THREE.LinearFilter; } });
      });
    });
  }

  configure(config: GameConfig, play = false) {
    const needsWorld = this.simulation.config.home.id !== config.home.id || this.simulation.config.away.id !== config.away.id || this.simulation.config.venue !== config.venue;
    this.simulation = new Simulation(config);
    if (play) this.simulation.start();
    if (needsWorld) {
      this.scene.remove(this.world.group); disposeObject(this.world.group); this.world.scoreTexture.dispose();
      this.world = buildWorld(config, this.softwareRenderer); this.scene.add(this.world.group);
    }
    this.buildPlayers(); this.setAtmosphere(); this.updateScoreboard(); this.updateCamera(1);
    if (play) { this.audio.unlock(); this.renderer.domElement.focus({ preventScroll: true }); }
    this.onSnapshot(this.simulation.snapshot());
    this.renderer.domElement.dataset.gameStatus = this.simulation.status;
  }

  applySettings(settings: Settings) {
    const previous = this.settings; this.settings = settings;
    this.audio.setVolume(settings.volume, settings.sound); this.simulation.config.shotAssist = settings.shotAssist;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.softwareRenderer ? settings.quality === 'high' ? .7 : .5 : settings.quality === 'high' ? 1.7 : 1.2));
    if (previous.quality !== settings.quality) {
      this.directional.shadow.map?.dispose(); this.directional.shadow.map = null;
      this.directional.shadow.mapSize.setScalar(this.softwareRenderer ? 512 : settings.quality === 'high' ? 2048 : 1024);
      const canvas = this.renderer.domElement; this.renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    }
  }

  setCamera(camera: Camera) { this.settings.camera = camera; }
  pause() { if (this.simulation.status !== 'paused') this.simulation.togglePause(); this.onSnapshot(this.simulation.snapshot()); }
  resume() { if (this.simulation.status === 'paused') this.simulation.togglePause(); this.renderer.domElement.focus({ preventScroll: true }); this.onSnapshot(this.simulation.snapshot()); }
  finish() { this.simulation.finish(); this.onSnapshot(this.simulation.snapshot()); }
  action(code: string, down: boolean) { this.audio.unlock(); if (down) this.simulation.press(code); else this.simulation.release(code); }
  move(x: number, z: number) { this.simulation.touch = { x, z }; }

  private keydown = (event: KeyboardEvent) => {
    if (this.simulation.status === 'preview' || this.simulation.status === 'finished') return;
    if (event.code === 'KeyP' && this.simulation.status === 'paused' && (event.target as HTMLElement)?.closest('.pause-dialog')) {
      event.preventDefault(); if (!event.repeat) this.resume(); return;
    }
    if ((event.target as HTMLElement)?.closest('input, select, textarea, [role="dialog"]')) return;
    const allowed = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'KeyQ', 'KeyF', 'KeyP', 'Escape', 'ShiftLeft', 'ShiftRight', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyC'];
    if (!allowed.includes(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.code === 'KeyC') { this.onCameraToggle(); return; }
    this.audio.unlock(); this.simulation.press(event.code);
  };
  private keyup = (event: KeyboardEvent) => { this.simulation.release(event.code); };
  private blur = () => { if (this.simulation.status === 'playing' || this.simulation.status === 'countdown') this.pause(); };
  private visibility = () => { if (document.hidden) this.blur(); };
  private pointermove = (event: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = (event.clientX - rect.left) / rect.width - .5; this.pointer.y = (event.clientY - rect.top) / rect.height - .5;
  };

  private updateCamera(dt: number) {
    const playing = this.simulation.status !== 'preview';
    if (!playing) {
      const drift = Math.sin(this.elapsed * .09) * .4;
      this.position.set(20 + drift + this.pointer.x * .55, 19.2 + this.pointer.y * .2, 27.5);
      this.target.set(-2.8, .3, -.2);
      this.camera.fov = this.camera.aspect < 1.1 ? 51 : 40;
    } else if (this.camera.aspect < .85) {
      const direction = this.simulation.attack(this.simulation.possession);
      const ballX = this.simulation.ball.x;
      const focus = ballX * direction > 0 ? (ballX + direction * 12.3) * .5 : ballX;
      const follow = THREE.MathUtils.clamp(focus, -8.6, 8.6);
      this.position.set(follow, this.settings.camera === 'courtside' ? 11.5 : 15, this.settings.camera === 'courtside' ? 19 : 20);
      this.target.set(follow, .25, -.6);
      this.camera.fov = 50;
    } else if (this.settings.camera === 'courtside') {
      this.position.set(this.simulation.ball.x * .45, 10.5, 21.5); this.target.set(this.simulation.ball.x * .3, .5, -.8);
      this.camera.fov = this.camera.aspect < 1.1 ? 67 : 50;
    } else {
      const follow = .14;
      this.position.set(this.simulation.ball.x * follow, 19.6, 25.5); this.target.set(this.simulation.ball.x * (follow - .02), 0, -.8);
      this.camera.fov = this.camera.aspect < 1.1 ? 64 : 44;
    }
    if (dt === 1) this.camera.position.copy(this.position); else this.camera.position.lerp(this.position, Math.min(1, dt * 2.5));
    this.camera.lookAt(this.target); this.camera.updateProjectionMatrix();
  }

  private updateScoreboard() {
    const ctx = this.world.scoreboard.getContext('2d')!, sim = this.simulation;
    const clock = this.world.clock.getContext('2d')!;
    clock.fillStyle = '#121820'; clock.fillRect(0, 0, 128, 100);
    clock.fillStyle = '#ff6849'; clock.font = '700 82px "Barlow Condensed", "CourtK", Arial'; clock.textAlign = 'center';
    clock.fillText(sim.config.practice ? '∞' : String(Math.ceil(sim.shotClock)).padStart(2, '0'), 64, 80);
    this.world.clockTexture.needsUpdate = true;
    ctx.fillStyle = '#121a23'; ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#e34d3d'; ctx.fillRect(0, 0, 1024, 16);
    ctx.fillStyle = '#eeeee5'; ctx.textAlign = 'center'; ctx.font = '800 60px "Barlow Condensed", "CourtK", Arial'; ctx.fillText('코트 연대기', 512, 96);
    ctx.font = '700 47px "Barlow Condensed", "CourtK", Arial'; ctx.fillStyle = sim.config.home.color; ctx.fillText(sim.config.home.short, 218, 182); ctx.fillStyle = sim.config.away.color; ctx.fillText(sim.config.away.short, 800, 182);
    ctx.fillStyle = '#fff6e8'; ctx.font = '700 169px "Barlow Condensed", "CourtK", Arial'; ctx.fillText(String(sim.homeScore), 218, 352); ctx.fillText(String(sim.awayScore), 800, 352);
    ctx.font = '600 32px Manrope, "CourtK", Arial'; ctx.fillStyle = '#969ca4'; ctx.fillText('대결', 512, 277);
    ctx.fillStyle = '#eec394'; ctx.font = '700 43px "Barlow Condensed", "CourtK", Arial';
    const seconds = Math.ceil(sim.timeLeft);
    const period = sim.quarter > 4 ? `연장 ${sim.quarter - 4}` : `${sim.quarter}쿼터`;
    ctx.fillText(sim.status === 'preview' ? '나의 경기. 나의 전설.' : sim.config.practice ? '자유 슛 연습' : sim.targetScore ? '21점 선취 · 2점차 승리' : `${period}    ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, 512, 439);
    this.world.scoreTexture.needsUpdate = true;
  }

  private animate = (time: number) => {
    if (this.destroyed) return;
    this.frame = requestAnimationFrame(this.animate);
    const interval = this.simulation.status === 'preview' ? 1 / 30 : this.simulation.status === 'paused' || this.simulation.status === 'finished' ? 1 / 8 : 1 / 60;
    if (this.lastTime && (time - this.lastTime) / 1000 < interval * .9) return;
    const dt = Math.min(this.lastTime ? (time - this.lastTime) / 1000 : .016, .25); this.lastTime = time;
    if (document.hidden) return;
    this.elapsed += dt;
    this.simulation.tick(dt);
    const sim = this.simulation, preview = sim.status === 'preview';
    this.models.forEach((model, i) => model.update(sim.players[i], dt, this.elapsed, sim.ball.holder === i, sim.charging && sim.controlled === i, preview));
    this.playerBatch?.update();
    if (preview) {
      const p = sim.players[sim.ball.holder >= 0 ? sim.ball.holder : 0];
      this.ball.position.set(p.x + .2, .25 + Math.abs(Math.sin(this.elapsed * 7.2)) * .9, p.z - .28);
    } else this.ball.position.set(sim.ball.x, sim.ball.y, sim.ball.z);
    if (sim.status !== 'paused') { this.ball.rotation.x += dt * 2.3; this.ball.rotation.z += dt * .8; }
    this.ballShadow.position.x = this.ball.position.x; this.ballShadow.position.z = this.ball.position.z;
    this.ballShadow.scale.setScalar(1 + this.ball.position.y * .11);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(.07, .33 - this.ball.position.y * .025);
    this.selected.visible = !preview && sim.status !== 'finished';
    const selectedPlayer = sim.players[sim.controlled]; this.selected.position.set(selectedPlayer.x, .027, selectedPlayer.z); this.selected.rotation.y = sim.attack(0) === 1 ? 0 : Math.PI;
    this.world.nets.forEach((net, i) => {
      const scoring = sim.ball.mode === 'scored' && (i === 0 ? sim.ball.x < 0 : sim.ball.x > 0);
      net.scale.y = scoring ? 1 + Math.sin(this.elapsed * 24) * .19 * sim.scoreDelay : 1;
      net.rotation.x = scoring ? Math.sin(this.elapsed * 19) * .13 : 0;
    });
    this.updateCamera(dt);
    this.hudTimer += dt; this.scoreboardTimer += dt;
    if (this.hudTimer > .065 && !preview) { this.hudTimer = 0; this.onSnapshot(sim.snapshot()); }
    if (this.scoreboardTimer > .5) { this.scoreboardTimer = 0; this.updateScoreboard(); this.audio.ambient(sim.status === 'playing'); this.renderer.domElement.dataset.gameStatus = sim.status; }
    sim.sounds.splice(0).forEach(event => this.audio.play(event));
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.destroyed = true; cancelAnimationFrame(this.frame); this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.keydown); window.removeEventListener('keyup', this.keyup); window.removeEventListener('blur', this.blur); document.removeEventListener('visibilitychange', this.visibility);
    this.renderer.domElement.removeEventListener('pointermove', this.pointermove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost); this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    if (this.playerBatch) { this.scene.remove(this.playerBatch.group); this.playerBatch.dispose(); }
    this.models.forEach(m => { this.scene.remove(m.group); m.dispose(); });
    disposeObject(this.scene); this.world.scoreTexture.dispose(); this.environment?.dispose(); this.audio.dispose();
    this.renderer.dispose(); if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
