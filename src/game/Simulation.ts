import type { Difficulty, Mode, Team, Venue } from '../data';

export interface GameConfig {
  gameId?: number;
  home: Team; away: Team; mode: Mode; difficulty: Difficulty; quarterSeconds: number;
  venue: Venue; practice: boolean; shotAssist: boolean;
  careerName?: string; careerNumber?: number; archetype?: string;
  lineup?: { name: string; number: number; rating: number; league?: Team['league'] }[];
}
export type Status = 'preview' | 'countdown' | 'playing' | 'paused' | 'quarter' | 'finished';
export interface PlayerStats { points: number; rebounds: number; assists: number; steals: number; made: number; attempts: number; }
export interface Player {
  id: number; team: 0 | 1; slot: number; name: string; number: number; rating: number; league: Team['league'];
  x: number; z: number; vx: number; vz: number; rotation: number; stamina: number;
  jump: number; actionTime: number; shootPose: number; stats: PlayerStats;
}
interface Flight {
  type: 'shot' | 'pass'; start: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number }; progress: number; duration: number; arc: number;
  shooter: number; receiver: number; made: boolean; points: number; assist: number;
}
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  holder: number; mode: 'held' | 'flight' | 'loose' | 'scored'; flight: Flight | null;
}
export interface ShotFeedback { release: string; coverage: string; excellent: boolean; made?: boolean; }
export interface Snapshot {
  gameId: number;
  status: Status; homeScore: number; awayScore: number; quarter: number; timeLeft: number;
  shotClock: number; possession: number; controlled: number; playerName: string; playerNumber: number;
  charging: boolean; power: number; stamina: number; announcement: string; announcementDetail: string;
  feedback: ShotFeedback | null; feedbackTime: number; countdown: number;
  stats: PlayerStats; careerStats: PlayerStats; homeStats: PlayerStats; awayStats: PlayerStats; targetScore: number;
  players: { x: number; z: number; team: number; controlled: boolean; hasBall: boolean }[];
  attacking: number; elapsed: number;
}
export type SoundEvent = 'bounce' | 'shot' | 'swish' | 'rim' | 'whistle' | 'steal' | 'pass' | 'cheer';
export const emptyStats = (): PlayerStats => ({ points: 0, rebounds: 0, assists: 0, steals: 0, made: 0, attempts: 0 });
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

function createMatchRandom(config: GameConfig) {
  const text = `${config.gameId ?? 0}:${config.home.id}:${config.away.id}:${config.mode}:${config.quarterSeconds}`;
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

export class Simulation {
  config: GameConfig;
  players: Player[] = [];
  ball: Ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, holder: 0, mode: 'held', flight: null };
  status: Status = 'preview';
  homeScore = 0; awayScore = 0; quarter = 1; timeLeft = 120; shotClock = 24;
  controlled = 0; possession: 0 | 1 = 0; charging = false; power = 0; elapsed = 0;
  announcement = ''; announcementDetail = ''; announcementTime = 0;
  feedback: ShotFeedback | null = null; feedbackTime = 0;
  phaseTime = 0; possessionAge = 0; nextPossession: 0 | 1 = 1;
  scoreDelay = 0; stealCooldown = 0; lastPasser = -1; lastPassTime = -10;
  looseTime = 0; lastShooter = -1; bounceTime = 0; aiDecision = 0;
  keys = new Set<string>();
  touch = { x: 0, z: 0 };
  sounds: SoundEvent[] = [];
  private beforePause: Status = 'playing';
  private rng: () => number;
  private suddenDeath = false;

  constructor(config: GameConfig, rng?: () => number) {
    this.config = config; this.rng = rng ?? createMatchRandom(config); this.timeLeft = config.quarterSeconds;
    const count = config.practice ? 1 : config.mode === 'career' || config.mode === 'team' ? 3 : 5;
    [config.home, config.away].forEach((team, index) => {
      if (config.practice && index === 1) return;
      for (let slot = 0; slot < count; slot++) {
        const roster = index === 0 && config.lineup?.[slot] ? config.lineup[slot] : team.roster[slot];
        const career = config.mode === 'career' && index === 0 && slot === 0;
        this.players.push({
          id: this.players.length, team: index as 0 | 1, slot, league: index === 0 ? config.lineup?.[slot]?.league || team.league : team.league,
          name: career ? config.careerName || '에리' : roster.name,
          number: career ? config.careerNumber ?? 11 : roster.number,
          rating: career ? 85 : roster.rating, x: 0, z: 0, vx: 0, vz: 0,
          rotation: 0, stamina: 100, jump: 0, actionTime: 0, shootPose: 0, stats: emptyStats(),
        });
      }
    });
    this.resetPositions(0, true);
  }

  get targetScore() { return !this.config.practice && (this.config.mode === 'career' || this.config.mode === 'team') ? 21 : 0; }
  attack(team: number) { return (team === 0 ? 1 : -1) * (this.quarter >= 3 && this.quarter < 5 ? -1 : 1); }
  hoop(team: number) { return { x: this.attack(team) * 12.3, z: 0 }; }

  start() {
    this.status = 'countdown'; this.phaseTime = 2.8;
    this.timeLeft = this.targetScore ? 600 : this.config.quarterSeconds;
    this.say(this.config.practice ? '리듬을 찾아 보세요' : '나만의 경기를 만드세요', this.config.practice ? '시간도 부담도 없이 슛에만 집중하세요.' : '홈 팀을 조작합니다.', 3);
  }

  say(text: string, detail = '', duration = 2.4) {
    this.announcement = text; this.announcementDetail = detail; this.announcementTime = duration;
  }

  togglePause() {
    if (this.status === 'paused') { this.status = this.beforePause; return; }
    if (this.status === 'preview' || this.status === 'finished') return;
    this.beforePause = this.status; this.status = 'paused';
    this.keys.clear(); this.touch = { x: 0, z: 0 }; this.charging = false; this.power = 0;
  }

  resetPositions(team: 0 | 1, initial = false) {
    this.possession = team; this.possessionAge = 0; this.shotClock = 24; this.charging = false; this.power = 0;
    this.lastPasser = -1; this.lastPassTime = -10; this.aiDecision = 2.8 + this.rng() * 2;
    const dir = this.attack(team);
    const offense = initial ? [[5.2, 2.2], [8, -5.2], [10, 4.7], [3, -3.8], [9.2, 0.5]] : [[-8.3, 0.7], [-3, -5], [-1.5, 5], [-5, -2.6], [1, 2.5]];
    this.players.forEach(p => {
      const [x, z] = offense[p.slot];
      p.x = x * dir; p.z = z;
      if (p.team !== team) { p.x = (initial ? x + 2.3 : x + 7) * dir; p.z = z * .85; }
      p.x = clamp(p.x, -12.4, 12.4); p.rotation = p.team === team ? dir * Math.PI / 2 : -dir * Math.PI / 2;
      p.vx = p.vz = 0; p.jump = 0; p.shootPose = 0;
    });
    const holder = this.players.find(p => p.team === team && p.slot === 0)!;
    if (!holder) return;
    this.ball.mode = 'held'; this.ball.holder = holder.id; this.ball.flight = null;
    this.ball.x = holder.x; this.ball.y = 1; this.ball.z = holder.z;
    if (team === 0) this.controlled = holder.id;
    else this.controlled = this.players.filter(p => p.team === 0).sort((a, b) => distance(a, holder) - distance(b, holder))[0].id;
  }

  press(code: string) {
    if (code === 'Escape' || code === 'KeyP') { this.togglePause(); return; }
    if (this.status !== 'playing') return;
    this.keys.add(code);
    if (code === 'Space') {
      const player = this.players[this.controlled];
      if (this.ball.mode === 'held' && this.ball.holder === player.id && this.scoreDelay <= 0) {
        this.charging = true; this.power = 0;
      } else if (player.actionTime <= 0) {
        player.jump = .72; player.actionTime = 1.1;
        if (this.ball.flight?.type === 'shot' && this.players[this.ball.flight.shooter].team !== player.team && distance(player, this.ball) < 1.8 && this.ball.y < 3.4) {
          this.ball.flight = null; this.ball.mode = 'loose'; this.ball.vx = (this.rng() - .5) * 3;
          this.ball.vy = 2; this.ball.vz = 2; this.looseTime = 0; this.say('깔끔한 블록', '골밑을 지켜 냈습니다.'); this.sounds.push('rim');
        }
      }
    }
    if (code === 'KeyE') this.pass();
    if (code === 'KeyQ') this.switchPlayer();
    if (code === 'KeyF') this.steal();
    if (/^Digit[1-5]$/.test(code)) {
      const slot = Number(code.slice(-1)) - 1;
      const next = this.players.find(p => p.team === 0 && p.slot === slot);
      if (next && !this.charging) this.controlled = next.id;
    }
  }

  release(code: string) {
    this.keys.delete(code);
    if (code === 'Space' && this.charging && this.status === 'playing') this.shoot(this.controlled, this.power);
  }

  switchPlayer() {
    if (this.charging) return;
    const holder = this.players[this.ball.holder];
    if (holder?.team === 0 && holder.id !== this.controlled && this.ball.mode === 'held') { this.controlled = holder.id; return; }
    const others = this.players.filter(p => p.team === 0 && p.id !== this.controlled);
    if (others.length) this.controlled = others.sort((a, b) => distance(a, this.ball) - distance(b, this.ball))[0].id;
  }

  pass() {
    if (this.ball.mode !== 'held' || this.charging || this.scoreDelay > 0) return;
    const player = this.players[this.ball.holder];
    if (player.team !== 0) { this.switchPlayer(); return; }
    const mates = this.players.filter(p => p.team === player.team && p.id !== player.id);
    if (!mates.length) { this.say('이제 골대와 당신뿐', 'SPACE 키를 길게 눌렀다가 초록 구간에서 놓으세요.'); return; }
    const target = mates.sort((a, b) => {
      const value = (p: Player) => Math.abs(p.x - this.hoop(p.team).x) * .35 + distance(player, p) * .15 - this.nearestDefender(p) * .9;
      return value(a) - value(b);
    })[0];
    this.passTo(player, target);
  }

  private passTo(player: Player, target: Player) {
    this.lastPasser = player.id; this.lastPassTime = this.elapsed;
    this.ball.mode = 'flight'; this.ball.holder = -1;
    const speed = player.id === 0 && this.config.archetype === 'Playmaker' ? 23 : 17;
    this.ball.flight = { type: 'pass', start: { x: player.x, y: 1.25, z: player.z }, target: { x: target.x, y: 1.2, z: target.z }, progress: 0, duration: clamp(distance(player, target) / speed, .18, .7), arc: .24, shooter: player.id, receiver: target.id, made: true, points: 0, assist: -1 };
    this.sounds.push('pass');
  }

  steal() {
    if (this.stealCooldown > 0 || this.ball.mode !== 'held') return;
    const player = this.players[this.controlled]; const holder = this.players[this.ball.holder];
    if (!holder || holder.team === 0) return;
    this.stealCooldown = 1.1; player.actionTime = .35;
    if (distance(player, holder) < 2.05 && this.rng() < (this.config.difficulty === 'allstar' ? .42 : .72)) {
      this.ball.holder = player.id; this.possession = 0; this.shotClock = 24; this.possessionAge = 0;
      this.lastPasser = -1; player.stats.steals++; this.say('깔끔한 스틸', '수비를 공격 기회로 바꿨습니다.'); this.sounds.push('steal');
    } else this.say(distance(player, holder) < 2.05 ? '계속 압박하세요' : '더 가까이 다가가세요', '가까이 다가간 뒤 F 키로 스틸을 시도하세요.', 1.6);
  }

  nearestDefender(player: Player) {
    return Math.min(10, ...this.players.filter(p => p.team !== player.team).map(p => distance(p, player) - (p.jump > 0 ? .8 : 0)));
  }

  shoot(id: number, power: number) {
    if (this.ball.mode !== 'held' || this.ball.holder !== id) { this.charging = false; return; }
    const player = this.players[id]; const hoop = this.hoop(player.team); const range = distance(player, hoop);
    const dunk = range < 2.5;
    const window = this.config.shotAssist ? .105 : .06;
    const excellent = Math.abs(power - .72) < window;
    const quality = clamp(1 - Math.abs(power - .72) * 1.6, .05, 1);
    const defender = this.nearestDefender(player);
    const coverage = defender > 2.2 ? '완전히 비어 있음' : defender > 1.25 ? '비어 있음' : '수비 견제';
    let chance = (dunk ? .96 : range < 5.8 ? .90 : range < 8.7 ? .78 : .50) * quality;
    chance -= Math.max(0, 1.8 - defender) * .14;
    chance += (player.rating - 80) * .003;
    if (player.team === 0 && this.config.shotAssist) chance += .12;
    if (player.id === 0 && this.config.archetype === 'Sharpshooter' && range > 6) chance += .09;
    if (player.id === 0 && this.config.archetype === 'Slasher' && range < 4) chance += .1;
    if (player.team === 0 && this.config.archetype === 'Playmaker' && this.lastPasser === 0 && this.elapsed - this.lastPassTime < 6) chance += .08;
    if (player.team === 1) chance *= this.config.difficulty === 'rookie' ? .67 : this.config.difficulty === 'allstar' ? 1.08 : .86;
    const made = (excellent && defender > .6 && range < 11) || this.rng() < clamp(chance, .04, .96);
    const points = range > 7.05 || Math.abs(player.z) > 6.35 ? 3 : 2;
    const target = { x: hoop.x + (made ? 0 : (this.rng() > .5 ? 1 : -1) * (.4 + this.rng() * .45)), y: 3.06, z: hoop.z + (made ? 0 : (this.rng() - .5) * 1.0) };
    this.ball.mode = 'flight'; this.ball.holder = -1;
    this.ball.flight = { type: 'shot', start: { x: player.x, y: dunk ? 2.7 : 2.25, z: player.z }, target, progress: 0, duration: dunk ? .5 : .75 + range * .048, arc: dunk ? .65 : 1.6 + range * .14, shooter: id, receiver: -1, made, points, assist: this.elapsed - this.lastPassTime < 6 ? this.lastPasser : -1 };
    this.charging = false; this.power = 0; this.lastShooter = id; player.stats.attempts++;
    player.jump = dunk ? .95 : .64; player.shootPose = 1.1;
    this.sounds.push('shot');
    if (player.team === 0) {
      this.feedback = { release: dunk ? '강한 마무리' : excellent ? '완벽한 릴리스' : power < .4 ? '너무 빠른 릴리스' : power < .72 ? '조금 빠른 릴리스' : power > .94 ? '너무 늦은 릴리스' : '조금 늦은 릴리스', coverage, excellent: excellent || dunk };
      this.feedbackTime = 3.6;
    }
  }

  tick(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    let remaining = Math.min(dt, .25);
    while (remaining > 0) { const step = Math.min(remaining, 1 / 60); this.step(step); remaining -= step; }
  }

  private step(dt: number) {
    if (this.status === 'preview' || this.status === 'paused' || this.status === 'finished') return;
    if (this.status === 'countdown' || this.status === 'quarter') {
      this.phaseTime -= dt;
      if (this.phaseTime <= 0) { this.status = 'playing'; this.sounds.push('whistle'); this.announcementTime = 0; }
      return;
    }
    this.elapsed += dt; this.possessionAge += dt;
    this.announcementTime = Math.max(0, this.announcementTime - dt); this.feedbackTime = Math.max(0, this.feedbackTime - dt);
    this.stealCooldown -= dt;
    if (this.scoreDelay > 0) {
      this.scoreDelay -= dt;
      this.ball.y = Math.max(.22, this.ball.y - dt * 3.2);
      this.players.forEach(p => { p.jump = Math.max(0, p.jump - dt); p.shootPose = Math.max(0, p.shootPose - dt); p.vx *= .8; p.vz *= .8; });
      if (this.scoreDelay <= 0) {
        if (this.timeLeft <= 0 && !this.config.practice) this.endPeriod();
        else this.resetPositions(this.config.practice ? 0 : this.nextPossession, this.config.practice);
      }
      return;
    }
    if (!this.config.practice) { this.timeLeft = Math.max(0, this.timeLeft - dt); this.shotClock = Math.max(0, this.shotClock - dt); }
    if (this.charging) {
      this.power = Math.min(1, this.power + dt / 1.12);
      if (this.power >= 1) this.shoot(this.controlled, 1);
    }
    this.movePlayers(dt);
    this.moveBall(dt);
    if (this.status !== 'playing') return;
    if (this.timeLeft <= 0 && !this.config.practice && this.ball.flight?.type !== 'shot' && this.scoreDelay <= 0) { this.endPeriod(); return; }
    if (this.shotClock <= 0 && !this.config.practice && this.ball.flight?.type !== 'shot' && this.scoreDelay <= 0) {
      this.say('슛 클럭 위반', '공격권이 바뀝니다.'); this.sounds.push('whistle');
      this.resetPositions(this.possession === 0 ? 1 : 0);
    }
    if (this.ball.mode === 'held') {
      this.bounceTime += dt;
      if (this.bounceTime > .48) { this.bounceTime = 0; this.sounds.push('bounce'); }
      const holder = this.players[this.ball.holder];
      if (holder.id !== this.controlled) this.updateAIShot(holder, dt);
    }
  }

  private movePlayers(dt: number) {
    const holder = this.players[this.ball.holder];
    this.players.forEach(player => {
      player.jump = Math.max(0, player.jump - dt); player.actionTime -= dt; player.shootPose = Math.max(0, player.shootPose - dt);
      let mx = 0, mz = 0, speed = 4.7;
      if (player.id === this.controlled) {
        mx = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight')) - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft')) + this.touch.x;
        mz = Number(this.keys.has('KeyS') || this.keys.has('ArrowDown')) - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp')) + this.touch.z;
        if ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && player.stamina > 5 && (mx || mz)) { speed = 7.3; player.stamina = Math.max(0, player.stamina - dt * 22); }
        else player.stamina = Math.min(100, player.stamina + dt * 12);
        if (this.charging) speed *= .13;
      } else {
        player.stamina = Math.min(100, player.stamina + dt * 12);
        let target = { x: player.x, z: player.z };
        const dir = this.attack(player.team);
        const isOffense = player.team === this.possession;
        if (this.ball.mode === 'loose') {
          const nearest = this.players.filter(p => p.team === player.team).sort((a, b) => distance(a, this.ball) - distance(b, this.ball)).slice(0, 2);
          if (nearest.some(p => p.id === player.id)) target = this.ball;
        } else if (isOffense) {
          if (holder?.id === player.id) target = { x: dir * 8.5, z: Math.sin(this.elapsed * .65 + player.slot) * 2.4 };
          else {
            const positions = [[7.6, 1.8], [8.8, -5.2], [9.6, 5.4], [3.6, -3.6], [10.4, .2]];
            const position = positions[player.slot];
            const advance = holder ? Math.max(-8, holder.x * dir - 6) : 0;
            target = { x: dir * Math.min(position[0], advance + 9 + player.slot * .25), z: position[1] + Math.sin(this.elapsed * .4 + player.slot * 2) * .65 };
          }
        } else {
          const mark = this.players.find(p => p.team !== player.team && p.slot === player.slot) || holder;
          if (mark) {
            const defendingHoop = this.hoop(this.possession);
            const dx = defendingHoop.x - mark.x, dz = -mark.z, d = Math.hypot(dx, dz) || 1;
            const gap = this.config.difficulty === 'rookie' ? 2.2 : this.config.difficulty === 'allstar' ? 1.25 : 1.7;
            target = { x: mark.x + dx / d * gap, z: mark.z + dz / d * gap };
          }
          speed = this.config.difficulty === 'rookie' ? 3.45 : this.config.difficulty === 'allstar' ? 4.85 : 4.05;
        }
        const d = distance(player, target);
        if (d > .23) { mx = (target.x - player.x) / d; mz = (target.z - player.z) / d; speed = Math.min(speed, d * 3); }
      }
      const magnitude = Math.hypot(mx, mz);
      if (magnitude > 1) { mx /= magnitude; mz /= magnitude; }
      if (player.shootPose > .5) { mx = mz = 0; }
      const smooth = Math.min(1, dt * 14);
      player.vx += (mx * speed - player.vx) * smooth; player.vz += (mz * speed - player.vz) * smooth;
      player.x = clamp(player.x + player.vx * dt, -13.45, 13.45); player.z = clamp(player.z + player.vz * dt, -6.95, 6.95);
      if (Math.hypot(player.vx, player.vz) > .35) player.rotation = Math.atan2(player.vx, player.vz);
      else if (holder?.id === player.id) player.rotation = Math.atan2(this.hoop(player.team).x - player.x, -player.z);
    });
    for (let i = 0; i < this.players.length; i++) for (let j = i + 1; j < this.players.length; j++) {
      const a = this.players[i], b = this.players[j], d = distance(a, b);
      if (d > .01 && d < .64) {
        const push = (.64 - d) * .28, dx = (a.x - b.x) / d * push, dz = (a.z - b.z) / d * push;
        a.x = clamp(a.x + dx, -13.45, 13.45); a.z = clamp(a.z + dz, -6.95, 6.95);
        b.x = clamp(b.x - dx, -13.45, 13.45); b.z = clamp(b.z - dz, -6.95, 6.95);
      }
    }
  }

  private updateAIShot(holder: Player, dt: number) {
    this.aiDecision -= dt;
    if (this.aiDecision > 0 || this.possessionAge < 2) return;
    const range = distance(holder, this.hoop(holder.team));
    if (range < 8.7 || this.shotClock < 3) {
      if (this.nearestDefender(holder) < 1.4 && this.shotClock > 6 && this.rng() < .4) {
        const mate = this.players.filter(p => p.team === holder.team && p.id !== holder.id).sort((a, b) => this.nearestDefender(b) - this.nearestDefender(a))[0];
        if (mate) { this.passTo(holder, mate); this.aiDecision = 1.5; return; }
      }
      this.shoot(holder.id, .42 + this.rng() * .39); this.aiDecision = 3 + this.rng() * 2;
    }
  }

  private moveBall(dt: number) {
    const ball = this.ball;
    if (ball.mode === 'held') {
      const p = this.players[ball.holder];
      if (!p) return;
      const charging = this.charging && p.id === this.controlled;
      ball.x = p.x + Math.cos(p.rotation) * .31 + Math.sin(p.rotation) * .15;
      ball.z = p.z - Math.sin(p.rotation) * .31 + Math.cos(p.rotation) * .15;
      ball.y = charging ? 1.65 + this.power * .5 : .25 + Math.abs(Math.sin(this.elapsed * 7.2)) * .91;
      return;
    }
    if (ball.mode === 'flight' && ball.flight) {
      const f = ball.flight;
      f.progress += dt / f.duration;
      const t = clamp(f.progress, 0, 1);
      if (f.type === 'pass') { const target = this.players[f.receiver]; f.target.x = target.x; f.target.z = target.z; }
      ball.x = f.start.x + (f.target.x - f.start.x) * t;
      ball.z = f.start.z + (f.target.z - f.start.z) * t;
      ball.y = f.start.y + (f.target.y - f.start.y) * t + f.arc * 4 * t * (1 - t);
      if (t >= 1) {
        if (f.type === 'pass') {
          ball.mode = 'held'; ball.holder = f.receiver;
          if (this.players[f.receiver].team === 0) this.controlled = f.receiver;
          ball.flight = null; this.sounds.push('pass');
        } else if (f.made) {
          const shooter = this.players[f.shooter];
          shooter.stats.points += f.points; shooter.stats.made++;
          if (f.assist >= 0 && f.assist !== f.shooter) this.players[f.assist].stats.assists++;
          if (shooter.team === 0) this.homeScore += f.points; else this.awayScore += f.points;
          this.sounds.push('swish', 'cheer');
          if (shooter.team === 0 && this.feedback) this.feedback.made = true;
          this.say(f.points === 3 ? '3점 슛 성공' : f.duration < .7 ? '강력한 덩크' : '득점 성공', `${shooter.name.toUpperCase()}  +${f.points}`, 2.2);
          ball.mode = 'scored'; ball.flight = null; this.scoreDelay = 1.25; this.nextPossession = shooter.team === 0 ? 1 : 0;
          if (this.targetScore && (this.suddenDeath || (Math.max(this.homeScore, this.awayScore) >= this.targetScore && (Math.abs(this.homeScore - this.awayScore) >= 2 || Math.max(this.homeScore, this.awayScore) >= 31)))) this.finish();
        } else {
          if (this.players[f.shooter].team === 0 && this.feedback) this.feedback.made = false;
          ball.mode = 'loose'; ball.flight = null; this.looseTime = 0;
          ball.vx = (this.rng() - .5) * 4 - this.attack(this.players[f.shooter].team) * 1.8;
          ball.vy = 2.5; ball.vz = (this.rng() - .5) * 4;
          this.sounds.push('rim'); this.shotClock = Math.max(this.shotClock, 14);
        }
      }
      return;
    }
    if (ball.mode === 'loose') {
      this.looseTime += dt; ball.vy -= 9.81 * dt;
      ball.x = clamp(ball.x + ball.vx * dt, -13.4, 13.4); ball.z = clamp(ball.z + ball.vz * dt, -6.8, 6.8); ball.y += ball.vy * dt;
      if (ball.y < .23) { ball.y = .23; ball.vy = Math.abs(ball.vy) * .6; ball.vx *= .78; ball.vz *= .78; this.sounds.push('bounce'); }
      const nearest = [...this.players].sort((a, b) => distance(a, ball) - distance(b, ball))[0];
      if ((ball.y < 2.0 && this.looseTime > .35 && distance(nearest, ball) < 1.05) || this.looseTime > 5.5) {
        nearest.stats.rebounds++; ball.mode = 'held'; ball.holder = nearest.id;
        const turnover = this.possession !== nearest.team;
        this.possession = nearest.team; this.shotClock = turnover ? 24 : 14; this.possessionAge = 0; this.lastPasser = -1;
        this.aiDecision = 1.8 + this.rng() * 1.2;
        if (nearest.team === 0) this.controlled = nearest.id;
        this.say('리바운드', `${nearest.name.toUpperCase()} · ${turnover ? '빠른 공격으로 이어 가세요.' : '두 번째 공격 기회입니다.'}`, 1.4);
      }
    }
  }

  endPeriod() {
    this.charging = false; this.keys.clear(); this.touch = { x: 0, z: 0 };
    if (this.targetScore) {
      if (this.homeScore === this.awayScore) { this.timeLeft = 60; this.suddenDeath = true; this.say('다음 득점이 승리를 결정합니다', '연장전입니다. 마지막 집중력을 발휘하세요.'); }
      else this.finish();
      return;
    }
    if (this.quarter >= 4 && this.homeScore !== this.awayScore) { this.finish(); return; }
    this.quarter++;
    this.timeLeft = this.quarter > 4 ? 45 : this.config.quarterSeconds;
    this.status = 'quarter'; this.phaseTime = 3.2;
    this.say(this.quarter > 4 ? '연장전' : this.quarter === 3 ? '하프타임' : `${this.quarter}쿼터`, this.quarter === 3 ? '공격 방향을 바꿔 후반전을 시작합니다.' : '새로운 쿼터, 변함없는 목표.', 3.3);
    this.resetPositions(this.quarter % 2 === 0 ? 1 : 0);
    this.sounds.push('whistle');
  }

  finish() {
    this.status = 'finished'; this.charging = false; this.power = 0; this.keys.clear(); this.touch = { x: 0, z: 0 };
    this.sounds.push('whistle');
  }

  totals(team: number): PlayerStats {
    return this.players.filter(p => p.team === team).reduce((total, p) => {
      (Object.keys(total) as (keyof PlayerStats)[]).forEach(key => { total[key] += p.stats[key]; }); return total;
    }, emptyStats());
  }

  snapshot(): Snapshot {
    const p = this.players[this.controlled];
    return {
      gameId: this.config.gameId ?? 0,
      status: this.status, homeScore: this.homeScore, awayScore: this.awayScore, quarter: this.quarter,
      timeLeft: this.timeLeft, shotClock: this.shotClock, possession: this.possession, controlled: this.controlled,
      playerName: p.name, playerNumber: p.number, charging: this.charging, power: this.power, stamina: p.stamina,
      announcement: this.announcementTime > 0 ? this.announcement : '', announcementDetail: this.announcementDetail,
      feedback: this.feedback ? { ...this.feedback } : null, feedbackTime: this.feedbackTime, countdown: Math.ceil(this.phaseTime),
      stats: { ...p.stats }, careerStats: { ...this.players[0].stats }, homeStats: this.totals(0), awayStats: this.totals(1), targetScore: this.targetScore,
      players: this.players.map(p => ({ x: p.x, z: p.z, team: p.team, controlled: p.id === this.controlled, hasBall: p.id === this.ball.holder })),
      attacking: this.attack(0), elapsed: this.elapsed,
    };
  }
}
