import { useEffect, useState } from 'react';
import type { BossKind, CritterKind } from '../game/types';
import { ALL_UPGRADES, RARITY_LABEL } from '../game/upgrades';
import { BestiaryIcon, BookIcon, UpgradeIcon } from './Icons';

interface GuidebookModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTab = 'HOW_TO_PLAY' | 'BESTIARY' | 'CARDS';

interface BestiaryEntry {
  kind: CritterKind | BossKind;
  name: string;
  role: string;
  note: string;
}

const PREY_ENTRIES: BestiaryEntry[] = [
  {
    kind: 'fly',
    name: 'Ruồi Xanh',
    role: 'Mồi cơ bản · 100 điểm',
    note: 'Bay chậm quanh ao, dễ xiên chuỗi nhất để mở đầu combo.',
  },
  {
    kind: 'firefly',
    name: 'Đom Đóm Vàng',
    role: 'Mồi đặc biệt · 220 điểm',
    note: 'Ăn xong lập tức hồi chiêu Nhảy Vọt và tăng nhanh thanh Nộ Ếch Vàng.',
  },
  {
    kind: 'ladybug',
    name: 'Bọ Rùa May Mắn',
    role: 'Mồi mới · 280 điểm',
    note: 'Chạy từng nhịp ngắn quanh lá sen, nạp cực nhiều thanh Nộ Ếch Vàng.',
  },
  {
    kind: 'dragonfly',
    name: 'Chuồn Chuồn Đỏ',
    role: 'Mồi nhanh · 360 điểm',
    note: 'Lướt vút rất nhanh nhưng hay khựng lại giữa không trung để bạn canh ngắm.',
  },
  {
    kind: 'butterfly',
    name: 'Bướm Sen Tím',
    role: 'Mồi quý · 420 điểm',
    note: 'Lượn hình số 8; đớp được sẽ hồi Nhảy Vọt và kéo dài thời gian giữ chuỗi.',
  },
  {
    kind: 'dew',
    name: 'Giọt Sương Sen',
    role: 'Hồi phục · +1 Tim',
    note: 'Xuất hiện khi bạn thiếu máu. Có thể bơi chạm hoặc bung lưỡi kéo về.',
  },
];

const HAZARD_ENTRIES: BestiaryEntry[] = [
  {
    kind: 'wasp',
    name: 'Ong Vò Vẽ',
    role: 'Quái từ Màn 2 · 450 điểm',
    note: 'Chích mất 1 tim nếu bung lưỡi trực diện. Hãy Nhảy Vọt húc hoặc dụ cụng bờ để làm choáng!',
  },
  {
    kind: 'mosquito',
    name: 'Muỗi Độc Tím',
    role: 'Quái mới · Màn 2 · 380 điểm',
    note: 'Ngắm tia tím bắn Giọt Nọc Độc từ xa, nhưng thân rất mỏng — bung lưỡi đớp thẳng được!',
  },
  {
    kind: 'crab',
    name: 'Cua Đỏ',
    role: 'Quái từ Màn 3 · 500 điểm',
    note: 'Vỏ cứng bật lưỡi khi đang tỉnh. Húc Nhảy Vọt hoặc chờ nó húc bờ bị choáng rồi ăn.',
  },
  {
    kind: 'beetle',
    name: 'Bọ Sừng Gai',
    role: 'Quái mới · Màn 4 · 650 điểm',
    note: 'Giáp sừng cực dày! Phải Nhảy Vọt húc lật ngửa (hoặc giật sét) mới chén được.',
  },
];

const BOSS_ENTRIES: BestiaryEntry[] = [
  {
    kind: 'king_crab',
    name: 'Đại Tướng Càng Đỏ',
    role: 'Boss Màn 3, 9... · Thưởng lớn',
    note: 'Húc toàn lực và phun 5 bong bóng cua đỏ. Nhảy Vọt húc thẳng hoặc dụ cụng bờ để làm choáng rồi xả lưỡi x2 sát thương!',
  },
  {
    kind: 'queen_wasp',
    name: 'Nữ Hoàng Vò Vẽ',
    role: 'Boss Màn 6, 12... · Siêu nhanh',
    note: 'Lao liên hoàn 2 lần và bắn vòng kim ong 8 hướng. Giữ Nhảy Vọt để né đạn và húc choáng Nữ Hoàng!',
  },
];

export function GuidebookModal({ isOpen, onClose }: GuidebookModalProps) {
  const [tab, setTab] = useState<GuideTab>('HOW_TO_PLAY');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyH') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#04180E]/78 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guidebook-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#F6FAF7] text-[#082417] border-[3px] border-[#062013] shadow-[0_10px_0_#062013] overflow-hidden"
      >
        {/* Header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 bg-[#E6F1EA] border-b-2 border-[#062013]/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F5132] text-[#FEF3C7] border-2 border-[#062013] flex items-center justify-center shrink-0">
              <BookIcon className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="guidebook-title"
                className="font-[var(--font-display)] text-2xl sm:text-3xl font-extrabold tracking-tight text-[#082417]"
              >
                Sổ Tay Ao Sen
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[#2A4D3B]">
                Cẩm nang săn mồi, khắc chế quái, đánh Boss và bộ lá bài nâng cấp
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#062013] font-extrabold text-sm border-2 border-[#062013] shadow-[0_3px_0_#062013] active:translate-y-[2px] active:shadow-[0_1px_0_#062013] transition-transform duration-100 cursor-pointer whitespace-nowrap"
          >
            Đóng sách
          </button>
        </div>

        {/* Interactive segmented chapter tabs */}
        <div className="px-5 sm:px-7 pt-3 bg-[#F6FAF7] border-b border-[#062013]/10">
          <div className="flex flex-wrap gap-2 pb-3">
            <button
              type="button"
              onClick={() => setTab('HOW_TO_PLAY')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'HOW_TO_PLAY'
                  ? 'bg-[#082417] text-[#FEFCE8]'
                  : 'bg-[#E4EFE8] text-[#1E4632] hover:bg-[#D5E6DC]'
              }`}
            >
              1. Cách chơi & Mẹo
            </button>
            <button
              type="button"
              onClick={() => setTab('BESTIARY')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'BESTIARY'
                  ? 'bg-[#082417] text-[#FEFCE8]'
                  : 'bg-[#E4EFE8] text-[#1E4632] hover:bg-[#D5E6DC]'
              }`}
            >
              2. Quái & Boss Ao Sen
            </button>
            <button
              type="button"
              onClick={() => setTab('CARDS')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'CARDS'
                  ? 'bg-[#082417] text-[#FEFCE8]'
                  : 'bg-[#E4EFE8] text-[#1E4632] hover:bg-[#D5E6DC]'
              }`}
            >
              3. Kho Lá Bài ({ALL_UPGRADES.length})
            </button>
          </div>
        </div>

        {/* Scrollable book pages */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {tab === 'HOW_TO_PLAY' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="rounded-xl bg-white border-2 border-[#082417]/15 p-5 space-y-3">
                <h3 className="font-[var(--font-display)] text-xl font-extrabold text-[#082417]">
                  Điều khiển cơ bản
                </h3>
                <ul className="space-y-2.5 text-sm text-[#244634] leading-relaxed">
                  <li>
                    <strong className="text-[#082417]">Di chuyển:</strong> Phím{' '}
                    <span className="font-mono font-bold">WASD</span> hoặc{' '}
                    <span className="font-mono font-bold">Mũi tên</span> (trên màn hình cảm ứng: kéo ngón tay).
                  </li>
                  <li>
                    <strong className="text-[#082417]">Bung lưỡi săn mồi:</strong> Nhấp{' '}
                    <span className="font-mono font-bold">Chuột trái</span> hoặc phím{' '}
                    <span className="font-mono font-bold">Cách (Space)</span>. Lưỡi giữ mồi trên đầu để{' '}
                    <strong className="text-[#B45309]">xiên đôi, xiên ba</strong> cực nhiều điểm!
                  </li>
                  <li>
                    <strong className="text-[#082417]">Nhảy vọt:</strong> Phím{' '}
                    <span className="font-mono font-bold">Shift</span> hoặc{' '}
                    <span className="font-mono font-bold">Chuột phải</span> (nút Nhảy vọt trên cảm ứng). Né đạn và húc choáng quái hung dữ!
                  </li>
                  <li>
                    <strong className="text-[#082417]">Tạm dừng / Âm thanh:</strong>{' '}
                    <span className="font-mono font-bold">Esc</span> để tạm dừng,{' '}
                    <span className="font-mono font-bold">M</span> để bật/tắt tiếng.
                  </li>
                </ul>
              </section>

              <section className="rounded-xl bg-white border-2 border-[#082417]/15 p-5 space-y-3">
                <h3 className="font-[var(--font-display)] text-xl font-extrabold text-[#082417]">
                  Bí kíp cao thủ Ao Sen
                </h3>
                <ul className="space-y-2.5 text-sm text-[#244634] leading-relaxed">
                  <li>
                    <strong className="text-[#0F5132]">Làm choáng quái giáp cứng:</strong> Ong Vò Vẽ, Cua Đỏ và Bọ Sừng Gai không thể ăn trực diện. Hãy{' '}
                    <strong>Nhảy vọt húc thẳng</strong> vào chúng hoặc dụ chúng lao <strong>cụng bờ ao</strong> để quay cuồng hiện sao vàng!
                  </li>
                  <li>
                    <strong className="text-[#B45309]">Nộ Ếch Vàng:</strong> Ăn mồi liên tục để đầy 100% thanh vàng. Khi hóa <strong>Ếch Vàng</strong>, bạn miễn nhiễm đụng chạm và đớp thẳng được mọi quái đang nổi giận!
                  </li>
                  <li>
                    <strong className="text-[#991B1B]">Màn Boss (Màn 3, 6, 9...):</strong> Dụ Boss cụng bờ hoặc Nhảy vọt húc vào Boss để <strong>CHOÁNG</strong>, khi đó mỗi phát bung lưỡi gây{' '}
                    <strong>gấp đôi sát thương</strong>!
                  </li>
                </ul>
              </section>
            </div>
          )}

          {tab === 'BESTIARY' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-[var(--font-display)] text-xl font-extrabold text-[#0F5132] mb-3">
                  Boss Ao Sen (Xuất hiện mỗi 3 màn)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {BOSS_ENTRIES.map((entry) => (
                    <div
                      key={entry.kind}
                      className="rounded-xl bg-[#FEF2F2] border-2 border-[#991B1B]/35 p-4 flex items-start gap-3.5"
                    >
                      <div className="w-12 h-12 rounded-xl bg-white border border-[#991B1B]/25 flex items-center justify-center shrink-0">
                        <BestiaryIcon kind={entry.kind} className="w-10 h-10" />
                      </div>
                      <div>
                        <h4 className="font-[var(--font-display)] text-base font-extrabold text-[#7F1D1D]">
                          {entry.name}
                        </h4>
                        <p className="text-xs font-bold text-[#B91C1C] mt-0.5">{entry.role}</p>
                        <p className="text-xs text-[#450A0A] mt-1.5 leading-relaxed">{entry.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-[var(--font-display)] text-xl font-extrabold text-[#082417] mb-3">
                  Quái nguy hiểm
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {HAZARD_ENTRIES.map((entry) => (
                    <div
                      key={entry.kind}
                      className="rounded-xl bg-white border-2 border-[#082417]/15 p-4 flex items-start gap-3.5"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#F0F7F2] border border-[#082417]/10 flex items-center justify-center shrink-0">
                        <BestiaryIcon kind={entry.kind} className="w-10 h-10" />
                      </div>
                      <div>
                        <h4 className="font-[var(--font-display)] text-base font-extrabold text-[#082417]">
                          {entry.name}
                        </h4>
                        <p className="text-xs font-bold text-[#B45309] mt-0.5">{entry.role}</p>
                        <p className="text-xs text-[#244634] mt-1.5 leading-relaxed">{entry.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-[var(--font-display)] text-xl font-extrabold text-[#082417] mb-3">
                  Mồi ngon & Sương sen
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {PREY_ENTRIES.map((entry) => (
                    <div
                      key={entry.kind}
                      className="rounded-xl bg-white border-2 border-[#082417]/15 p-4 flex items-start gap-3.5"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#F0F7F2] border border-[#082417]/10 flex items-center justify-center shrink-0">
                        <BestiaryIcon kind={entry.kind} className="w-10 h-10" />
                      </div>
                      <div>
                        <h4 className="font-[var(--font-display)] text-base font-extrabold text-[#082417]">
                          {entry.name}
                        </h4>
                        <p className="text-xs font-bold text-[#0F5132] mt-0.5">{entry.role}</p>
                        <p className="text-xs text-[#244634] mt-1.5 leading-relaxed">{entry.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'CARDS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {ALL_UPGRADES.map((card) => {
                const cardStyle =
                  card.rarity === 'LEGENDARY'
                    ? 'bg-[#FEFCE8] border-[#D97706]'
                    : card.rarity === 'RARE'
                    ? 'bg-[#F0FDF9] border-[#0D9488]/50'
                    : 'bg-white border-[#082417]/18';
                const rarityColor =
                  card.rarity === 'LEGENDARY'
                    ? 'text-[#B45309]'
                    : card.rarity === 'RARE'
                    ? 'text-[#0F766E]'
                    : 'text-[#3B624E]';

                return (
                  <div
                    key={card.id}
                    className={`rounded-xl border-2 p-4 flex flex-col justify-between ${cardStyle}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <UpgradeIcon id={card.id} className="w-9 h-9 shrink-0" />
                        <span className={`text-xs font-extrabold ${rarityColor} tabular-nums`}>
                          {RARITY_LABEL[card.rarity]} · Tối đa {card.maxLevel}
                        </span>
                      </div>
                      <h4 className="mt-3 font-[var(--font-display)] text-base font-extrabold text-[#082417]">
                        {card.name}
                      </h4>
                      <p className="mt-1 text-xs font-bold text-[#0F5132]">{card.effect}</p>
                      <p className="mt-1.5 text-xs text-[#355544] leading-relaxed">
                        {card.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
