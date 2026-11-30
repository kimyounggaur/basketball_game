import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ArrowClockwise, Basketball } from '@phosphor-icons/react';
import { BasketballScene } from '../game/Scene';
import type { GameConfig, Simulation, Snapshot } from '../game/Simulation';
import type { Settings } from '../data';

export interface GameHandle {
  start(config: GameConfig): void; preview(config: GameConfig): void; pause(): void; resume(): void;
  finish(): void; action(code: string, down: boolean): void; move(x: number, z: number): void;
  snapshot(): Snapshot | undefined;
}
interface Props { config: GameConfig; settings: Settings; onSnapshot: (s: Snapshot) => void; onCameraToggle: () => void; onReady: (ready: boolean) => void; }

export const GameCanvas = memo(forwardRef<GameHandle, Props>(function GameCanvas({ config, settings, onSnapshot, onCameraToggle, onReady }, ref) {
  const container = useRef<HTMLDivElement>(null), engine = useRef<BasketballScene | null>(null);
  const callbacks = useRef({ onSnapshot, onCameraToggle, onReady }); callbacks.current = { onSnapshot, onCameraToggle, onReady };
  const latest = useRef({ config, settings }); latest.current = { config, settings };
  const recovery = useRef<Simulation | null>(null);
  const [error, setError] = useState(''); const [attempt, setAttempt] = useState(0);
  useImperativeHandle(ref, () => ({
    start: c => engine.current?.configure(c, true), preview: c => engine.current?.configure(c),
    pause: () => engine.current?.pause(), resume: () => engine.current?.resume(), finish: () => engine.current?.finish(),
    action: (code, down) => engine.current?.action(code, down), move: (x, z) => engine.current?.move(x, z), snapshot: () => engine.current?.simulation.snapshot(),
  }), []);
  useEffect(() => {
    if (!container.current) return;
    let disposed = false;
    callbacks.current.onReady(false);
    try {
      engine.current = new BasketballScene(container.current, recovery.current?.config || latest.current.config, latest.current.settings, s => callbacks.current.onSnapshot(s), () => callbacks.current.onCameraToggle(), message => {
        if (disposed) return;
        setError(message); callbacks.current.onReady(!message);
      });
      if (recovery.current) {
        engine.current.simulation = recovery.current;
        callbacks.current.onSnapshot(recovery.current.snapshot()); recovery.current = null;
      }
      document.fonts.ready.then(() => { if (!disposed) callbacks.current.onReady(true); });
    } catch (e) { console.error(e); container.current.replaceChildren(); setError('브라우저에서 3D 코트를 시작하지 못했습니다. 하드웨어 가속을 켠 뒤 다시 시도해 주세요.'); }
    return () => { disposed = true; engine.current?.dispose(); engine.current = null; };
  }, [attempt]);
  useEffect(() => { if (engine.current?.simulation.status === 'preview') engine.current.configure(config); }, [config]);
  useEffect(() => { engine.current?.applySettings(settings); }, [settings]);

  return <div className="canvas-host">
    <div className="canvas-surface" ref={container} />
    {error && <div className="graphics-error" role="alert"><Basketball size={38} /><h3>다시 코트로 돌아가 볼까요?</h3><p>{error}</p><button className="button primary" onClick={() => { recovery.current = engine.current?.simulation || null; setError(''); setAttempt(a => a + 1); }}><ArrowClockwise size={18} /> 코트 다시 불러오기</button></div>}
  </div>;
}));
