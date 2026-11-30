import OriginalImage from '../OriginalImage.tsx';
import { useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Basketball, CaretDown, CaretRight, Check, Coins, Crown, GearSix, GlobeHemisphereWest, Lightning, LockKey, MapPin, PencilSimple, Play, Plus, Question, SpeakerHigh, SpeakerSlash, Trophy } from '@phosphor-icons/react';
import { CARD_PLAYERS, MODES, TEAMS, teamById, type Career, type Difficulty, type Mode, type SaveData, type Team, type Venue } from '../data';
import { Key, Modal } from './Modal';

const archetypeName = (id: Career['archetype']) => id === 'Playmaker' ? '경기 지휘자' : id === 'Sharpshooter' ? '장거리 슈터' : '돌파 전문가';

export function Header({ mode, onMode, save, onSettings, onProfile, onCollection }: { mode: Mode; onMode: (mode: Mode) => void; save: SaveData; onSettings: () => void; onProfile: () => void; onCollection: () => void }) {
  return <header className="site-header">
    <button className="brand" onClick={() => onMode('play')} aria-label="코트 연대기 첫 화면"><span className="brand-mark"><Basketball size={28} weight="light" /></span><span className="wordmark">코트 연대기<span>제1권</span></span></button>
    <nav aria-label="경기 모드">{MODES.map(item => <button key={item.id} className={mode === item.id ? 'active' : ''} aria-current={mode === item.id ? 'page' : undefined} onClick={() => onMode(item.id)}>{item.label}</button>)}</nav>
    <div className="header-right"><button className="credit-balance" onClick={onCollection} aria-label={`보유 코인 ${save.credits}개. 선수 명부 열기.`}><Coins size={20} /><strong>{save.credits.toLocaleString()}</strong><span>코인</span></button><span className="header-divider" /><button className="icon-button settings-button" onClick={onSettings} aria-label="설정 열기" title="설정"><GearSix size={20} /></button><button className="profile-avatar" aria-label="선수 프로필 편집" title={save.career.name} onClick={onProfile}>{save.career.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}</button></div>
  </header>;
}

export function HeroOverlay({ mode, home, venue, ready, onControls }: { mode: Mode; home: Team; venue: Venue; ready: boolean; onControls: () => void }) {
  const info = MODES.find(item => item.id === mode)!;
  return <>
    {!ready && <div className="court-loading"><div className="loading-court-lines" /><span>코트를 준비하고 있습니다</span><i /></div>}
    <div className="hero-scrim" />
    <div className="hero-copy"><div className="hero-eyebrow"><span className="live-dot" />{mode === 'play' ? '빠른 경기' : info.label.toUpperCase()}<i />{mode === 'career' || mode === 'team' ? '3대3 농구' : mode === 'w' ? '북부 리그 친선 경기' : mode === 'season' ? '동네 농구 리그' : '남부 리그 친선 경기'}</div><span className="hero-kicker">{info.kicker}</span><h2>{info.hero[0]}<br /><span>{info.hero[1]}</span></h2><p>{info.subtitle}</p><button className="hero-help" onClick={onControls}><Play size={11} weight="fill" /> 조작법 배우기 <ArrowUpRight size={13} /></button></div>
    <div className="arena-cam"><span className="camera-corner top-left" /><span className="camera-corner bottom-right" /><span>경기장 화면</span><strong>01</strong></div>
    <div className="hero-venue"><div className="venue-icon"><MapPin size={19} weight="light" /></div><div><strong>{venue === 'park' ? '나루터 계단' : home.arena.toUpperCase()}</strong><span>{venue === 'park' ? '북쪽 부두' : `${home.city} · ${home.name}의 홈 코트`}</span></div><span className="venue-live"><i /> 실시간 3D 미리 보기</span></div>
    <span className="hero-bottom-line" />
  </>;
}

interface SetupProps {
  mode: Mode; home: Team; away: Team; difficulty: Difficulty; quarterSeconds: number; venue: Venue; ready: boolean; save: SaveData;
  onHome: () => void; onAway: () => void; onDifficulty: (d: Difficulty) => void; onLength: (n: number) => void; onVenue: (v: Venue) => void;
  onStart: () => void; onPractice: () => void; onCareer: () => void; onCollection: () => void; onSeason: () => void; onNewSeason: () => void;
}
export function MatchSetup({ mode, home, away, difficulty, quarterSeconds, venue, ready, save, onHome, onAway, onDifficulty, onLength, onVenue, onStart, onPractice, onCareer, onCollection, onSeason, onNewSeason }: SetupProps) {
  const played = save.season.games.filter(g => g.won !== undefined), completed = played.length === save.season.games.length;
  const street = mode === 'career' || mode === 'team';
  return <aside className="match-setup">
    <div className="setup-heading"><div><span className="eyebrow">{mode === 'season' ? '우승을 향한 여정' : mode === 'career' ? '나의 다음 도전' : mode === 'team' ? '코트의 주인공' : mode === 'w' ? '북부 리그 친선 경기' : '빠른 경기'}</span><h3>{mode === 'season' ? '나의 구단' : mode === 'career' ? '나의 이름을 새기세요' : mode === 'team' ? '꿈의 라인업' : '대진을 정하세요'}</h3></div><Basketball size={24} weight="light" /></div>
    {(mode === 'career' || mode === 'team' || mode === 'season') && <button className="mode-context" onClick={mode === 'career' ? onCareer : mode === 'team' ? onCollection : onSeason}><div>{mode === 'career' ? <><strong>{save.career.name}</strong><span>{archetypeName(save.career.archetype)} · {1 + Math.floor(save.career.xp / 500)}레벨</span></> : mode === 'team' ? <><strong>{CARD_PLAYERS.find(p => p.id === save.captain)?.name}</strong><span>선수 {save.owned.length}명 보유 · 라인업 편집</span></> : <><strong>{played.filter(g => g.won).length}승 — {played.filter(g => !g.won).length}패</strong><span>{completed ? '시즌 종료 · 결과 보기' : `6경기 중 ${played.length + 1}번째 · 일정 보기`}</span></>}</div>{mode === 'career' ? <PencilSimple size={17} /> : <ArrowUpRight size={18} />}</button>}
    <div className="matchup-teams">
      <button className="matchup-team" onClick={onHome} aria-label={`홈 팀 선택, 현재 ${home.city} ${home.name}`} disabled={mode === 'season' && played.length > 0}><span className="team-side">홈 <b>나</b></span><div className="team-logo-wrap" style={{ '--team-color': home.color } as CSSProperties}><OriginalImage src={`./assets/${home.logo}.svg`} alt={home.name} /></div><small>{home.city}</small><strong>{home.name} {!(mode === 'season' && played.length > 0) && <CaretDown size={12} />}</strong><span className="team-rating"><b>{home.rating}</b> 종합</span></button>
      <div className="versus"><span />대결<span /></div>
      <button className="matchup-team" onClick={onAway} aria-label={`원정 팀 선택, 현재 ${away.city} ${away.name}`} disabled={mode === 'season'}><span className="team-side">원정 <span>인공지능</span></span><div className="team-logo-wrap" style={{ '--team-color': away.color } as CSSProperties}><OriginalImage src={`./assets/${away.logo}.svg`} alt={away.name} /></div><small>{away.city}</small><strong>{away.name} {mode !== 'season' && <CaretDown size={12} />}</strong><span className="team-rating"><b>{away.rating}</b> 종합</span></button>
    </div>
    <div className="match-options"><label><span>난이도</span><div className="select-wrap"><select aria-label="난이도" value={difficulty} onChange={e => onDifficulty(e.target.value as Difficulty)}><option value="rookie">새내기</option><option value="pro">숙련자</option><option value="allstar">최고 수준</option></select><CaretDown size={12} /></div></label><label><span>{street ? '경기 방식' : '쿼터 시간'}</span><div className="select-wrap">{street ? <span className="static-option">21점 선취</span> : <><select aria-label="쿼터 시간" value={quarterSeconds} onChange={e => onLength(Number(e.target.value))}><option value="60">1분</option><option value="120">2분</option><option value="180">3분</option></select><CaretDown size={12} /></>}</div></label></div>
    <div className="venue-option"><MapPin size={16} /><select value={venue} aria-label="경기장" onChange={e => onVenue(e.target.value as Venue)} disabled={mode === 'career'}><option value="arena">{home.arena}</option><option value="park">나루터 계단 · 도심 코트</option></select><CaretDown size={12} /></div>
    <button className="button primary tip-off" onClick={mode === 'season' && completed ? onNewSeason : onStart} disabled={!ready}><span>{!ready ? '코트 준비 중' : mode === 'season' && completed ? '새 시즌' : mode === 'career' ? '거리로 나가기' : mode === 'team' ? '코트 입장' : '경기 시작'}</span><ArrowUpRight size={23} /></button>
    <button className="shootaround-link" onClick={onPractice} disabled={!ready}><span>가볍게 몸을 풀고 싶다면</span> 자유 슛 연습 <ArrowRight size={13} /></button>
    <div className="setup-status"><i /><span>혼자 플레이</span><b>•</b><span>{street ? '3대3' : '5대5'}</span><b>•</b><span>{street ? '2점차 승리' : '4쿼터'}</span></div>
  </aside>;
}

export function ModeCards({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  return <section className="mode-section"><div className="section-heading"><h3>또 다른 방식으로 즐기는 농구.</h3><span>나에게 맞는 모드 찾기 <ArrowDown size={13} /></span></div><div className="mode-grid">{MODES.filter(m => m.id !== 'play').map((item, index) => <button key={item.id} className={`mode-card mode-${item.id} ${mode === item.id ? 'selected' : ''}`} onClick={() => onMode(item.id)} style={{ '--index': index } as CSSProperties}>
    <div className="mode-card-text"><span className="mode-label">{item.label}</span><h4>{item.title}</h4><span className="mode-tagline">{item.id === 'career' ? '위대함을 향한 나의 길' : item.id === 'team' ? '수집하고, 겨루고, 성장하기' : item.id === 'season' ? '나만의 왕조 세우기' : '경기의 판도 바꾸기'}</span></div>
    <OriginalImage className="mode-portrait" src={`./assets/${item.image}.svg`} alt="" /><span className="mode-image-fade" /><ArrowUpRight className="mode-arrow" size={18} />
  </button>)}</div></section>;
}

export function Footer({ sound, onSound, onControls, saved }: { sound: boolean; onSound: () => void; onControls: () => void; saved: boolean }) {
  return <footer className="site-footer"><div className="footer-controls"><span><Key wide>ENTER</Key> 선택</span><span><Key wide>ESC</Key> 뒤로</span><button onClick={onControls}><Question size={16} /> 조작법과 팁</button></div><div className="footer-status"><span><i />{saved ? '이 브라우저에 진행 상황 저장됨' : '현재 세션에만 저장'}</span><button aria-label={sound ? '소리 끄기' : '소리 켜기'} onClick={onSound}>{sound ? <SpeakerHigh size={17} /> : <SpeakerSlash size={17} />}</button><span className="build-label">코트01 / 1.0</span></div></footer>;
}

export function TeamPicker({ selected, other, league, side, onSelect, onClose }: { selected: Team; other: Team; league: 'south' | 'north'; side: string; onSelect: (id: string) => void; onClose: () => void }) {
  return <Modal title="나의 팀을 선택하세요." eyebrow={side === 'home' ? '홈 팀 선택' : '원정 팀 선택'} onClose={onClose} className="teams-dialog"><p className="modal-intro">팀의 색을 고르고 코트에서 실력을 보여 주세요.</p><div className="team-picker-grid">{TEAMS.filter(t => t.league === league).map(team => <button key={team.id} className={`team-pick ${selected.id === team.id ? 'selected' : ''}`} onClick={() => onSelect(team.id)} aria-label={`${team.city} ${team.name} 선택`} style={{ '--team-color': team.color } as CSSProperties}><span className="pick-rating">{team.rating}<small>종합</small></span>{selected.id === team.id && <Check className="pick-check" size={18} />}<OriginalImage src={`./assets/${team.logo}.svg`} alt="" /><span>{team.city}</span><strong>{team.name}</strong><small className="pick-arena">{other.id === team.id ? '홈·원정 팀 맞바꾸기' : team.arena}</small></button>)}</div></Modal>;
}

export function CareerDialog({ career, onSave, onClose }: { career: Career; onSave: (career: Career) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(career); const [error, setError] = useState(''); const level = 1 + Math.floor(career.xp / 500);
  return <Modal title="나의 이야기를 써 보세요." eyebrow="내 선수" onClose={onClose} className="career-dialog">
    <div className="career-summary"><div className="jersey-preview"><span>코트 연대기</span><strong>{draft.number}</strong><small>{draft.name.slice(-2)}</small></div><div><span className="eyebrow">{level}레벨 · {level < 4 ? '떠오르는 신예' : level < 10 ? '동네 단골 선수' : '지역의 전설'}</span><h3>{career.name}</h3><div className="career-xp"><i style={{ transform: `scaleX(${career.xp % 500 / 500})` }} /></div><small>{career.xp % 500} / 500 경험치 · 다음 레벨 {level + 1}</small></div></div>
    <div className="career-stats"><div><strong>{career.games}</strong><span>경기 수</span></div><div><strong>{career.wins}</strong><span>승리</span></div><div><strong>{career.points}</strong><span>득점</span></div><div><strong>{career.best}</strong><span>최다 득점</span></div></div>
    <form onSubmit={e => { e.preventDefault(); if (draft.name.trim().length < 2) { setError('선수 이름을 두 글자 이상 입력해 주세요.'); return; } onSave({ ...draft, name: draft.name.trim() }); }}><div className="profile-form"><label>선수 이름<input value={draft.name} maxLength={20} onChange={e => { setDraft({ ...draft, name: e.target.value }); setError(''); }} placeholder="선수 이름 입력" autoComplete="off" /></label><label>등번호<input type="number" min="0" max="99" value={draft.number} onChange={e => setDraft({ ...draft, number: Math.max(0, Math.min(99, Number(e.target.value))) })} /></label></div><label className="field-label">플레이 유형</label><div className="archetype-options">{(['Playmaker', 'Sharpshooter', 'Slasher'] as const).map(archetype => <button type="button" className={draft.archetype === archetype ? 'selected' : ''} key={archetype} onClick={() => setDraft({ ...draft, archetype })}>{archetype === 'Playmaker' ? <GlobeHemisphereWest size={24} /> : archetype === 'Sharpshooter' ? <Basketball size={24} /> : <Lightning size={24} />}<strong>{archetypeName(archetype)}</strong><small>{archetype === 'Playmaker' ? '더 빠른 패스와 정확한 어시스트' : archetype === 'Sharpshooter' ? '더 긴 사거리와 높은 득점력' : '돌파하고 마무리하는 공격'}</small></button>)}</div>{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary modal-done" type="submit">내 선수 저장 <Check size={18} /></button></form>
  </Modal>;
}

export function CollectionDialog({ save, onBuy, onCaptain, onClose }: { save: SaveData; onBuy: (id: string) => void; onCaptain: (id: string) => void; onClose: () => void }) {
  return <Modal title="최고의 선수를 한자리에." eyebrow="선수 명부" onClose={onClose} className="collection-dialog"><div className="collection-intro"><p>주장이 라인업을 이끕니다. 경기에서 승리해 코인을 모으고 최고의 선수를 영입하세요.</p><span><Coins size={21} /> {save.credits.toLocaleString()} <small>코인</small></span></div><div className="collection-grid">{CARD_PLAYERS.map(player => {
    const owned = save.owned.includes(player.id), captain = save.captain === player.id;
    return <div className={`collection-player ${captain ? 'is-captain' : ''}`} key={player.id} style={{ '--card-color': player.color } as CSSProperties}><div className="collectible-art"><div className="card-rating"><strong>{player.rating}</strong><span>{player.position}</span></div><OriginalImage src={`./assets/${player.id}.svg`} alt={player.name} /><span className="card-season">코트01 / 시작의 선수들</span><div className="card-player-name"><span>{player.name.slice(0, 1)}</span><strong>{player.name.slice(1)}</strong></div>{captain && <span className="captain-badge"><Crown size={13} weight="fill" /> 주장</span>}</div><button className={`button ${captain ? 'captain-selected' : owned ? 'secondary' : 'primary'}`} disabled={captain || (!owned && save.credits < player.cost)} onClick={() => owned ? onCaptain(player.id) : onBuy(player.id)}>{captain ? <><Check size={15} /> 현재 주장</> : owned ? <>주장으로 지정 <Crown size={14} /></> : <>{save.credits < player.cost ? <LockKey size={14} /> : <Plus size={14} />} {player.cost.toLocaleString()} 코인</>}</button>{!owned && save.credits < player.cost && <small className="credits-needed">{player.cost - save.credits} 코인이 더 필요합니다</small>}</div>;
  })}</div><p className="collection-note"><Trophy size={16} /> 승리하면 코인 350개, 경기를 끝까지 완료하면 150개를 받습니다. 실제 결제는 필요 없습니다.</p></Modal>;
}

export function SeasonDialog({ save, onSimulate, onNewSeason, onClose }: { save: SaveData; onSimulate: () => void; onNewSeason: () => void; onClose: () => void }) {
  const home = teamById(save.season.teamId), played = save.season.games.filter(g => g.won !== undefined), wins = played.filter(g => g.won).length;
  const completed = played.length === save.season.games.length;
  return <Modal title="나만의 왕조를 세우세요." eyebrow="남부 리그 · 1번째 시즌" onClose={onClose} className="season-dialog"><div className="season-summary"><OriginalImage src={`./assets/${home.logo}.svg`} alt={home.name} /><div><span>{home.city.toUpperCase()}</span><h3>{home.name.toUpperCase()}</h3><p>{wins}승 — {played.length - wins}패 <i /> {save.season.championships} 우승</p></div><Trophy size={40} weight="light" /></div><p className="modal-intro">여섯 경기, 하나의 구단. 네 경기 이상 이기면 우승합니다.</p><div className="season-schedule">{save.season.games.map((game, index) => { const opponent = teamById(game.opponent); return <div className={`schedule-game ${index === played.length ? 'next-game' : ''}`} key={index}><span className="game-round">{String(index + 1).padStart(2, '0')}</span><OriginalImage src={`./assets/${opponent.logo}.svg`} alt="" /><div><strong>{opponent.city} {opponent.name}</strong><span>{game.won !== undefined ? '종료' : index === played.length ? '다음 경기 · 홈' : '홈'}</span></div>{game.won !== undefined ? <><span className="schedule-score">{game.homeScore} — {game.awayScore}</span><b className={game.won ? 'won' : 'lost'}>{game.won ? '승' : '패'}</b></> : index === played.length ? <ArrowRight size={19} /> : <span className="schedule-pending">—</span>}</div>; })}</div>
    {completed && <div className="season-finish"><Trophy size={26} /><div><strong>{wins >= 4 ? '우승의 시즌.' : '다음 도전의 밑거름.'}</strong><p>{wins >= 4 ? '값진 우승입니다. 여기서 새로운 왕조가 시작됩니다.' : '매 시즌은 새로운 이야기를 쓸 기회입니다.'}</p></div></div>}
    <div className="season-buttons">{completed ? <button className="button primary" onClick={onNewSeason}>다음 시즌 시작 <ArrowUpRight size={18} /></button> : <><button className="button secondary" onClick={onSimulate}>다음 경기 자동 진행 <CaretRight size={18} /></button><button className="button primary" onClick={onClose}>직접 경기하기 <ArrowUpRight size={18} /></button></>}</div><p className="season-note">자동 진행한 경기도 시즌 결과에 반영됩니다. 직접 플레이하면 더 많은 보상을 받습니다.</p>
  </Modal>;
}
