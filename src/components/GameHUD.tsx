import OriginalImage from '../OriginalImage.tsx';
import { useRef, type PointerEvent, type RefObject } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Camera, Check, Coins, GearSix, Pause, Play, Question, SpeakerHigh, SpeakerSlash, Trophy } from '@phosphor-icons/react';
import type { GameConfig, Snapshot } from '../game/Simulation';
import type { Settings } from '../data';
import { formatClock } from '../data';
import type { GameHandle } from './GameCanvas';
import { Key, Modal } from './Modal';

export interface Reward { credits: number; xp: number; won: boolean; }
interface Props {
  state: Snapshot; config: GameConfig; settings: Settings; gameRef: RefObject<GameHandle | null>;
  overlayOpen: boolean; reward: Reward | null;
  onSettings: () => void; onControls: () => void; onCamera: () => void; onSound: () => void;
  onExit: () => void; onReplay: () => void;
}

function TouchControls({ gameRef }: { gameRef: RefObject<GameHandle | null> }) {
  const base = useRef<HTMLDivElement>(null), knob = useRef<HTMLSpanElement>(null), pointer = useRef<number | null>(null);
  const move = (e: PointerEvent) => {
    if (pointer.current !== e.pointerId || !base.current) return;
    const rect = base.current.getBoundingClientRect();
    let x = (e.clientX - rect.left - rect.width / 2) / 35, z = (e.clientY - rect.top - rect.height / 2) / 35;
    const length = Math.hypot(x, z); if (length > 1) { x /= length; z /= length; }
    if (knob.current) knob.current.style.transform = `translate(${x * 31}px, ${z * 31}px)`;
    gameRef.current?.move(x, z);
  };
  const stop = () => { pointer.current = null; gameRef.current?.move(0, 0); if (knob.current) knob.current.style.transform = ''; };
  const action = (code: string) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); gameRef.current?.action(code, true); },
    onPointerUp: () => gameRef.current?.action(code, false), onPointerCancel: () => gameRef.current?.action(code, false),
  });
  return <div className="touch-controls">
    <div className="joystick" ref={base} role="application" aria-label="이동 조작 패드" onPointerDown={e => { e.preventDefault(); pointer.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}><span ref={knob} /></div>
    <div className="touch-actions"><button {...action('KeyQ')}>선수 교체</button><button {...action('KeyF')}>스틸</button><button {...action('KeyE')}>패스</button><button className="touch-shoot" {...action('Space')}>길게 눌러<br />슛</button></div>
  </div>;
}

function MiniMap({ state, config }: { state: Snapshot; config: GameConfig }) {
  return <div className="minimap"><div><span>코트 전체 보기</span><span>공격 방향 {state.attacking > 0 ? '→' : '←'}</span></div><svg viewBox="0 0 280 150" aria-label="선수들의 코트 위치">
    <g fill="none" stroke="rgba(221,224,225,.23)" strokeWidth="1.5"><rect x="1" y="1" width="278" height="148" rx="2" /><path d="M140 1v148M1 49h58v52H1m278-52h-58v52h58" /><circle cx="140" cy="75" r="18" /><path d="M1 10h18a70 70 0 0 1 0 130H1m278-130h-18a70 70 0 0 0 0 130h18" /></g>
    {state.players.map((p, i) => <circle key={i} cx={(p.x + 14) * 10} cy={(p.z + 7.5) * 10} r={p.controlled ? 5.8 : 4} fill={p.controlled ? '#f0ebe3' : p.team === 0 ? config.home.color : config.away.color} stroke={p.controlled ? '#ed5947' : p.hasBall ? '#faf8ee' : 'transparent'} strokeWidth={p.controlled ? 2.5 : 1} data-controlled={p.controlled || undefined} />)}
  </svg></div>;
}

export function GameHUD({ state, config, settings, gameRef, overlayOpen, reward, onSettings, onControls, onCamera, onSound, onExit, onReplay }: Props) {
  const paused = state.status === 'paused'; const final = state.status === 'finished';
  const fg = (made: number, attempts: number) => attempts ? `${Math.round(made / attempts * 100)}%` : '—';
  return <div className="game-hud">
    <div className="hud-top"><div className="hud-brand"><span className="wordmark">코트 연대기<span>제1권</span></span><span className="hud-live"><i /> {config.practice ? '자유 슛' : config.venue === 'park' ? '도심 코트' : '실시간 친선 경기'}</span></div>
      <div className="scorebug" aria-label={`점수: ${config.home.name} ${state.homeScore}, ${config.away.name} ${state.awayScore}`}>
        <div className="score-team home" style={{ '--team-color': config.home.color } as React.CSSProperties}><OriginalImage src={`./assets/${config.home.logo}.svg`} alt="" /><div><span>{config.home.short}</span><small>{state.possession === 0 ? '● 나' : '나'}</small></div><strong>{state.homeScore}</strong></div>
        <div className="score-clock"><span>{config.practice ? '연습' : state.targetScore ? '21점 선취' : state.quarter > 4 ? `연장 ${state.quarter - 4}` : `${state.quarter}쿼터`}</span><strong>{config.practice ? '∞' : state.targetScore ? '2점차 승리' : formatClock(state.timeLeft)}</strong><small className={state.shotClock < 6 ? 'urgent' : ''}>{config.practice ? '시간 제한 없음' : `공격 시간 ${Math.ceil(state.shotClock).toString().padStart(2, '0')}초`}</small></div>
        <div className="score-team away" style={{ '--team-color': config.away.color } as React.CSSProperties}><strong>{state.awayScore}</strong><div><span>{config.away.short}</span><small>{state.possession === 1 ? '인공지능 ●' : '인공지능'}</small></div><OriginalImage src={`./assets/${config.away.logo}.svg`} alt="" /></div>
      </div>
      <div className="hud-actions"><button className="icon-button" aria-label="시점 바꾸기" title="시점 바꾸기 · C" onClick={onCamera}><Camera size={20} /></button><button className="icon-button" aria-label={settings.sound ? '소리 끄기' : '소리 켜기'} title="경기 소리" onClick={onSound}>{settings.sound ? <SpeakerHigh size={20} /> : <SpeakerSlash size={20} />}</button><button className="icon-button pause-button" aria-label="경기 일시 정지" title="일시 정지 · Esc" onClick={() => gameRef.current?.pause()}><Pause size={21} weight="fill" /></button></div>
    </div>
    <div className="venue-caption">{config.venue === 'park' ? '나루터 계단 · 도심 코트' : `${config.home.arena.toUpperCase()} · ${config.home.city.toUpperCase()}`}<span>{settings.camera === 'broadcast' ? '중계 시점' : '코트 옆 시점'}</span></div>

    {state.status === 'playing' && state.announcement && <div className="game-announcement" key={state.announcement + state.homeScore + state.awayScore}><span>{state.announcementDetail}</span><strong>{state.announcement}</strong></div>}

    {(state.charging || state.feedbackTime > 0) && !paused && !final && <div className={`shot-feedback ${state.charging ? 'is-charging' : ''} ${state.feedback?.excellent ? 'excellent' : ''}`}>
      {state.charging ? <><div className="meter-caption"><span>슛 타이밍</span><span>초록 구간에서 놓으세요</span></div><div className="shot-meter"><span className="green-zone" style={{ left: settings.shotAssist ? '61.5%' : '66%', width: settings.shotAssist ? '21%' : '12%' }} /><span className="shot-meter-fill" style={{ transform: `scaleX(${state.power})` }} /><i style={{ left: `${state.power * 100}%`, transform: 'translateX(-50%)' }} /></div><span className="meter-help"><Key wide>SPACE</Key> 놓아서 슛</span></> : <><strong>{state.feedback?.excellent && <Check size={17} weight="bold" />}{state.feedback?.release}</strong><span>{state.feedback?.coverage}{state.feedback?.made !== undefined ? ` · ${state.feedback.made ? '성공' : '실패'}` : ''}</span></>}
    </div>}

    <div className="hud-bottom"><div className="player-panel"><div className="player-number">{state.playerNumber}</div><div className="player-detail"><span>현재 조작 중</span><strong>{state.playerName.toUpperCase()}</strong><div className="player-stats"><span><b>{state.stats.points}</b> 득점</span><span><b>{state.stats.rebounds}</b> 리바운드</span><span><b>{state.stats.assists}</b> 어시스트</span></div></div><div className="stamina"><i style={{ transform: `scaleX(${state.stamina / 100})` }} /></div></div>
      <div className="desktop-game-controls"><span><Key wide>W A S D</Key> 이동</span><span><Key wide>SPACE</Key> 슛</span><span><Key>E</Key> 패스</span><span><Key>Q</Key> 선수 교체</span><span><Key>F</Key> 스틸</span><span><Key wide>SHIFT</Key> 질주</span></div>
      <MiniMap state={state} config={config} />
    </div>
    <TouchControls gameRef={gameRef} />

    {(state.status === 'countdown' || state.status === 'quarter') && <div className="countdown-overlay"><span className="eyebrow">{state.status === 'quarter' ? '다시 경기로' : config.practice ? '리듬을 찾아 보세요' : '나의 코트에 오신 것을 환영합니다'}</span><h2>{state.status === 'quarter' ? state.announcement : '경기를 시작하세요.'}</h2><strong>{Math.max(1, state.countdown)}</strong><p>{state.status === 'quarter' ? state.announcementDetail : <>{config.home.name}을 조작합니다. <Key wide>SPACE</Key> 키를 길게 눌렀다가 초록 구간에서 놓으세요.</>}</p></div>}

    {paused && !overlayOpen && <Modal title="잠시 숨을 고르세요." eyebrow="경기 일시 정지" onClose={() => gameRef.current?.resume()} className="pause-dialog">
      <div className="pause-score"><span>{config.home.short}</span><b>{state.homeScore} <i>:</i> {state.awayScore}</b><span>{config.away.short}</span></div>
      <button className="button primary" onClick={() => gameRef.current?.resume()}><Play size={18} weight="fill" /> 경기로 돌아가기 <ArrowRight size={19} /></button>
      <div className="pause-options"><button className="button secondary" onClick={onSettings}><GearSix size={19} /> 설정</button><button className="button secondary" onClick={onControls}><Question size={19} /> 조작법</button></div>
      {config.practice && <button className="button secondary finish-practice" onClick={() => gameRef.current?.finish()}>자유 슛 연습 마치기 <Check size={17} /></button>}
      <button className="text-button exit-game" onClick={onExit}><ArrowLeft size={16} /> 경기 허브로 돌아가기</button>
    </Modal>}

    {final && !overlayOpen && <Modal title={config.practice ? '좋은 리듬이었습니다.' : state.homeScore > state.awayScore ? '멋진 승리입니다.' : '다음 경기는 당신의 것입니다.'} eyebrow={config.practice ? '자유 슛 연습 종료' : '경기 종료'} onClose={onExit} className="results-dialog">
      <div className="result-matchup"><div><OriginalImage src={`./assets/${config.home.logo}.svg`} alt={config.home.name} /><span>{config.home.city}</span><strong>{config.home.name}</strong></div><div className="result-score"><strong>{state.homeScore}<span>:</span>{state.awayScore}</strong><small>{config.practice ? `${formatClock(state.elapsed)} 플레이` : state.homeScore > state.awayScore ? '홈 코트를 지켰습니다.' : '다음 도전을 준비하세요.'}</small></div><div><OriginalImage src={`./assets/${config.away.logo}.svg`} alt={config.away.name} /><span>{config.away.city}</span><strong>{config.away.name}</strong></div></div>
      <div className="box-score"><div className="box-score-header"><span>{config.home.short}</span><span>팀 기록</span><span>{config.away.short}</span></div>{[
        [fg(state.homeStats.made, state.homeStats.attempts), '야투 성공률', fg(state.awayStats.made, state.awayStats.attempts)],
        [`${state.homeStats.made} / ${state.homeStats.attempts}`, '성공 / 시도', `${state.awayStats.made} / ${state.awayStats.attempts}`],
        [state.homeStats.rebounds, '리바운드', state.awayStats.rebounds], [state.homeStats.assists, '어시스트', state.awayStats.assists], [state.homeStats.steals, '스틸', state.awayStats.steals],
      ].map(([home, label, away]) => <div key={String(label)}><strong>{home}</strong><span>{label}</span><strong>{away}</strong></div>)}</div>
      {!config.practice && reward && <div className="match-rewards"><span><Coins size={20} /> <strong>+{reward.credits}</strong> 코인 획득</span><span><Trophy size={20} /> <strong>+{reward.xp}</strong> 선수 경험치</span><small><Check size={14} /> 진행 상황 저장됨</small></div>}
      <div className="result-buttons"><button className="button secondary" onClick={onExit}><ArrowLeft size={17} /> 경기 허브</button><button className="button primary" onClick={onReplay}>{config.mode === 'season' ? '시즌으로 돌아가기' : '한 경기 더'} <ArrowUpRight size={19} /></button></div>
    </Modal>}
  </div>;
}
