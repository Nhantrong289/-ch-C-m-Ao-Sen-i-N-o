export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type UpgradeId =
  | 'LONG_TONGUE'
  | 'SPRING_DASH'
  | 'SWIFT_SWIM'
  | 'WIDE_TIP'
  | 'LOTUS_DEW'
  | 'FEVER_BOOST'
  | 'TWIN_TONGUE'
  | 'LIGHTNING_TIP'
  | 'LOTUS_SHIELD'
  | 'SHOCKWAVE_HOP'
  | 'MAGNET_DEW'
  | 'CRIT_CROWN';

export type UpgradeRarity = 'COMMON' | 'RARE' | 'LEGENDARY';

export interface UpgradeOption {
  id: UpgradeId;
  name: string;
  rarity: UpgradeRarity;
  effect: string;
  detail: string;
  currentLevel: number;
  maxLevel: number;
}

export interface PlayerUpgrades {
  LONG_TONGUE: number;
  SPRING_DASH: number;
  SWIFT_SWIM: number;
  WIDE_TIP: number;
  LOTUS_DEW: number;
  FEVER_BOOST: number;
  TWIN_TONGUE: number;
  LIGHTNING_TIP: number;
  LOTUS_SHIELD: number;
  SHOCKWAVE_HOP: number;
  MAGNET_DEW: number;
  CRIT_CROWN: number;
}

export interface RoundSummaryStats {
  completedWave: number;
  nextWave: number;
  waveBonus: number;
  score: number;
  waveCatches: number;
  maxCombo: number;
  wasBossWave: boolean;
  choices: UpgradeOption[];
}

export interface GameOverStats {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  wave: number;
  bestWave: number;
  totalCatches: number;
  maxCombo: number;
  waspsStunned: number;
  bossesDefeated: number;
  quip: string;
}

export interface BossHudInfo {
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  stunned: boolean;
}

export interface HudSnapshot {
  state: GameState;
  score: number;
  bestScore: number;
  bestWave: number;
  wave: number;
  waveProgress: number;
  waveGoal: number;
  hp: number;
  maxHp: number;
  combo: number;
  comboTimerRatio: number;
  fever: number;
  feverActive: boolean;
  feverRemaining: number;
  dashReadyRatio: number;
  dashCooldownRemaining: number;
  shieldReady: boolean;
  shieldCooldownRemaining: number;
  hasShieldUpgrade: boolean;
  isMuted: boolean;
  boss: BossHudInfo | null;
  roundSummary: RoundSummaryStats | null;
  gameOver: GameOverStats | null;
}

export type CritterKind =
  | 'fly'
  | 'firefly'
  | 'dragonfly'
  | 'ladybug'
  | 'butterfly'
  | 'wasp'
  | 'crab'
  | 'mosquito'
  | 'beetle'
  | 'dew';

export type BossKind = 'king_crab' | 'queen_wasp';

export type HazardPhase = 'roam' | 'windup' | 'charge' | 'recover' | 'stunned';

export type BossPhase =
  | 'enter'
  | 'roam'
  | 'windup_charge'
  | 'charge'
  | 'windup_barrage'
  | 'recover'
  | 'stunned';

export interface Critter {
  id: number;
  kind: CritterKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  wingPhase: number;
  life: number;
  bobSeed: number;
  baseSpeed: number;
  points: number;
  captured: boolean;
  captureOffset: number;
  captureRayIndex: number;
  phase: HazardPhase;
  phaseTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  hitFlash: number;
  scaleX: number;
  scaleY: number;
  spawnAlpha: number;
}

export interface BossEntity {
  kind: BossKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  phaseTimer: number;
  attackIndex: number;
  chargeDirX: number;
  chargeDirY: number;
  chargesRemaining: number;
  summonTimer: number;
  wingPhase: number;
  hitFlash: number;
  scaleX: number;
  scaleY: number;
  spawnAlpha: number;
  tongueHitCooldown: number;
}

export interface EnemyProjectile {
  active: boolean;
  kind: 'venom' | 'bubble' | 'stinger';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  life: number;
  maxLife: number;
  color: string;
  stroke: string;
}

export interface LightningArc {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

export interface TongueRay {
  angleOffset: number;
  angle: number;
  length: number;
  tipX: number;
  tipY: number;
}

export interface TongueState {
  active: boolean;
  phase: 'extend' | 'retract';
  angle: number;
  length: number;
  maxLength: number;
  tipX: number;
  tipY: number;
  tipRadius: number;
  rays: TongueRay[];
  caughtIds: number[];
  cooldown: number;
  bossHitThisSnap: boolean;
}

export interface FrogPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  scaleX: number;
  scaleY: number;
  swimCycle: number;
  blinkTimer: number;
  blinkDuration: number;
  cheekPuff: number;
  hitFlash: number;
  invulnTimer: number;
  dashTimer: number;
  dashDuration: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashDirX: number;
  dashDirY: number;
  hatTilt: number;
  hatBob: number;
  shieldActive: boolean;
  shieldCooldown: number;
  shieldMaxCooldown: number;
}

export interface LilyPad {
  x: number;
  y: number;
  radius: number;
  angle: number;
  notchAngle: number;
  bobPhase: number;
  bobSpeed: number;
  hasLotus: boolean;
  lotusColor: string;
  tint: string;
  ringAlpha: number;
  depress: number;
}

export interface KoiShadow {
  x: number;
  y: number;
  angle: number;
  speed: number;
  turnRate: number;
  turnTimer: number;
  size: number;
  tailPhase: number;
  tint: string;
}

export interface Ripple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  lineWidth: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  outline?: string;
  gravity: number;
  drag: number;
  kind: 'circle' | 'ring' | 'star' | 'petal';
  rotation: number;
  rotSpeed: number;
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  stroke: string;
  size: number;
  life: number;
  maxLife: number;
  scale: number;
}

export interface RenderWorldState {
  width: number;
  height: number;
  time: number;
  gameState: GameState;
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
  isTouch: boolean;
  shakeX: number;
  shakeY: number;
  feverActive: boolean;
  feverRemaining: number;
  hurtVignette: number;
  waveBannerText: string;
  waveBannerAlpha: number;
  player: FrogPlayer;
  tongue: TongueState;
  lilyPads: LilyPad[];
  koi: KoiShadow[];
  critters: Critter[];
  boss: BossEntity | null;
  projectiles: EnemyProjectile[];
  lightningArcs: LightningArc[];
  ripples: Ripple[];
  particles: Particle[];
  callouts: FloatingCallout[];
  backdrop: HTMLImageElement | null;
  backdropReady: boolean;
  arenaPadding: number;
}
