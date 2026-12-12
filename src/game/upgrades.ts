import type {
  PlayerUpgrades,
  UpgradeId,
  UpgradeOption,
  UpgradeRarity,
} from './types';

export interface UpgradeBlueprint {
  id: UpgradeId;
  name: string;
  rarity: UpgradeRarity;
  effect: string;
  detail: string;
  maxLevel: number;
}

export const ALL_UPGRADES: UpgradeBlueprint[] = [
  {
    id: 'LONG_TONGUE',
    name: 'Lưỡi Dài Thần Chưởng',
    rarity: 'COMMON',
    effect: '+22% tầm bung lưỡi',
    detail: 'Vươn xa hơn để tóm gọn chuồn chuồn, bướm sen và đánh Boss an toàn.',
    maxLevel: 5,
  },
  {
    id: 'WIDE_TIP',
    name: 'Đầu Lưỡi Mật Ong',
    rarity: 'COMMON',
    effect: '+26% độ rộng bắt mồi',
    detail: 'Dễ dàng dính nhiều mục tiêu cùng lúc trong một phát bung lưỡi.',
    maxLevel: 4,
  },
  {
    id: 'SPRING_DASH',
    name: 'Đôi Chân Lò Xo',
    rarity: 'COMMON',
    effect: '-22% hồi chiêu nhảy vọt',
    detail: 'Lao né nhanh hơn, húc choáng ong vò vẽ, bọ sừng và Boss liên tục.',
    maxLevel: 4,
  },
  {
    id: 'SWIFT_SWIM',
    name: 'Bơi Như Cá Chép',
    rarity: 'COMMON',
    effect: '+15% tốc độ di chuyển',
    detail: 'Lướt nhẹ khắp mặt ao, dễ dàng né đạn độc và tìm góc ngắm chuẩn.',
    maxLevel: 4,
  },
  {
    id: 'FEVER_BOOST',
    name: 'Sức Mạnh Cốm Non',
    rarity: 'COMMON',
    effect: '+32% tích thanh Bùng Nổ',
    detail: 'Nhanh hóa Ếch Vàng để đớp gọn cả quái lẫn đòn nguy hiểm.',
    maxLevel: 4,
  },
  {
    id: 'LOTUS_DEW',
    name: 'Bình Sương Hoa Sen',
    rarity: 'COMMON',
    effect: 'Hồi ngay 1 tim',
    detail: 'Đầy tim sẽ tăng thêm 1 tim tối đa (giới hạn 5 tim).',
    maxLevel: 4,
  },
  {
    id: 'SHOCKWAVE_HOP',
    name: 'Sóng Xung Kích Nhảy Vọt',
    rarity: 'RARE',
    effect: 'Đáp nhảy tạo sóng choáng xung quanh',
    detail: 'Mỗi cú nhảy vọt hất văng đạn địch và làm choáng quái gần điểm đáp.',
    maxLevel: 3,
  },
  {
    id: 'MAGNET_DEW',
    name: 'Nam Châm Phấn Sen',
    rarity: 'COMMON',
    effect: 'Hút mồi & sương sen ở gần',
    detail: 'Kéo nhẹ con mồi và giọt sương hồi máu trôi về phía Ếch Cốm.',
    maxLevel: 3,
  },
  {
    id: 'TWIN_TONGUE',
    name: 'Song Lưỡi Phân Thân',
    rarity: 'RARE',
    effect: '+1 tia lưỡi phụ hình quạt',
    detail: 'Bung cùng lúc 2 rồi 3 đầu lưỡi, càn quét mồi và xiên chuỗi siêu đã.',
    maxLevel: 2,
  },
  {
    id: 'LIGHTNING_TIP',
    name: 'Lưỡi Sét Ao Sen',
    rarity: 'RARE',
    effect: 'Giật sét lan sang quái kế bên',
    detail: 'Mỗi cú đớp phóng tia sét gây choáng quái nhỏ và giật thêm sát thương Boss.',
    maxLevel: 3,
  },
  {
    id: 'LOTUS_SHIELD',
    name: 'Lá Sen Hộ Thể',
    rarity: 'RARE',
    effect: 'Khiên lá sen tự động đỡ 1 đòn',
    detail: 'Chặn đứng một lần mất tim và tự tái tạo lại sau mỗi vài giây.',
    maxLevel: 3,
  },
  {
    id: 'CRIT_CROWN',
    name: 'Vương Miện Đế Vương',
    rarity: 'LEGENDARY',
    effect: '+1 sát thương Boss & +35% điểm chuỗi',
    detail: 'Kho báu ao sen: tăng mạnh uy lực đòn lưỡi lên Boss và bội số điểm.',
    maxLevel: 2,
  },
];

export const RARITY_LABEL: Record<UpgradeRarity, string> = {
  COMMON: 'Thường',
  RARE: 'Hiếm',
  LEGENDARY: 'Huyền thoại',
};

export function createInitialUpgrades(): PlayerUpgrades {
  return {
    LONG_TONGUE: 0,
    SPRING_DASH: 0,
    SWIFT_SWIM: 0,
    WIDE_TIP: 0,
    LOTUS_DEW: 0,
    FEVER_BOOST: 0,
    TWIN_TONGUE: 0,
    LIGHTNING_TIP: 0,
    LOTUS_SHIELD: 0,
    SHOCKWAVE_HOP: 0,
    MAGNET_DEW: 0,
    CRIT_CROWN: 0,
  };
}

export function pickUpgradeChoices(
  upgrades: PlayerUpgrades,
  hp: number,
  maxHp: number
): UpgradeOption[] {
  const eligible = ALL_UPGRADES.filter((item) => {
    if (item.id === 'LOTUS_DEW' && hp >= 5 && maxHp >= 5) {
      return false;
    }
    return upgrades[item.id] < item.maxLevel;
  });

  const pool = eligible.length >= 3 ? [...eligible] : [...ALL_UPGRADES];

  // Weighted shuffle so common/rare/legendary feel exciting and balanced
  const weighted = pool
    .map((item) => {
      const rarityWeight =
        item.rarity === 'LEGENDARY' ? 0.55 : item.rarity === 'RARE' ? 0.88 : 1.1;
      return { item, key: Math.random() / rarityWeight };
    })
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.item);

  const chosen = weighted.slice(0, 3);

  // If the player is down to 1 heart, ensure Lotus Dew is offered
  if (hp === 1 && !chosen.some((u) => u.id === 'LOTUS_DEW')) {
    const dew = ALL_UPGRADES.find((u) => u.id === 'LOTUS_DEW');
    if (dew) {
      chosen[2] = dew;
    }
  }

  return chosen.map((item) => ({
    id: item.id,
    name: item.name,
    rarity: item.rarity,
    effect:
      item.id === 'LOTUS_DEW' && hp >= maxHp && maxHp < 5
        ? '+1 tim tối đa & hồi đầy'
        : item.effect,
    detail: item.detail,
    currentLevel: upgrades[item.id],
    maxLevel: item.maxLevel,
  }));
}

export function getGameOverQuip(
  score: number,
  wave: number,
  bossesDefeated: number
): string {
  if (bossesDefeated >= 2 || wave >= 8 || score >= 14000) {
    return 'Huyền thoại Ao Sen! Cả Đại Tướng Càng Đỏ lẫn Nữ Hoàng Vò Vẽ đều bái phục.';
  }
  if (bossesDefeated >= 1 || score >= 7000 || wave >= 5) {
    return 'Quá đỉnh! Bạn đã hạ gục được Boss ao sen, chỉ thiếu chút nữa là lên đỉnh cao.';
  }
  if (score >= 2500 || wave >= 3) {
    return 'Khá lắm rồi đó, làm thêm ván nữa là đủ sức hạ Boss ngay!';
  }
  if (score >= 900) {
    return 'Mới khởi động làm nóng chiếc lưỡi thôi, thử lại nào!';
  }
  return 'Bụng Ếch Cốm vẫn đang sôi ùng ục, mở sổ tay xem mẹo rồi phục thù đi!';
}
