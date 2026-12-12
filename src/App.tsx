import { useCallback, useEffect, useRef, useState } from 'react';
import { GameModals } from './components/GameModals';
import { HudOverlay } from './components/HudOverlay';
import { PondGameEngine } from './game/engine';
import type { HudSnapshot, UpgradeId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE_MENU',
  score: 0,
  bestScore: 0,
  bestWave: 1,
  wave: 1,
  waveProgress: 0,
  waveGoal: 11,
  hp: 3,
  maxHp: 3,
  combo: 0,
  comboTimerRatio: 0,
  fever: 0,
  feverActive: false,
  feverRemaining: 0,
  dashReadyRatio: 1,
  dashCooldownRemaining: 0,
  isMuted: false,
  roundSummary: null,
  gameOver: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PondGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new PondGameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => engineRef.current?.startNewGame(), []);
  const handleTogglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleReturnTitle = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleChooseUpgrade = useCallback(
    (id: UpgradeId) => engineRef.current?.chooseUpgrade(id),
    []
  );
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleTouchDash = useCallback(() => engineRef.current?.triggerTouchDash(), []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#09291B]">
      {/* Isolated canvas layer so React UI updates never re-render or recreate the loop */}
      <canvas
        ref={canvasRef}
        aria-label="Sân chơi ao sen Ếch Cốm"
        className={`block w-full h-full ${
          hud.state === 'PLAYING' ? 'cursor-none' : 'cursor-default'
        }`}
      />

      {hud.state === 'PLAYING' && (
        <HudOverlay
          hud={hud}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onTouchDash={handleTouchDash}
        />
      )}

      <GameModals
        hud={hud}
        onStart={handleStart}
        onResume={handleTogglePause}
        onReturnTitle={handleReturnTitle}
        onChooseUpgrade={handleChooseUpgrade}
        onToggleMute={handleToggleMute}
      />
    </main>
  );
}
