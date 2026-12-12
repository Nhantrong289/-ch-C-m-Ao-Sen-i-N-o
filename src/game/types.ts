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
  | 'FEVER_BOOST';

export interface UpgradeOption {
  id: UpgradeId;
  name: string;
  effect: string;
  detail: string;
  currentLevel: number;
}

export interface PlayerUpgrades {
  LONG_TONGUE: number;
  SPRING_DASH: number;
  SWIFT_SWIM: number;
  WIDE_TIP: number;
  LOTUS_DEW: number;
  FEVER_BOOST: number;
}

export interface RoundSummaryStats {
  completedWave: number;
  nextWave: number;
  waveBonus: number;
  score: number;
  waveCatches: number;
  maxCombo: number;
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
  quip: string;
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
  isMuted: boolean;
  roundSummary: RoundSummaryStats | null;
  gameOver: GameOverStats | null;
}

export type CritterKind =
  | 'fly'
  | 'firefly'
  | 'dragonfly'
  | 'wasp'
  | 'crab'
  | 'dew';

export type HazardPhase = 'roam' | 'windup' | 'charge' | 'recover' | 'stunned';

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
  phase: HazardPhase;
  phaseTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  hitFlash: number;
  scaleX: number;
  scaleY: number;
  spawnAlpha: number;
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
  caughtIds: number[];
  cooldown: number;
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
  ripples: Ripple[];
  particles: Particle[];
  callouts: FloatingCallout[];
  backdrop: HTMLImageElement | null;
  backdropReady: boolean;
  arenaPadding: number;
}
