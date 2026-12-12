import type { HudSnapshot } from '../game/types';
import {
  BookIcon,
  DashHopIcon,
  LotusHeartIcon,
  PauseIcon,
  SoundIcon,
} from './Icons';

interface HudOverlayProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onTouchDash: () => void;
}

const formatNumber = (n: number) => n.toLocaleString('vi-VN');

export function HudOverlay({
  hud,
  onTogglePause,
  onToggleMute,
  onOpenGuide,
  onTouchDash,
}: HudOverlayProps) {
  const dashReady = hud.dashReadyRatio >= 0.999;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top perimeter cluster */}
      <div className="flex items-start justify-between gap-3">
        {/* Hearts + Fever gauge */}
        <div className="bg-[#072617]/90 border-2 border-[#04170E] rounded-xl px-3.5 py-2.5 shadow-[0_3px_0_#04170E] min-w-[152px] sm:min-w-[186px]">
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-0.5"
              aria-label={`Máu hiện tại ${hud.hp} trên ${hud.maxHp}`}
            >
              {Array.from({ length: hud.maxHp }).map((_, idx) => (
                <LotusHeartIcon
                  key={idx}
                  filled={idx < hud.hp}
                  className="w-5 h-5 sm:w-6 sm:h-6"
                />
              ))}
            </div>
            <span className="text-xs font-bold tabular-nums text-[#D1FAE5]">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          <div className="mt-2">
            <div className="flex items-center justify-between text-[11px] font-semibold leading-none mb-1">
              <span className={hud.feverActive ? 'text-[#FDE047]' : 'text-[#A7F3D0]'}>
                {hud.feverActive ? 'Bùng nổ vàng' : 'Nộ Ếch Vàng'}
              </span>
              <span className="tabular-nums text-[#ECFDF5]">
                {hud.feverActive ? `${hud.feverRemaining.toFixed(1)}s` : `${hud.fever}%`}
              </span>
            </div>
            <div className="h-2 w-full rounded-sm bg-[#041A10] overflow-hidden border border-[#145335]">
              <div
                className={`h-full origin-left transition-transform duration-100 ${
                  hud.feverActive ? 'bg-[#FACC15]' : 'bg-[#F59E0B]'
                }`}
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.fever / 100))})` }}
              />
            </div>
          </div>
        </div>

        {/* Center live score, wave counter, and Boss Health Bar */}
        <div className="flex flex-col items-center text-center pt-0.5 max-w-[340px] sm:max-w-[420px]">
          <div
            className="font-[var(--font-display)] text-3xl sm:text-5xl font-extrabold leading-none tracking-tight tabular-nums text-[#FEFCE8]"
            style={{
              textShadow: '0 3px 0 #051B10, 0 0 10px rgba(5, 27, 16, 0.72)',
            }}
          >
            {formatNumber(hud.score)}
          </div>
          <div
            className="mt-1 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#ECFDF5] tabular-nums whitespace-nowrap"
            style={{ textShadow: '0 2px 0 #051B10' }}
          >
            <span>Màn {hud.wave}</span>
            <span aria-hidden="true">·</span>
            <span>
              {hud.boss
                ? `Boss ${hud.boss.hp}/${hud.boss.maxHp} HP`
                : `${hud.waveProgress}/${hud.waveGoal} mồi`}
            </span>
          </div>

          {hud.boss && (
            <div className="mt-2 w-56 sm:w-72 bg-[#2B0808]/90 border-2 border-[#062013] rounded-xl px-3 py-1.5 shadow-[0_3px_0_#062013]">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-extrabold">
                <span className="text-[#FEE2E2] truncate">{hud.boss.name}</span>
                <span className="text-[#FDE047] tabular-nums whitespace-nowrap shrink-0">
                  {hud.boss.stunned
                    ? 'CHOÁNG x2!'
                    : `${hud.boss.hp}/${hud.boss.maxHp}`}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full rounded-sm bg-[#160404] overflow-hidden border border-[#7F1D1D]">
                <div
                  className={`h-full w-full origin-left transition-transform duration-150 ${
                    hud.boss.stunned ? 'bg-[#FACC15]' : 'bg-[#EF4444]'
                  }`}
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.boss.hp / hud.boss.maxHp))})`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.combo >= 2 && (
            <div className="mt-1.5 flex flex-col items-center">
              <span
                className="font-[var(--font-display)] text-sm sm:text-base font-extrabold text-[#FDE047] tabular-nums whitespace-nowrap"
                style={{ textShadow: '0 2px 0 #422006' }}
              >
                Chuỗi ×{hud.combo}
              </span>
              <div className="mt-0.5 h-1 w-20 rounded-sm bg-[#051B10]/85 overflow-hidden">
                <div
                  className="h-full w-full origin-left bg-[#FDE047]"
                  style={{ transform: `scaleX(${hud.comboTimerRatio})` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Guidebook, Audio & Pause controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label="Mở sổ tay hướng dẫn"
            title="Sổ tay hướng dẫn"
            className="w-11 h-11 rounded-xl bg-[#072617]/90 border-2 border-[#04170E] shadow-[0_3px_0_#04170E] text-[#FEF3C7] hover:bg-[#0D3B24] active:translate-y-[2px] active:shadow-[0_1px_0_#04170E] transition-transform duration-100 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047]"
          >
            <BookIcon className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={hud.isMuted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            className="w-11 h-11 rounded-xl bg-[#072617]/90 border-2 border-[#04170E] shadow-[0_3px_0_#04170E] text-[#ECFDF5] hover:bg-[#0D3B24] active:translate-y-[2px] active:shadow-[0_1px_0_#04170E] transition-transform duration-100 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047]"
          >
            <SoundIcon muted={hud.isMuted} className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Tạm dừng trò chơi"
            title="Tạm dừng (Esc)"
            className="w-11 h-11 rounded-xl bg-[#072617]/90 border-2 border-[#04170E] shadow-[0_3px_0_#04170E] text-[#ECFDF5] hover:bg-[#0D3B24] active:translate-y-[2px] active:shadow-[0_1px_0_#04170E] transition-transform duration-100 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047]"
          >
            <PauseIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bottom perimeter strip */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="bg-[#072617]/90 border-2 border-[#04170E] rounded-xl px-3 py-2 shadow-[0_3px_0_#04170E] min-w-[144px]">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#D1FAE5] whitespace-nowrap">
                <DashHopIcon className="w-4 h-4 text-[#4ADE80]" />
                Nhảy vọt
              </span>
              <span
                className={`tabular-nums whitespace-nowrap ${
                  dashReady ? 'text-[#4ADE80]' : 'text-[#A7F3D0]/80'
                }`}
              >
                {dashReady ? 'Sẵn sàng' : `${hud.dashCooldownRemaining.toFixed(1)}s`}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-sm bg-[#041A10] overflow-hidden border border-[#145335]">
              <div
                className={`h-full w-full origin-left ${
                  dashReady ? 'bg-[#4ADE80]' : 'bg-[#34D399]/60'
                }`}
                style={{ transform: `scaleX(${hud.dashReadyRatio})` }}
              />
            </div>
          </div>

          {hud.hasShieldUpgrade && (
            <div className="bg-[#072617]/90 border-2 border-[#04170E] rounded-xl px-3 py-2 shadow-[0_3px_0_#04170E]">
              <div className="flex items-center gap-2 text-xs font-semibold whitespace-nowrap">
                <span className="text-[#A7F3D0]">Khiên lá sen</span>
                <span className="text-[#4ADE80] tabular-nums">
                  {hud.shieldReady
                    ? 'Đang bật'
                    : `${hud.shieldCooldownRemaining.toFixed(0)}s`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Touch-only dash button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onTouchDash();
          }}
          disabled={!dashReady}
          aria-label="Nhảy vọt né đòn"
          className={`hidden [@media(pointer:coarse)]:flex pointer-events-auto items-center gap-2 min-h-[54px] px-5 rounded-xl border-2 border-[#04170E] font-bold text-sm shadow-[0_4px_0_#04170E] active:translate-y-[2px] whitespace-nowrap ${
            dashReady
              ? 'bg-[#F59E0B] text-[#062013]'
              : 'bg-[#0A311E]/85 text-[#A7F3D0]/70'
          }`}
        >
          <DashHopIcon className="w-5 h-5" />
          Nhảy vọt
        </button>
      </div>
    </div>
  );
}
