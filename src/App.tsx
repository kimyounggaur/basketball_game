import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Trophy, X } from '@phosphor-icons/react';
import { CARD_PLAYERS, MODES, newSchedule, persistSave, readSave, teamById, type Difficulty, type Mode, type SaveData, type Settings, type Venue } from './data';
import type { GameConfig, Snapshot } from './game/Simulation';
import { GameCanvas, type GameHandle } from './components/GameCanvas';
import { GameHUD, type Reward } from './components/GameHUD';
import { CareerDialog, CollectionDialog, Footer, Header, HeroOverlay, MatchSetup, ModeCards, SeasonDialog, TeamPicker } from './components/Hub';
import { ControlsDialog, SettingsDialog } from './components/Modal';

type Overlay = 'settings' | 'controls' | 'home' | 'away' | 'career' | 'collection' | 'season' | null;

const seasonalRandom = (seed: number) => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
  n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
  return ((n ^ n >>> 14) >>> 0) / 4294967296;
};

export default function App() {
  const [save, setSave] = useState<SaveData>(readSave), [saved, setSaved] = useState(true);
  const [mode, setMode] = useState<Mode>('play');
  const [homeId, setHomeId] = useState('copper'), [awayId, setAwayId] = useState('bluehaven');
  const [wHomeId, setWHomeId] = useState('northloom'), [wAwayId, setWAwayId] = useState('lanternend');
  const [difficulty, setDifficulty] = useState<Difficulty>('pro'), [quarterSeconds, setQuarterSeconds] = useState(120), [venue, setVenue] = useState<Venue>('arena');
  const [overlay, setOverlay] = useState<Overlay>(null), [ready, setReady] = useState(false);
  const [match, setMatch] = useState<GameConfig | null>(null), [hud, setHud] = useState<Snapshot | null>(null), [reward, setReward] = useState<Reward | null>(null);
  const [toast, setToast] = useState('');
  const gameRef = useRef<GameHandle>(null), matchRef = useRef<GameConfig | null>(null), awarded = useRef(new Set<number>()), toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const gameSequence = useRef(0);
  const saveRef = useRef(save); saveRef.current = save; matchRef.current = match;

  useEffect(() => { setSaved(persistSave(save)); }, [save]);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const notify = useCallback((message: string) => { setToast(message); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 4200); }, []);
  const changeSettings = useCallback((settings: Settings) => setSave(s => ({ ...s, settings })), []);
  const toggleSound = useCallback(() => setSave(s => ({ ...s, settings: { ...s.settings, sound: !s.settings.sound } })), []);
  const toggleCamera = useCallback(() => { setSave(s => ({ ...s, settings: { ...s.settings, camera: s.settings.camera === 'broadcast' ? 'courtside' : 'broadcast' } })); }, []);
  const onReady = useCallback((value: boolean) => setReady(value), []);
  const onSnapshot = useCallback((snapshot: Snapshot) => setHud(snapshot), []);

  const home = teamById(mode === 'w' ? wHomeId : mode === 'season' ? save.season.teamId : homeId);
  const nextGame = save.season.games.find(g => g.won === undefined);
  const away = teamById(mode === 'w' ? wAwayId : mode === 'season' ? nextGame?.opponent || (home.id === 'bluehaven' ? 'copper' : 'bluehaven') : awayId);
  const actualVenue = mode === 'career' ? 'park' : venue;
  const lineup = useMemo(() => {
    if (mode !== 'team') return undefined;
    const ids = [save.captain, ...save.owned.filter(id => id !== save.captain)];
    return ids.slice(0, 3).map(id => { const card = CARD_PLAYERS.find(p => p.id === id)!; const team = teamById(card.teamId), player = team.roster[0]; return { name: player.name, number: player.number, rating: card.rating, league: team.league }; });
  }, [mode, save.captain, save.owned]);
  const config = useMemo<GameConfig>(() => ({ home, away, mode, difficulty, quarterSeconds, venue: actualVenue, practice: false, shotAssist: save.settings.shotAssist, careerName: save.career.name, careerNumber: save.career.number, archetype: mode === 'career' ? save.career.archetype : undefined, lineup }), [home, away, mode, difficulty, quarterSeconds, actualVenue, save.settings.shotAssist, save.career.name, save.career.number, save.career.archetype, lineup]);

  const changeMode = useCallback((next: Mode) => { setMode(next); setOverlay(null); }, []);
  const start = useCallback((practice = false, previous?: GameConfig) => {
    if (!ready) return;
    const nextConfig = { ...(previous || config), practice, gameId: ++gameSequence.current };
    matchRef.current = nextConfig; setHud(null); setReward(null); setOverlay(null); setMatch(nextConfig);
    gameRef.current?.start(nextConfig);
  }, [config, ready]);
  const exit = useCallback(() => { setMatch(null); matchRef.current = null; setOverlay(null); setReward(null); gameRef.current?.preview(config); }, [config]);
  const openOverlay = useCallback((next: Overlay) => { if (matchRef.current) gameRef.current?.pause(); setOverlay(next); }, []);

  useEffect(() => {
    if (hud?.status !== 'finished' || !match || hud.gameId !== match.gameId || hud.gameId !== matchRef.current?.gameId || awarded.current.has(hud.gameId)) return;
    awarded.current.add(hud.gameId);
    if (match.practice) return;
    const won = hud.homeScore > hud.awayScore, credits = won ? 350 : 150, xp = 100 + hud.homeStats.points * 12 + (won ? 150 : 0);
    setReward({ won, credits, xp });
    setSave(s => {
      const streak = won ? s.records.streak + 1 : 0;
      const result = { ...s, credits: s.credits + credits, records: { games: s.records.games + 1, wins: s.records.wins + (won ? 1 : 0), points: s.records.points + hud.homeStats.points, streak, bestStreak: Math.max(streak, s.records.bestStreak) }, career: { ...s.career, xp: s.career.xp + xp } };
      if (match.mode === 'career') result.career = { ...result.career, games: s.career.games + 1, wins: s.career.wins + (won ? 1 : 0), points: s.career.points + hud.careerStats.points, best: Math.max(s.career.best, hud.careerStats.points) };
      if (match.mode === 'season') {
        const index = s.season.games.findIndex(g => g.won === undefined);
        if (index !== -1) {
          const games = s.season.games.map((g, i) => i === index ? { ...g, won, homeScore: hud.homeScore, awayScore: hud.awayScore } : g);
          const championship = games.every(g => g.won !== undefined) && games.filter(g => g.won).length >= 4;
          result.season = { ...s.season, games, championships: s.season.championships + (championship ? 1 : 0) };
        }
      }
      return result;
    });
  }, [hud, match]);

  const chooseTeam = (id: string, side: 'home' | 'away') => {
    if (mode === 'w') {
      if (side === 'home') { if (id === wAwayId) setWAwayId(wHomeId); setWHomeId(id); }
      else { if (id === wHomeId) setWHomeId(wAwayId); setWAwayId(id); }
    } else if (mode === 'season') setSave(s => ({ ...s, season: { ...s.season, teamId: id, games: newSchedule(id) } }));
    else if (side === 'home') { if (id === awayId) setAwayId(homeId); setHomeId(id); }
    else { if (id === homeId) setHomeId(awayId); setAwayId(id); }
    setOverlay(null);
  };
  const buyPlayer = (id: string) => {
    const card = CARD_PLAYERS.find(c => c.id === id);
    if (!card || save.owned.includes(id) || save.credits < card.cost) return;
    setSave(s => s.owned.includes(id) || s.credits < card.cost ? s : ({ ...s, credits: s.credits - card.cost, owned: [...s.owned, id], captain: id }));
    notify(`${card.name} 선수가 라인업에 합류했습니다. 새로운 이야기를 시작하세요.`);
  };
  const simulate = () => {
    const s = saveRef.current; const index = s.season.games.findIndex(g => g.won === undefined); if (index < 0) return;
    const team = teamById(s.season.teamId), opponent = teamById(s.season.games[index].opponent);
    const rand = seasonalRandom(913 + index * 97 + s.records.games * 31 + s.season.championships * 17);
    const homeScore = Math.round(82 + rand() * 29 + (team.rating - 88) * 1.1), awayScore = Math.round(80 + rand() * 30 + (opponent.rating - 88));
    const adjusted = homeScore === awayScore ? homeScore + 2 : homeScore, won = adjusted > awayScore;
    setSave(previous => {
      const games = previous.season.games.map((g, i) => i === index ? { ...g, homeScore: adjusted, awayScore, won } : g);
      const championship = games.every(g => g.won !== undefined) && games.filter(g => g.won).length >= 4;
      return { ...previous, credits: previous.credits + (won ? 50 : 25), season: { ...previous.season, games, championships: previous.season.championships + (championship ? 1 : 0) } };
    });
    notify(`${opponent.name} 상대 ${won ? '승리' : '아쉬운 패배'} · ${adjusted}–${awayScore} · 코인 +${won ? 50 : 25}`);
  };
  const newSeason = () => { setSave(s => ({ ...s, season: { ...s.season, games: newSchedule(s.season.teamId) } })); setOverlay(null); notify('새 시즌이 시작됩니다. 여섯 경기에서 실력을 보여 주세요.'); };
  const modeInfo = MODES.find(m => m.id === mode)!;

  return <div className={`app-shell ${match ? 'game-active' : ''}`}>
    <Header mode={mode} onMode={changeMode} save={save} onSettings={() => openOverlay('settings')} onProfile={() => openOverlay('career')} onCollection={() => openOverlay('collection')} />
    <main className="hub-main">
      <div className="hub-heading"><div><div className="page-eyebrow">한계 없는 농구, 이곳에서.</div><h1>{mode === 'play' ? '나의 경기. 나의 전설.' : modeInfo.title}</h1></div><div className="season-badge"><span className="season-symbol"><Trophy size={17} weight="light" /></span><div><strong>1번째 시즌</strong><span>완전히 새로운 경기가 시작됩니다</span></div><ArrowUpRight size={16} /></div></div>
      <div className="main-grid">
        <section className={`arena-stage ${match ? 'is-playing' : ''}`} aria-label={match ? '3D 농구 경기' : '실시간 경기장 미리 보기'}>
          <GameCanvas ref={gameRef} config={config} settings={save.settings} onSnapshot={onSnapshot} onCameraToggle={toggleCamera} onReady={onReady} />
          {!match && <HeroOverlay mode={mode} home={home} venue={actualVenue} ready={ready} onControls={() => openOverlay('controls')} />}
          {match && hud && <GameHUD state={hud} config={match} settings={save.settings} gameRef={gameRef} overlayOpen={overlay !== null} reward={reward} onSettings={() => openOverlay('settings')} onControls={() => openOverlay('controls')} onCamera={toggleCamera} onSound={toggleSound} onExit={exit} onReplay={() => match.mode === 'season' ? exit() : start(match.practice, match)} />}
        </section>
        <MatchSetup mode={mode} home={home} away={away} difficulty={difficulty} quarterSeconds={quarterSeconds} venue={actualVenue} ready={ready} save={save} onHome={() => openOverlay('home')} onAway={() => openOverlay('away')} onDifficulty={setDifficulty} onLength={setQuarterSeconds} onVenue={setVenue} onStart={() => start()} onPractice={() => start(true)} onCareer={() => openOverlay('career')} onCollection={() => openOverlay('collection')} onSeason={() => openOverlay('season')} onNewSeason={newSeason} />
      </div>
      <ModeCards mode={mode} onMode={changeMode} />
      <Footer sound={save.settings.sound} onSound={toggleSound} onControls={() => openOverlay('controls')} saved={saved} />
    </main>
    {overlay === 'settings' && <SettingsDialog settings={save.settings} onChange={changeSettings} onClose={() => setOverlay(null)} />}
    {overlay === 'controls' && <ControlsDialog onClose={() => setOverlay(null)} />}
    {(overlay === 'home' || overlay === 'away') && <TeamPicker selected={overlay === 'home' ? home : away} other={overlay === 'home' ? away : home} league={mode === 'w' ? 'north' : 'south'} side={overlay} onSelect={id => chooseTeam(id, overlay)} onClose={() => setOverlay(null)} />}
    {overlay === 'career' && <CareerDialog career={save.career} onSave={career => { setSave(s => ({ ...s, career })); setOverlay(null); notify('내 선수를 저장했습니다. 이제 코트에서 이야기를 시작하세요.'); }} onClose={() => setOverlay(null)} />}
    {overlay === 'collection' && <CollectionDialog save={save} onBuy={buyPlayer} onCaptain={id => setSave(s => ({ ...s, captain: id }))} onClose={() => setOverlay(null)} />}
    {overlay === 'season' && <SeasonDialog save={save} onSimulate={simulate} onNewSeason={newSeason} onClose={() => setOverlay(null)} />}
    {toast && <div className="toast" role="status"><span className="toast-check"><Check size={16} /></span><p>{toast}</p><button aria-label="알림 닫기" onClick={() => setToast('')}><X size={16} /></button></div>}
  </div>;
}
