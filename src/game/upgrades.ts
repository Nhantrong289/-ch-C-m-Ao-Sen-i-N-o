import type { PlayerUpgrades, UpgradeId, UpgradeOption } from './types';

interface UpgradeBlueprint {
  id: UpgradeId;
  name: string;
  effect: string;
  detail: string;
  maxLevel: number;
}

const UPGRADE_POOL: UpgradeBlueprint[] = [
  {
    id: 'LONG_TONGUE',
    name: 'Lưỡi Dài Thần Chưởng',
    effect: '+22% tầm bung lưỡi',
    detail: 'Vươn xa hơn để tóm gọn chuồn chuồn và xiên chuỗi mượt mà.',
    maxLevel: 5,
  },
  {
    id: 'WIDE_TIP',
    name: 'Đầu Lưỡi Mật Ong',
    effect: '+26% độ rộng bắt mồi',
    detail: 'Dễ dàng dính nhiều mục tiêu cùng lúc trong một phát bắn.',
    maxLevel: 4,
  },
  {
    id: 'SPRING_DASH',
    name: 'Đôi Chân Lò Xo',
    effect: '-22% hồi chiêu nhảy vọt',
    detail: 'Lao né nhanh hơn, húc choáng ong vò vẽ liên tục.',
    maxLevel: 4,
  },
  {
    id: 'SWIFT_SWIM',
    name: 'Bơi Như Cá Chép',
    effect: '+15% tốc độ di chuyển',
    detail: 'Lướt nhẹ khắp mặt ao, chọn góc ngắm chuẩn xác.',
    maxLevel: 4,
  },
  {
    id: 'FEVER_BOOST',
    name: 'Sức Mạnh Cốm Non',
    effect: '+32% tích thanh Bùng Nổ',
    detail: 'Nhanh hóa Ếch Vàng để đớp gọn cả ong đang nổi giận.',
    maxLevel: 4,
  },
  {
    id: 'LOTUS_DEW',
    name: 'Bình Sương Hoa Sen',
    effect: 'Hồi ngay 1 tim',
    detail: 'Đầy tim sẽ tăng thêm 1 tim tối đa (giới hạn 5 tim).',
    maxLevel: 4,
  },
];

export function createInitialUpgrades(): PlayerUpgrades {
  return {
    LONG_TONGUE: 0,
    SPRING_DASH: 0,
    SWIFT_SWIM: 0,
    WIDE_TIP: 0,
    LOTUS_DEW: 0,
    FEVER_BOOST: 0,
  };
}

export function pickUpgradeChoices(
  upgrades: PlayerUpgrades,
  hp: number,
  maxHp: number
): UpgradeOption[] {
  const eligible = UPGRADE_POOL.filter((item) => {
    if (item.id === 'LOTUS_DEW' && hp >= 5 && maxHp >= 5) {
      return false;
    }
    return upgrades[item.id] < item.maxLevel;
  });

  const pool = eligible.length >= 3 ? [...eligible] : [...UPGRADE_POOL];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const chosen = pool.slice(0, 3);

  // If the player is down to 1 heart, ensure Lotus Dew is always offered
  if (hp === 1 && !chosen.some((u) => u.id === 'LOTUS_DEW')) {
    const dew = UPGRADE_POOL.find((u) => u.id === 'LOTUS_DEW');
    if (dew) {
      chosen[2] = dew;
    }
  }

  return chosen.map((item) => ({
    id: item.id,
    name: item.name,
    effect:
      item.id === 'LOTUS_DEW' && hp >= maxHp && maxHp < 5
        ? '+1 tim tối đa & hồi đầy'
        : item.effect,
    detail: item.detail,
    currentLevel: upgrades[item.id],
  }));
}

export function getGameOverQuip(score: number, wave: number): string {
  if (score >= 9000 || wave >= 8) {
    return 'Truyền thuyết Ếch Cốm! Cả đầm sen phải ngả nón kính nể.';
  }
  if (score >= 5000 || wave >= 5) {
    return 'Lưỡi nhanh hơn chớp! Đàn ong vò vẽ vẫn còn quay cuồng.';
  }
  if (score >= 2200 || wave >= 3) {
    return 'Khá lắm rồi đó, làm thêm ván nữa là phá kỷ lục ngay!';
  }
  if (score >= 800) {
    return 'Mới khởi động làm nóng chiếc lưỡi thôi, thử lại nào!';
  }
  return 'Bụng Ếch Cốm vẫn đang sôi ùng ục, quay lại phục thù đi!';
}
