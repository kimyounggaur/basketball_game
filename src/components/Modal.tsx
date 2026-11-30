import { useEffect, useRef, type ReactNode } from 'react';
import { X, ArrowUpRight, SpeakerHigh, SpeakerSlash, GameController, Keyboard, Target } from '@phosphor-icons/react';
import type { Settings } from '../data';

export function Modal({ title, eyebrow, children, onClose, className = '' }: { title: string; eyebrow?: string; children: ReactNode; onClose: () => void; className?: string }) {
  const dialog = useRef<HTMLDivElement>(null); const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = dialog.current;
    node?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeRef.current(); }
      if (e.key === 'Tab' && node) {
        const items = [...node.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]')];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || document.activeElement === node)) { e.preventDefault(); first?.focus(); }
      }
    };
    node?.addEventListener('keydown', handler);
    return () => { node?.removeEventListener('keydown', handler); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  return <div className={`modal-backdrop ${className}`} onClick={onClose}>
    <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={dialog} tabIndex={-1} onClick={e => e.stopPropagation()}>
      <header className="modal-header"><div>{eyebrow && <span className="eyebrow text-accent">{eyebrow}</span>}<h2>{title}</h2></div><button className="icon-button close-button" aria-label="대화 상자 닫기" onClick={onClose}><X size={21} /></button></header>
      {children}
    </div>
  </div>;
}

export function SettingsDialog({ settings, onChange, onClose }: { settings: Settings; onChange: (settings: Settings) => void; onClose: () => void }) {
  return <Modal title="나만의 경기를 설정하세요." eyebrow="설정" onClose={onClose} className="settings-dialog">
    <p className="modal-intro">경기 환경을 취향에 맞게 조정하세요. 설정은 자동으로 저장됩니다.</p>
    <div className="setting-row"><div className="setting-info">{settings.sound ? <SpeakerHigh size={22} /> : <SpeakerSlash size={22} />}<div><strong>경기 소리</strong><span>드리블, 그물망, 관중의 함성까지 생생하게.</span></div></div><button className={`toggle ${settings.sound ? 'on' : ''}`} role="switch" aria-checked={settings.sound} aria-label="경기 소리" onClick={() => onChange({ ...settings, sound: !settings.sound })}><span /></button></div>
    <div className="setting-row"><label htmlFor="volume"><strong>전체 음량</strong><span>{Math.round(settings.volume * 100)}%</span></label><input id="volume" aria-label="전체 음량" type="range" min="0" max="100" value={Math.round(settings.volume * 100)} onChange={e => onChange({ ...settings, volume: Number(e.target.value) / 100 })} /></div>
    <div className="setting-row"><div><strong>화면 시점</strong><span>경기 중 C 키로 바꿀 수 있습니다.</span></div><select aria-label="화면 시점" value={settings.camera} onChange={e => onChange({ ...settings, camera: e.target.value as Settings['camera'] })}><option value="broadcast">중계석</option><option value="courtside">코트사이드</option></select></div>
    <div className="setting-row"><div><strong>그래픽 품질</strong><span>균형 모드는 그래픽 자원을 적게 사용합니다.</span></div><select aria-label="그래픽 품질" value={settings.quality} onChange={e => onChange({ ...settings, quality: e.target.value as Settings['quality'] })}><option value="high">높음</option><option value="balanced">균형</option></select></div>
    <div className="setting-row"><div className="setting-info"><Target size={23} /><div><strong>슛 타이밍 보조</strong><span>완벽한 릴리스 판정 구간을 넓혀 줍니다.</span></div></div><button className={`toggle ${settings.shotAssist ? 'on' : ''}`} role="switch" aria-checked={settings.shotAssist} aria-label="슛 타이밍 보조" onClick={() => onChange({ ...settings, shotAssist: !settings.shotAssist })}><span /></button></div>
    <button className="button primary modal-done" onClick={onClose}>설정 완료 <ArrowUpRight size={18} /></button>
  </Modal>;
}

export const Key = ({ children, wide = false }: { children: ReactNode; wide?: boolean }) => <kbd className={wide ? 'wide' : ''}>{children}</kbd>;

export function ControlsDialog({ onClose }: { onClose: () => void }) {
  const controls = [
    ['W A S D', '선수 움직이기', '방향키도 사용할 수 있습니다. 화면에 보이는 방향으로 이동합니다.'],
    ['SPACE', '누르고, 타이밍을 맞춰 슛', '길게 눌러 게이지를 채운 뒤 초록 구간에서 놓으세요. 골대 가까이에서는 덩크를 시도할 수 있습니다.'],
    ['E', '동료에게 패스', '비어 있는 동료에게 패스하면 공을 받은 선수로 조작이 바뀝니다.'],
    ['Q', '조작 선수 바꾸기', '공 근처의 동료로 바뀝니다. 1~5 키로 특정 선수를 직접 고를 수도 있습니다.'],
    ['F', '스틸 시도', '공을 가진 상대에게 가까이 다가가 시도하세요. 수비할 때는 SPACE 키로 점프해 슛을 견제합니다.'],
    ['SHIFT', '전력 질주', '이동 중 Shift 키를 계속 눌러 질주합니다. 스태미나가 소모되니 주의하세요.'],
  ];
  return <Modal title="기본기부터 익혀 보세요." eyebrow="조작법과 기본기" onClose={onClose} className="controls-dialog">
    <div className="controls-intro"><div className="control-illustration"><GameController size={42} weight="light" /></div><p><strong>홈 팀</strong>을 조작합니다. 발밑의 고리가 현재 조작 중인 선수를 표시합니다. 빈 공간을 찾고 패스를 주고받으며 득점해 보세요.</p></div>
    <div className="controls-grid">{controls.map(([key, title, text]) => <div className="control-row" key={key}><Key wide={key.length > 1}>{key}</Key><div><strong>{title}</strong><p>{text}</p></div></div>)}</div>
    <div className="controls-bottom"><span><Key>ESC</Key> 일시 정지</span><span><Key>C</Key> 시점</span><span><Keyboard size={17} /> 모바일에서는 화면 터치 조작</span></div>
    <button className="button primary modal-done" onClick={onClose}>준비 완료 <ArrowUpRight size={18} /></button>
  </Modal>;
}
