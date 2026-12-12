import type { HudSnapshot, UpgradeId } from '../game/types';
import { RARITY_LABEL } from '../game/upgrades';
import { BookIcon, EchComTitleLockup, SoundIcon, UpgradeIcon } from './Icons';

interface GameModalsProps {
  hud: HudSnapshot;
  onStart: () => void;
  onResume: () => void;
  onReturnTitle: () => void;
  onChooseUpgrade: (id: UpgradeId) => void;
  onToggleMute: () => void;
  onOpenGuide: () => void;
}

const formatNumber = (n: number) => n.toLocaleString('vi-VN');

export function GameModals({
  hud,
  onStart,
  onResume,
  onReturnTitle,
  onChooseUpgrade,
  onToggleMute,
  onOpenGuide,
}: GameModalsProps) {
  if (hud.state === 'TITLE_MENU') {
    return (
      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#041B10]/84 via-[#062617]/45 to-transparent md:via-[#062617]/30"
          aria-hidden="true"
        />

        {/* Top-right sound & guidebook toggles */}
        <div className="relative z-10 flex justify-end gap-2.5 p-4 sm:p-6">
          <button
            type="button"
            onClick={onOpenGuide}
            className="pointer-events-auto h-11 px-4 rounded-xl bg-[#072617]/90 border-2 border-[#04170E] shadow-[0_3px_0_#04170E] text-[#FEF3C7] hover:bg-[#0D3B24] active:translate-y-[2px] active:shadow-[0_1px_0_#04170E] transition-transform duration-100 flex items-center gap-2 text-sm font-bold cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047]"
          >
            <BookIcon className="w-5 h-5" />
            Sổ tay
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="pointer-events-auto w-11 h-11 rounded-xl bg-[#072617]/90 border-2 border-[#04170E] shadow-[0_3px_0_#04170E] text-[#ECFDF5] hover:bg-[#0D3B24] active:translate-y-[2px] active:shadow-[0_1px_0_#04170E] transition-transform duration-100 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047]"
          >
            <SoundIcon muted={hud.isMuted} className="w-5 h-5" />
          </button>
        </div>

        {/* Title centerpiece over calm left negative space */}
        <div className="relative z-10 px-6 sm:px-12 lg:px-20 max-w-xl -mt-10 md:mt-0">
          <div className="animate-float-gentle">
            <EchComTitleLockup className="w-[280px] sm:w-[390px] lg:w-[440px] h-auto" />
          </div>
          <p className="mt-2 font-[var(--font-display)] text-xl sm:text-2xl font-bold text-[#ECFDF5] tracking-tight">
            Ao Sen Đại Náo
          </p>
          <p className="mt-2.5 text-sm sm:text-base text-[#D1FAE5]/95 leading-relaxed max-w-md text-balance">
            Bung lưỡi xiên chuỗi côn trùng, húc choáng bọ sừng và đại chiến Boss
            Càng Đỏ cùng Nữ Hoàng Vò Vẽ.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4 pointer-events-auto">
            <button
              type="button"
              onClick={onStart}
              className="font-[var(--font-display)] text-lg sm:text-xl font-extrabold px-8 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#062013] border-[3px] border-[#062013] shadow-[0_5px_0_#062013] active:translate-y-[3px] active:shadow-[0_2px_0_#062013] transition-transform duration-100 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FEF08A]"
            >
              Chơi ngay
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="font-[var(--font-display)] text-base sm:text-lg font-bold px-5 py-3.5 rounded-xl bg-[#0D3B24]/92 hover:bg-[#145335] text-[#FEF3C7] border-[2px] border-[#04170E] shadow-[0_4px_0_#04170E] active:translate-y-[2px] active:shadow-[0_2px_0_#04170E] transition-transform duration-100 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookIcon className="w-5 h-5" />
              Sổ tay hướng dẫn
            </button>
          </div>

          {hud.bestScore > 0 && (
            <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#FEF3C7] tabular-nums whitespace-nowrap">
              <span>Kỷ lục: {formatNumber(hud.bestScore)}</span>
              <span aria-hidden="true">·</span>
              <span>Màn {hud.bestWave}</span>
            </div>
          )}
        </div>

        {/* Single flat control-hint line */}
        <div className="relative z-10 px-6 sm:px-12 lg:px-20 pb-5 sm:pb-7">
          <p className="text-xs sm:text-sm font-medium text-[#D1FAE5]/90 leading-relaxed">
            WASD / Mũi tên di chuyển · Chuột trái / Cách bung lưỡi · Shift / Chuột phải nhảy vọt · Esc tạm dừng
          </p>
        </div>
      </div>
    );
  }

  if (hud.state === 'PAUSED') {
    return (
      <div className="fixed inset-0 z-30 bg-[#04180E]/68 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="animate-modal-pop w-full max-w-sm rounded-2xl bg-[#F6FAF7] text-[#082417] border-[3px] border-[#062013] shadow-[0_8px_0_#062013] p-6 sm:p-7"
        >
          <h2
            id="pause-title"
            className="font-[var(--font-display)] text-3xl font-extrabold tracking-tight"
          >
            Tạm dừng
          </h2>
          <p className="mt-1.5 text-sm font-medium text-[#2A4D3B] tabular-nums">
            Màn {hud.wave} · {formatNumber(hud.score)} điểm
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 px-5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#062013] font-bold text-base border-2 border-[#062013] shadow-[0_3px_0_#062013] active:translate-y-[2px] active:shadow-[0_1px_0_#062013] transition-transform duration-100 cursor-pointer whitespace-nowrap"
            >
              Tiếp tục
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="w-full py-3 px-5 rounded-xl bg-[#E4EFE8] hover:bg-[#D4E6DB] text-[#082417] font-bold text-base border-2 border-[#082417]/25 transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <BookIcon className="w-5 h-5" />
              Sổ tay hướng dẫn
            </button>
            <button
              type="button"
              onClick={onStart}
              className="w-full py-3 px-5 rounded-xl bg-[#E4EFE8] hover:bg-[#D4E6DB] text-[#082417] font-bold text-base border-2 border-[#082417]/25 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Chơi lại
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 px-5 rounded-xl text-[#2A4D3B] hover:text-[#082417] font-semibold text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              Về màn chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.state === 'ROUND_SUMMARY' && hud.roundSummary) {
    const summary = hud.roundSummary;
    return (
      <div className="fixed inset-0 z-30 bg-[#04180E]/72 flex items-center justify-center p-4 overflow-y-auto">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wave-clear-title"
          className="animate-modal-pop w-full max-w-2xl rounded-2xl bg-[#F6FAF7] text-[#082417] border-[3px] border-[#062013] shadow-[0_8px_0_#062013] p-6 sm:p-8"
        >
          <div className="text-center">
            <h2
              id="wave-clear-title"
              className="font-[var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-tight"
            >
              {summary.wasBossWave
                ? `Hạ gục Boss Màn ${summary.completedWave}!`
                : `Qua màn ${summary.completedWave}!`}
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#2A4D3B] tabular-nums">
              Thưởng +{formatNumber(summary.waveBonus)} điểm · Bắt {summary.waveCatches} mồi · Tổng {formatNumber(summary.score)} điểm
            </p>
            <p className="mt-4 text-sm sm:text-base font-bold text-[#0F5132]">
              {summary.nextWave % 3 === 0
                ? `Chuẩn bị! Màn ${summary.nextWave} sẽ xuất hiện Boss Ao Sen — chọn 1 lá bài:`
                : `Chọn 1 lá bài nâng cấp trước khi sang màn ${summary.nextWave}`}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {summary.choices.map((choice, index) => {
              const cardTheme =
                choice.rarity === 'LEGENDARY'
                  ? 'bg-[#FEFCE8] hover:bg-[#FEF9C3] border-[#B45309] shadow-[0_4px_0_#B45309]'
                  : choice.rarity === 'RARE'
                  ? 'bg-[#F0FDF9] hover:bg-[#CCFBF1] border-[#0F766E] shadow-[0_4px_0_#0F766E]'
                  : 'bg-white hover:bg-[#FEFCE8] border-[#082417] shadow-[0_4px_0_#082417]';

              const rarityText =
                choice.rarity === 'LEGENDARY'
                  ? 'text-[#B45309]'
                  : choice.rarity === 'RARE'
                  ? 'text-[#0F766E]'
                  : 'text-[#3B624E]';

              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onChooseUpgrade(choice.id)}
                  className={`group text-left rounded-xl border-2 hover:-translate-y-0.5 active:translate-y-[2px] transition-transform duration-150 p-4 flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ${cardTheme}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <UpgradeIcon id={choice.id} className="w-9 h-9 shrink-0" />
                      <span className={`text-xs font-extrabold ${rarityText} tabular-nums`}>
                        {RARITY_LABEL[choice.rarity]} · {index + 1}
                      </span>
                    </div>
                    <h3 className="mt-3 font-[var(--font-display)] text-lg font-extrabold leading-snug text-[#082417]">
                      {choice.name}
                    </h3>
                    <p className="mt-1 text-sm font-bold text-[#0F5132]">
                      {choice.effect}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#355544]">
                      {choice.detail}
                    </p>
                  </div>
                  <p className="mt-3 pt-2 border-t border-[#082417]/10 text-xs font-semibold text-[#3B624E] tabular-nums">
                    Cấp {choice.currentLevel + 1} / {choice.maxLevel}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (hud.state === 'GAME_OVER' && hud.gameOver) {
    const stats = hud.gameOver;
    return (
      <div className="fixed inset-0 z-30 bg-[#04180E]/74 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-title"
          className="animate-modal-pop w-full max-w-md rounded-2xl bg-[#F6FAF7] text-[#082417] border-[3px] border-[#062013] shadow-[0_8px_0_#062013] p-6 sm:p-8"
        >
          {stats.isNewBest && (
            <p className="text-sm font-extrabold text-[#B45309] mb-1">
              Kỷ lục mới!
            </p>
          )}
          <h2
            id="gameover-title"
            className="font-[var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-tight"
          >
            Hết lượt rồi!
          </h2>
          <p className="mt-2 text-sm text-[#2A4D3B] leading-relaxed">
            {stats.quip}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-y-4 gap-x-6 py-4 border-y border-[#082417]/12">
            <div>
              <dt className="text-xs font-semibold text-[#3B624E]">Điểm số</dt>
              <dd className="mt-0.5 font-[var(--font-display)] text-2xl font-extrabold tabular-nums text-[#082417]">
                {formatNumber(stats.score)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#3B624E]">Kỷ lục</dt>
              <dd className="mt-0.5 font-[var(--font-display)] text-2xl font-extrabold tabular-nums text-[#0F5132]">
                {formatNumber(stats.bestScore)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#3B624E]">Màn đạt được</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-[#082417]">
                Màn {stats.wave}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#3B624E]">Mồi đã bắt</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums text-[#082417]">
                {stats.totalCatches} con
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-xs font-semibold text-[#3B624E] tabular-nums">
            Chuỗi cao nhất ×{Math.max(1, stats.maxCombo)}
            {stats.waspsStunned > 0 ? ` · Húc choáng ${stats.waspsStunned} lần` : ''}
            {stats.bossesDefeated > 0 ? ` · Hạ Boss ${stats.bossesDefeated} lần` : ''}
          </p>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="flex-1 py-3 px-6 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#062013] font-extrabold text-base border-2 border-[#062013] shadow-[0_4px_0_#062013] active:translate-y-[2px] active:shadow-[0_1px_0_#062013] transition-transform duration-100 cursor-pointer whitespace-nowrap"
            >
              Chơi lại
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-3 px-5 rounded-xl bg-[#E4EFE8] hover:bg-[#D4E6DB] text-[#082417] font-bold text-sm border-2 border-[#082417]/20 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              Màn chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
