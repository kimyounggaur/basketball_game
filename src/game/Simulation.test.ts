import { describe, expect, it } from 'vitest';
import { TEAMS } from '../data';
import { Simulation, type GameConfig } from './Simulation';

const config = (overrides: Partial<GameConfig> = {}): GameConfig => ({ home: TEAMS[0], away: TEAMS[1], mode: 'play', difficulty: 'rookie', quarterSeconds: 60, venue: 'arena', practice: false, shotAssist: true, ...overrides });
function advance(sim: Simulation, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) sim.tick(1 / 60); }
function playing(overrides: Partial<GameConfig> = {}, rng = () => .5) { const sim = new Simulation(config(overrides), rng); sim.status = 'playing'; return sim; }
function timedShot(sim: Simulation) { sim.press('Space'); advance(sim, .8); sim.release('Space'); }

describe('the basketball match loop', () => {
  it('starts with a countdown and does not spend game time during it', () => {
    const sim = new Simulation(config()); sim.start(); advance(sim, 2);
    expect(sim.status).toBe('countdown'); expect(sim.timeLeft).toBe(60);
    advance(sim, 1); expect(sim.status).toBe('playing'); expect(sim.timeLeft).toBeGreaterThan(59);
  });

  it('keeps movement inside the playable court and normalizes diagonals', () => {
    const straight = playing({ practice: true }), diagonal = playing({ practice: true });
    const startX = straight.players[0].x, startZ = straight.players[0].z;
    straight.press('KeyD'); diagonal.press('KeyD'); diagonal.press('KeyW');
    advance(straight, .6); advance(diagonal, .6);
    expect(Math.hypot(diagonal.players[0].x - startX, diagonal.players[0].z - startZ)).toBeCloseTo(straight.players[0].x - startX, 4);
    advance(diagonal, 12);
    expect(diagonal.players[0].x).toBeLessThanOrEqual(13.45); expect(diagonal.players[0].z).toBeGreaterThanOrEqual(-6.95);
  });

  it('awards three points for a well-timed open perimeter shot', () => {
    const sim = playing({ practice: true }); timedShot(sim);
    expect(sim.feedback?.excellent).toBe(true);
    advance(sim, 1.5);
    expect(sim.homeScore).toBe(3); expect(sim.players[0].stats).toMatchObject({ points: 3, made: 1, attempts: 1 });
    expect(sim.awayScore).toBe(0);
  });

  it('awards two points for a finish at the rim', () => {
    const sim = playing({ practice: true }); sim.players[0].x = 11; sim.players[0].z = 0;
    timedShot(sim); advance(sim, 1);
    expect(sim.homeScore).toBe(2); expect(sim.feedback?.release).toBe('강한 마무리');
  });

  it('lets go automatically after an overheld shot and recovers a missed ball', () => {
    const sim = playing({ practice: true }, () => .99);
    sim.players[0].x = -10; sim.players[0].z = 0; sim.press('Space'); advance(sim, 1.3);
    expect(sim.charging).toBe(false); expect(sim.players[0].stats.attempts).toBe(1);
    advance(sim, 10);
    expect(sim.ball.mode).toBe('held'); expect(sim.players[0].stats.rebounds).toBe(1);
    expect(sim.homeScore).toBe(0);
  });

  it('passes to a teammate, transfers control, and credits the assist', () => {
    const sim = playing({ mode: 'career' });
    sim.players.filter(p => p.team === 1).forEach((p, i) => { p.x = -11; p.z = i * 2; });
    sim.press('KeyE'); expect(sim.ball.flight?.type).toBe('pass');
    advance(sim, .9);
    expect(sim.ball.mode).toBe('held'); expect(sim.controlled).not.toBe(0); expect(sim.ball.holder).toBe(sim.controlled);
    timedShot(sim); advance(sim, 1.5);
    expect(sim.homeScore).toBeGreaterThan(0); expect(sim.players[0].stats.assists).toBe(1);
  });

  it('gives a playmaker quicker passes while tracking the created player separately', () => {
    const normal = playing({ mode: 'career' }), playmaker = playing({ mode: 'career', archetype: 'Playmaker' });
    normal.press('KeyE'); playmaker.press('KeyE');
    expect(playmaker.ball.flight!.duration).toBeLessThan(normal.ball.flight!.duration);
    playmaker.players[0].stats.points = 7; playmaker.players[1].stats.points = 9;
    playmaker.controlled = 1;
    expect(playmaker.snapshot().careerStats.points).toBe(7);
    expect(playmaker.snapshot().homeStats.points).toBe(16);
  });

  it('gives the opposing team the ball after a made basket', () => {
    const sim = playing(); timedShot(sim); advance(sim, 3.5);
    expect(sim.homeScore).toBe(3); expect(sim.possession).toBe(1);
    expect(sim.players[sim.ball.holder].team).toBe(1); expect(sim.shotClock).toBeGreaterThan(21);
  });

  it('requires proximity for steals and prevents repeated steals during the cooldown', () => {
    const sim = playing({}, () => .1); const defender = sim.players[0], holder = sim.players[5];
    sim.ball.holder = holder.id; sim.possession = 1; holder.x = defender.x + 1; holder.z = defender.z;
    sim.press('KeyF');
    expect(sim.ball.holder).toBe(defender.id); expect(defender.stats.steals).toBe(1);
    sim.ball.holder = holder.id; sim.possession = 1; sim.press('KeyF');
    expect(sim.ball.holder).toBe(holder.id); expect(defender.stats.steals).toBe(1);
  });

  it('freezes the entire match and cancels a held shot when paused', () => {
    const sim = playing(); sim.press('Space'); advance(sim, .2); sim.press('Escape');
    expect(sim.status).toBe('paused'); expect(sim.charging).toBe(false);
    const time = sim.timeLeft, location = { ...sim.players[0] };
    sim.press('KeyD'); advance(sim, 10); sim.release('Space');
    expect(sim.timeLeft).toBe(time); expect(sim.players[0].x).toBe(location.x); expect(sim.homeScore).toBe(0);
    sim.press('Escape'); expect(sim.status).toBe('playing');
  });

  it('handles shot-clock violations and changes possession', () => {
    const sim = playing(); sim.shotClock = .015; advance(sim, .05);
    expect(sim.possession).toBe(1); expect(sim.shotClock).toBeGreaterThan(23);
    expect(sim.announcement).toBe('슛 클럭 위반');
  });

  it('switches ends at halftime and enters overtime only for a tied final', () => {
    const sim = playing(); sim.quarter = 2; sim.timeLeft = .01; advance(sim, .05);
    expect(sim.status).toBe('quarter'); expect(sim.quarter).toBe(3); expect(sim.attack(0)).toBe(-1);
    sim.status = 'playing'; sim.quarter = 4; sim.homeScore = 8; sim.awayScore = 8; sim.timeLeft = .01; advance(sim, .05);
    expect(sim.status).toBe('quarter'); expect(sim.quarter).toBe(5); expect(sim.timeLeft).toBe(45);
    sim.status = 'playing'; sim.homeScore = 10; sim.timeLeft = .01; advance(sim, .05);
    expect(sim.status).toBe('finished');
  });

  it('counts a shot in flight at the buzzer before declaring a winner', () => {
    const sim = playing(); sim.quarter = 4; sim.awayScore = 2; sim.timeLeft = .2;
    sim.shoot(0, .72); advance(sim, 1.8);
    expect(sim.homeScore).toBe(3); expect(sim.status).not.toBe('quarter');
    advance(sim, 1.5); expect(sim.status).toBe('finished');
  });

  it('finishes a city game at 21 or more with a two-point lead', () => {
    const sim = playing({ mode: 'career' }); sim.homeScore = 19; sim.awayScore = 20;
    sim.shoot(0, .72); advance(sim, 1.5);
    expect(sim.homeScore).toBe(22); expect(sim.status).toBe('finished');
  });

  it('keeps a one-point city game alive', () => {
    const sim = playing({ mode: 'career' }); sim.homeScore = 19; sim.awayScore = 20;
    sim.players[0].x = 11; sim.players[0].z = 0; sim.shoot(0, .72); advance(sim, .7);
    expect(sim.homeScore).toBe(21); expect(sim.status).toBe('playing');
  });

  it('survives a long autonomous playthrough with consistent stats and finite positions', () => {
    let seed = 18; const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const sim = playing({ quarterSeconds: 15 }, rng);
    for (let i = 0; i < 10000 && sim.status !== 'finished'; i++) {
      if (sim.status === 'playing' && i % 150 === 0) sim.press('Space');
      if (i % 150 === 49) sim.release('Space');
      if (sim.status === 'playing' && i % 321 === 0) sim.press('KeyE');
      if (sim.status === 'playing' && i % 500 === 0) sim.press('KeyF');
      sim.tick(1 / 60);
      expect(Number.isFinite(sim.ball.x + sim.ball.y + sim.ball.z)).toBe(true);
      expect(sim.players.every(p => Number.isFinite(p.x + p.z + p.stamina))).toBe(true);
    }
    expect(sim.status).toBe('finished');
    expect(sim.homeScore).toBe(sim.totals(0).points); expect(sim.awayScore).toBe(sim.totals(1).points);
    expect(sim.homeScore + sim.awayScore).toBeGreaterThan(0);
  });
});
