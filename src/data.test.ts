import { afterEach, describe, expect, it, vi } from 'vitest';
import { newSchedule, persistSave, readSave } from './data';

function storage(value: string | null) {
  const memory = new Map<string, string>();
  if (value !== null) memory.set('hoop-almanac-save', value);
  vi.stubGlobal('localStorage', { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, next: string) => memory.set(key, next) });
}
afterEach(() => vi.unstubAllGlobals());

describe('saved progress', () => {
  it('loads defaults when storage is unavailable or contains invalid JSON', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('unavailable'); } });
    expect(readSave().owned).toEqual(['eli', 'niko']);
    storage('{invalid'); expect(readSave().career.name).toBe('풍아리');
  });

  it('round-trips earned rewards, settings, and a completed season game', () => {
    storage(null); const save = readSave();
    save.credits = 1350; save.owned.push('theo'); save.captain = 'theo'; save.settings.sound = false;
    save.season.games[0] = { ...save.season.games[0], homeScore: 12, awayScore: 9, won: true };
    expect(persistSave(save)).toBe(true); expect(readSave()).toEqual(save);
  });

  it('repairs damaged profile and collection fields without discarding valid progress', () => {
    storage(JSON.stringify({ version: 1, credits: 750, owned: ['unknown', 'theo', 'theo'], captain: 'unknown', career: { name: null, number: 900, games: 2, wins: 30 }, settings: { volume: 8, camera: 'invalid' }, season: { teamId: 'copper', games: newSchedule('copper') } }));
    const save = readSave();
    expect(save.credits).toBe(750); expect(save.owned).toEqual(['eli', 'niko', 'theo']); expect(save.captain).toBe('eli');
    expect(save.career).toMatchObject({ name: '풍아리', number: 99, games: 2, wins: 2 });
    expect(save.settings).toMatchObject({ volume: 1, camera: 'broadcast' });
  });
});
