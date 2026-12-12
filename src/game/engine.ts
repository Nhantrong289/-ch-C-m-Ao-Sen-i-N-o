import { PondAudio } from './audio';
import { renderPondWorld } from './renderer';
import type {
  BossEntity,
  BossKind,
  Critter,
  CritterKind,
  EnemyProjectile,
  FloatingCallout,
  FrogPlayer,
  GameOverStats,
  GameState,
  HudSnapshot,
  KoiShadow,
  LightningArc,
  LilyPad,
  Particle,
  PlayerUpgrades,
  RenderWorldState,
  Ripple,
  RoundSummaryStats,
  TongueState,
  UpgradeId,
} from './types';
import {
  createInitialUpgrades,
  getGameOverQuip,
  pickUpgradeChoices,
} from './upgrades';

const BACKDROP_URL = '/src/assets/images/lotus_pond_backdrop_1797047002481.jpg';
const BEST_SCORE_KEY = 'ech_com_best_score_v1';
const BEST_WAVE_KEY = 'ech_com_best_wave_v1';

const RIPPLE_POOL_SIZE = 44;
const PARTICLE_POOL_SIZE = 160;
const CALLOUT_POOL_SIZE = 32;
const PROJECTILE_POOL_SIZE = 48;
const LIGHTNING_POOL_SIZE = 16;
const COMBO_WINDOW = 3.2;
const FEVER_DURATION = 6.2;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function lerpAngle(current: number, target: number, factor: number): number {
  const diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * Math.min(1, factor);
}

export class PondGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: HudSnapshot) => void;
  private audio = new PondAudio();
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;

  private width = 1280;
  private height = 720;
  private arenaPadding = 44;
  private time = 0;
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private hurtVignette = 0;
  private swimRippleAccum = 0;
  private ambientRippleAccum = 0;
  private spawnTimer = 0.6;
  private hazardSpawnTimer = 4.2;
  private dewSpawnTimer = 11;
  private nextCritterId = 1;

  private waveBannerText = '';
  private waveBannerTimer = 0;
  private waveBannerDuration = 1.75;

  private state: GameState = 'TITLE_MENU';
  private score = 0;
  private bestScore = 0;
  private bestWave = 1;
  private wave = 1;
  private waveProgress = 0;
  private waveGoal = 11;
  private waveCatches = 0;
  private totalCatches = 0;
  private waspsStunned = 0;
  private bossesDefeated = 0;
  private hp = 3;
  private maxHp = 3;
  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private fever = 0;
  private feverActive = false;
  private feverRemaining = 0;
  private upgrades: PlayerUpgrades = createInitialUpgrades();
  private roundSummary: RoundSummaryStats | null = null;
  private gameOver: GameOverStats | null = null;

  private heldKeys = new Set<string>();
  private tongueBufferTimer = 0;
  private dashBufferTimer = 0;
  private pointerX = 760;
  private pointerY = 380;
  private pointerActive = false;
  private isTouch = false;
  private touchMoveId: number | null = null;
  private touchTargetX = 0;
  private touchTargetY = 0;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchMoved = false;

  private backdrop: HTMLImageElement | null = null;
  private backdropReady = false;

  private player: FrogPlayer;
  private tongue: TongueState;
  private lilyPads: LilyPad[] = [];
  private koi: KoiShadow[] = [];
  private critters: Critter[] = [];
  private boss: BossEntity | null = null;
  private projectiles: EnemyProjectile[] = [];
  private lightningArcs: LightningArc[] = [];
  private ripples: Ripple[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];

  constructor(canvas: HTMLCanvasElement, onHudChange: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Không thể khởi tạo khung vẽ 2D.');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;

    this.loadRecords();
    this.initPools();
    this.player = this.createPlayer(this.width * 0.66, this.height * 0.56);
    this.tongue = this.createTongue();
    this.loadBackdrop();
    this.handleResize();
    this.populatePondDecor();
    this.seedAmbientCritters();
    this.bindEvents();
    this.emitHud();

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private loadRecords(): void {
    try {
      const savedScore = Number(localStorage.getItem(BEST_SCORE_KEY) || '0');
      const savedWave = Number(localStorage.getItem(BEST_WAVE_KEY) || '1');
      if (Number.isFinite(savedScore) && savedScore > 0) this.bestScore = savedScore;
      if (Number.isFinite(savedWave) && savedWave > 1) this.bestWave = savedWave;
    } catch {
      // Ignore storage errors
    }
  }

  private saveRecords(): boolean {
    let isNewBest = false;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      isNewBest = true;
    }
    if (this.wave > this.bestWave) {
      this.bestWave = this.wave;
    }
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      localStorage.setItem(BEST_WAVE_KEY, String(this.bestWave));
    } catch {
      // Ignore storage failures
    }
    return isNewBest;
  }

  private loadBackdrop(): void {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.backdrop = img;
      this.backdropReady = true;
    };
    img.onerror = () => {
      this.backdropReady = false;
    };
    img.src = BACKDROP_URL;
  }

  private initPools(): void {
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      this.ripples.push({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 40,
        alpha: 0,
        lineWidth: 2,
        color: '#D1FAE5',
      });
    }
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 4,
        life: 0,
        maxLife: 0.4,
        color: '#FFFFFF',
        gravity: 0,
        drag: 0.94,
        kind: 'circle',
        rotation: 0,
        rotSpeed: 0,
      });
    }
    for (let i = 0; i < CALLOUT_POOL_SIZE; i++) {
      this.callouts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -40,
        text: '',
        color: '#FEF3C7',
        stroke: '#062013',
        size: 18,
        life: 0,
        maxLife: 0.85,
        scale: 1,
      });
    }
    for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
      this.projectiles.push({
        active: false,
        kind: 'venom',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 7,
        angle: 0,
        life: 0,
        maxLife: 3,
        color: '#C084FC',
        stroke: '#4C1D95',
      });
    }
    for (let i = 0; i < LIGHTNING_POOL_SIZE; i++) {
      this.lightningArcs.push({
        active: false,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        life: 0,
        maxLife: 0.2,
      });
    }
  }

  private createPlayer(x: number, y: number): FrogPlayer {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      angle: -2.4,
      radius: 26,
      scaleX: 1,
      scaleY: 1,
      swimCycle: 0,
      blinkTimer: 2.2,
      blinkDuration: 0,
      cheekPuff: 0,
      hitFlash: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashDuration: 0.21,
      dashCooldown: 0,
      dashMaxCooldown: 1.55,
      dashDirX: 1,
      dashDirY: 0,
      hatTilt: -0.14,
      hatBob: 0,
      shieldActive: false,
      shieldCooldown: 0,
      shieldMaxCooldown: 14,
    };
  }

  private createTongue(): TongueState {
    return {
      active: false,
      phase: 'extend',
      angle: 0,
      length: 0,
      maxLength: 235,
      tipX: 0,
      tipY: 0,
      tipRadius: 20,
      rays: [],
      caughtIds: [],
      cooldown: 0,
      bossHitThisSnap: false,
    };
  }

  private getMaxTongueLength(): number {
    const base = Math.min(270, Math.max(195, Math.min(this.width, this.height) * 0.34));
    const bonus = 1 + this.upgrades.LONG_TONGUE * 0.22 + (this.feverActive ? 0.22 : 0);
    return base * bonus;
  }

  private getTongueTipRadius(): number {
    return 19 * (1 + this.upgrades.WIDE_TIP * 0.26) * (this.feverActive ? 1.28 : 1);
  }

  private getMoveSpeed(): number {
    return 285 * (1 + this.upgrades.SWIFT_SWIM * 0.15) * (this.feverActive ? 1.16 : 1);
  }

  private getDashCooldown(): number {
    return Math.max(0.55, 1.55 * Math.pow(0.78, this.upgrades.SPRING_DASH));
  }

  private getShieldCooldown(): number {
    return Math.max(6, 14 - (this.upgrades.LOTUS_SHIELD - 1) * 3.5);
  }

  private populatePondDecor(): void {
    this.lilyPads = [];
    const anchors = [
      { rx: 0.14, ry: 0.24, r: 44, lotus: true, color: '#F472B6' },
      { rx: 0.21, ry: 0.78, r: 48, lotus: false, color: '#F9A8D4' },
      { rx: 0.84, ry: 0.22, r: 46, lotus: true, color: '#F9A8D4' },
      { rx: 0.87, ry: 0.76, r: 52, lotus: true, color: '#F472B6' },
      { rx: 0.66, ry: 0.56, r: 58, lotus: false, color: '#F472B6' },
      { rx: 0.36, ry: 0.44, r: 40, lotus: false, color: '#F472B6' },
      { rx: 0.53, ry: 0.84, r: 42, lotus: false, color: '#F9A8D4' },
      { rx: 0.56, ry: 0.16, r: 36, lotus: false, color: '#F472B6' },
    ];
    const tints = ['#248252', '#1F7A4C', '#2B8F5B', '#1C6E44'];
    const scaleFactor = clamp(Math.min(this.width, this.height) / 760, 0.72, 1.15);

    anchors.forEach((a, idx) => {
      this.lilyPads.push({
        x: this.width * a.rx,
        y: this.height * a.ry,
        radius: a.r * scaleFactor,
        angle: idx * 0.9,
        notchAngle: (idx * 1.45) % (Math.PI * 2),
        bobPhase: idx * 1.1,
        bobSpeed: 0.8 + (idx % 3) * 0.22,
        hasLotus: a.lotus,
        lotusColor: a.color,
        tint: tints[idx % tints.length],
        ringAlpha: 0,
        depress: 0,
      });
    });

    this.koi = [
      {
        x: this.width * 0.25,
        y: this.height * 0.55,
        angle: 0.4,
        speed: 36,
        turnRate: 0.28,
        turnTimer: 3,
        size: 32,
        tailPhase: 0,
        tint: '#F97316',
      },
      {
        x: this.width * 0.74,
        y: this.height * 0.38,
        angle: 2.5,
        speed: 29,
        turnRate: -0.24,
        turnTimer: 4.1,
        size: 26,
        tailPhase: 2.1,
        tint: '#FBBF24',
      },
      {
        x: this.width * 0.48,
        y: this.height * 0.72,
        angle: -0.9,
        speed: 32,
        turnRate: 0.2,
        turnTimer: 2.6,
        size: 29,
        tailPhase: 4.3,
        tint: '#FB923C',
      },
    ];
  }

  private seedAmbientCritters(): void {
    this.critters = [];
    for (let i = 0; i < 3; i++) this.spawnCritter('fly', true);
    for (let i = 0; i < 2; i++) this.spawnCritter('firefly', true);
    this.spawnCritter('ladybug', true);
    this.spawnCritter('butterfly', true);
    this.spawnCritter('dragonfly', true);
  }

  public startNewGame(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.state = 'PLAYING';
    this.score = 0;
    this.wave = 1;
    this.waveProgress = 0;
    this.waveGoal = 11;
    this.waveCatches = 0;
    this.totalCatches = 0;
    this.waspsStunned = 0;
    this.bossesDefeated = 0;
    this.hp = 3;
    this.maxHp = 3;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.fever = 0;
    this.feverActive = false;
    this.feverRemaining = 0;
    this.upgrades = createInitialUpgrades();
    this.roundSummary = null;
    this.gameOver = null;
    this.boss = null;
    this.hurtVignette = 0;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.tongueBufferTimer = 0;
    this.dashBufferTimer = 0;
    this.heldKeys.clear();
    this.touchMoveId = null;

    this.player = this.createPlayer(this.width * 0.5, this.height * 0.54);
    this.player.angle = -Math.PI * 0.5;
    this.tongue = this.createTongue();
    this.tongue.maxLength = this.getMaxTongueLength();

    this.critters = [];
    this.clearTransientPools();
    this.spawnRipple(this.player.x, this.player.y, 72, '#A7F3D0', 3);

    for (let i = 0; i < 4; i++) this.spawnCritter('fly', true);
    for (let i = 0; i < 2; i++) this.spawnCritter('firefly', true);
    this.spawnCritter('ladybug', true);

    this.spawnTimer = 0.7;
    this.hazardSpawnTimer = 5.5;
    this.dewSpawnTimer = 13;
    this.showWaveBanner('Màn 1');
    this.emitHud();
  }

  public togglePause(): void {
    this.audio.unlock();
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.heldKeys.clear();
      this.touchMoveId = null;
      this.audio.playUiClick();
      this.emitHud();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.audio.playUiClick();
      this.emitHud();
    }
  }

  public pauseSilently(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.heldKeys.clear();
      this.touchMoveId = null;
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.state = 'TITLE_MENU';
    this.heldKeys.clear();
    this.touchMoveId = null;
    this.roundSummary = null;
    this.gameOver = null;
    this.boss = null;
    this.feverActive = false;
    this.fever = 0;
    this.hurtVignette = 0;
    this.waveBannerTimer = 0;
    this.tongue.active = false;
    this.player = this.createPlayer(this.width * 0.66, this.height * 0.56);
    this.clearTransientPools();
    this.seedAmbientCritters();
    this.emitHud();
  }

  public chooseUpgrade(id: UpgradeId): void {
    if (this.state !== 'ROUND_SUMMARY') return;
    this.audio.unlock();
    this.audio.playHeal();
    this.upgrades[id] += 1;

    if (id === 'LOTUS_DEW') {
      if (this.hp >= this.maxHp && this.maxHp < 5) {
        this.maxHp += 1;
        this.hp = this.maxHp;
      } else {
        this.hp = Math.min(this.maxHp, this.hp + 1);
      }
    }

    if (id === 'LOTUS_SHIELD') {
      this.player.shieldMaxCooldown = this.getShieldCooldown();
      this.player.shieldActive = true;
      this.player.shieldCooldown = 0;
    }

    this.player.dashMaxCooldown = this.getDashCooldown();
    this.tongue.maxLength = this.getMaxTongueLength();

    this.wave += 1;
    this.waveProgress = 0;
    this.waveCatches = 0;
    this.roundSummary = null;
    this.state = 'PLAYING';
    this.player.invulnTimer = 1.25;
    this.tongue.active = false;
    this.tongue.cooldown = 0.08;
    this.tongueBufferTimer = 0;
    this.dashBufferTimer = 0;
    this.heldKeys.clear();

    // Clear old hazards and projectiles for a clean wave start
    for (const pr of this.projectiles) pr.active = false;
    this.critters = this.critters.filter(
      (c) => c.kind !== 'wasp' && c.kind !== 'crab' && c.kind !== 'mosquito' && c.kind !== 'beetle'
    );

    const isBossWave = this.wave % 3 === 0;
    if (isBossWave) {
      this.spawnWaveBoss();
      this.waveGoal = this.boss ? this.boss.maxHp : 8;
      this.waveProgress = 0;
      while (this.critters.length < 4) {
        this.spawnCritter(Math.random() < 0.4 ? 'firefly' : 'fly', true);
      }
      this.showWaveBanner(`Màn ${this.wave} · Đụng Độ Boss!`);
    } else {
      this.boss = null;
      this.waveGoal = 11 + (this.wave - 1) * 4;
      while (this.critters.length < 5) {
        this.spawnCritter(Math.random() < 0.32 ? 'firefly' : 'fly', true);
      }
      this.showWaveBanner(`Màn ${this.wave}`);
    }

    this.spawnTimer = 0.55;
    this.hazardSpawnTimer = Math.max(2.2, 4.2 - this.wave * 0.22);
    this.spawnBurst(this.player.x, this.player.y, '#FDE047', 16, 'star', 210);
    this.emitHud();
  }

  private spawnWaveBoss(): void {
    const cycle = Math.floor(this.wave / 3);
    const kind: BossKind = cycle % 2 === 1 ? 'king_crab' : 'queen_wasp';
    const maxHp = (kind === 'king_crab' ? 6 : 8) + cycle * 2;
    const x = this.width * 0.5;
    const y = -70;

    this.boss = {
      kind,
      name: kind === 'king_crab' ? 'Đại Tướng Càng Đỏ' : 'Nữ Hoàng Vò Vẽ',
      subtitle: kind === 'king_crab' ? 'Cua Chúa Thiết Giáp' : 'Ong Chúa Ao Sen',
      x,
      y,
      vx: 0,
      vy: 140,
      radius: kind === 'king_crab' ? 42 : 39,
      angle: Math.PI * 0.5,
      hp: maxHp,
      maxHp,
      phase: 'enter',
      phaseTimer: 1.05,
      attackIndex: 0,
      chargeDirX: 0,
      chargeDirY: 1,
      chargesRemaining: 0,
      summonTimer: 4.5,
      wingPhase: 0,
      hitFlash: 0,
      scaleX: 1,
      scaleY: 1,
      spawnAlpha: 0,
      tongueHitCooldown: 0,
    };

    this.audio.playBossRoar();
    this.addShake(0.36);
  }

  public triggerTouchDash(): void {
    if (this.state !== 'PLAYING') return;
    this.audio.unlock();
    this.dashBufferTimer = 0.14;
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud();
  }

  private clearTransientPools(): void {
    for (const r of this.ripples) r.active = false;
    for (const p of this.particles) p.active = false;
    for (const c of this.callouts) c.active = false;
    for (const pr of this.projectiles) pr.active = false;
    for (const arc of this.lightningArcs) arc.active = false;
  }

  private showWaveBanner(text: string): void {
    this.waveBannerText = text;
    this.waveBannerTimer = this.waveBannerDuration;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener('resize', this.handleResize);
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
    const nextW = Math.max(320, Math.round(rect.width));
    const nextH = Math.max(320, Math.round(rect.height));
    const prevW = this.width;
    const prevH = this.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = nextW;
    this.height = nextH;
    this.arenaPadding = clamp(Math.min(nextW, nextH) * 0.06, 28, 52);

    this.canvas.width = Math.round(nextW * dpr);
    this.canvas.height = Math.round(nextH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (prevW > 0 && prevH > 0 && (prevW !== nextW || prevH !== nextH)) {
      const sx = nextW / prevW;
      const sy = nextH / prevH;
      if (this.state === 'TITLE_MENU') {
        this.player.x = nextW * (nextW < 768 ? 0.5 : 0.68);
        this.player.y = nextH * (nextW < 768 ? 0.78 : 0.56);
      } else {
        this.player.x = clamp(this.player.x * sx, this.arenaPadding, nextW - this.arenaPadding);
        this.player.y = clamp(this.player.y * sy, this.arenaPadding, nextH - this.arenaPadding);
      }
      if (this.boss && this.boss.phase !== 'enter') {
        this.boss.x = clamp(this.boss.x * sx, this.arenaPadding + 30, nextW - this.arenaPadding - 30);
        this.boss.y = clamp(this.boss.y * sy, this.arenaPadding + 40, nextH - this.arenaPadding - 30);
      }
      this.populatePondDecor();
    }
    this.tongue.maxLength = this.getMaxTongueLength();
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.touchMoveId = null;
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.emitHud();
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;
    this.audio.unlock();

    if (code === 'Escape' || code === 'KeyP') {
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.state === 'TITLE_MENU' || this.state === 'GAME_OVER') {
      if (code === 'Enter' || code === 'Space') {
        this.startNewGame();
      }
      return;
    }

    if (this.state === 'ROUND_SUMMARY' && this.roundSummary) {
      if (code === 'Digit1' && this.roundSummary.choices[0]) {
        this.chooseUpgrade(this.roundSummary.choices[0].id);
      } else if (code === 'Digit2' && this.roundSummary.choices[1]) {
        this.chooseUpgrade(this.roundSummary.choices[1].id);
      } else if (code === 'Digit3' && this.roundSummary.choices[2]) {
        this.chooseUpgrade(this.roundSummary.choices[2].id);
      }
      return;
    }

    this.heldKeys.add(code);

    if (this.state === 'PLAYING') {
      if (code === 'Space' || code === 'KeyJ') {
        this.tongueBufferTimer = 0.13;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
        this.dashBufferTimer = 0.13;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const pt = this.getCanvasPoint(e);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    this.pointerActive = true;
    this.isTouch = e.pointerType === 'touch';

    if (this.isTouch && this.touchMoveId === e.pointerId) {
      this.touchTargetX = pt.x;
      this.touchTargetY = pt.y;
      if (dist(pt.x, pt.y, this.touchStartX, this.touchStartY) > 14) {
        this.touchMoved = true;
      }
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    const pt = this.getCanvasPoint(e);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    this.pointerActive = true;
    this.isTouch = e.pointerType === 'touch';

    if (this.state !== 'PLAYING') {
      this.spawnRipple(pt.x, pt.y, 44, 'rgba(209, 250, 229, 0.7)', 2);
      return;
    }

    if (this.isTouch) {
      this.touchMoveId = e.pointerId;
      this.touchStartX = pt.x;
      this.touchStartY = pt.y;
      this.touchTargetX = pt.x;
      this.touchTargetY = pt.y;
      this.touchMoved = false;
      this.player.angle = Math.atan2(pt.y - this.player.y, pt.x - this.player.x);
      this.tongueBufferTimer = 0.13;
    } else if (e.button === 2) {
      this.dashBufferTimer = 0.13;
    } else if (e.button === 0) {
      this.player.angle = Math.atan2(pt.y - this.player.y, pt.x - this.player.x);
      this.tongueBufferTimer = 0.13;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.touchMoveId === e.pointerId) {
      this.touchMoveId = null;
      this.touchMoved = false;
    }
  };

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    if (this.state === 'PAUSED') {
      return;
    }

    this.time += dt;
    this.updateAmbientLife(dt);
    this.updateRipples(dt);
    this.updateParticles(dt);
    this.updateCallouts(dt);
    this.updateLightningArcs(dt);

    if (this.hurtVignette > 0) {
      this.hurtVignette = Math.max(0, this.hurtVignette - dt * 2.4);
    }
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    }
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.8);
    }

    if (this.state === 'TITLE_MENU') {
      this.updateTitleScene(dt);
      return;
    }

    if (this.state !== 'PLAYING') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    if (this.feverActive) {
      this.feverRemaining -= dt;
      this.fever = clamp((this.feverRemaining / FEVER_DURATION) * 100, 0, 100);
      if (Math.random() < dt * 16) {
        this.spawnParticle(
          this.player.x + (Math.random() - 0.5) * 34,
          this.player.y + (Math.random() - 0.5) * 34,
          (Math.random() - 0.5) * 40,
          -30 - Math.random() * 40,
          4.5,
          0.42,
          '#FEF08A',
          'star'
        );
      }
      if (this.feverRemaining <= 0) {
        this.feverActive = false;
        this.feverRemaining = 0;
        this.fever = 0;
      }
    }

    this.updatePlayer(dt);
    this.updateTongue(dt);
    this.updateSpawners(dt);
    this.updateCritters(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateTitleScene(dt: number): void {
    const p = this.player;
    const anchorX = this.width * (this.width < 768 ? 0.5 : 0.66);
    const anchorY = this.height * (this.width < 768 ? 0.78 : 0.56);
    p.x += (anchorX - p.x) * Math.min(1, dt * 4);
    p.y += (anchorY - p.y) * Math.min(1, dt * 4);

    const targetAngle = this.pointerActive
      ? Math.atan2(this.pointerY - p.y, this.pointerX - p.x)
      : -2.55 + Math.sin(this.time * 0.75) * 0.35;
    p.angle = lerpAngle(p.angle, targetAngle, dt * 5);
    this.updateBlinkAndSpring(dt);

    for (let i = 0; i < this.critters.length; i++) {
      this.updatePassiveCritter(this.critters[i], dt);
    }
  }

  private updateAmbientLife(dt: number): void {
    const margin = 90;
    for (const k of this.koi) {
      k.turnTimer -= dt;
      if (k.turnTimer <= 0) {
        k.turnTimer = 2.2 + Math.random() * 3.5;
        k.turnRate = (Math.random() - 0.5) * 0.65;
      }
      k.angle += k.turnRate * dt;
      k.x += Math.cos(k.angle) * k.speed * dt;
      k.y += Math.sin(k.angle) * k.speed * dt;

      if (k.x < -margin) k.x = this.width + margin;
      if (k.x > this.width + margin) k.x = -margin;
      if (k.y < -margin) k.y = this.height + margin;
      if (k.y > this.height + margin) k.y = -margin;
    }

    for (const pad of this.lilyPads) {
      const over = dist(this.player.x, this.player.y, pad.x, pad.y) < pad.radius;
      const target = over && this.player.dashTimer <= 0 ? 1 : 0;
      pad.depress += (target - pad.depress) * Math.min(1, dt * 8);
    }

    this.ambientRippleAccum -= dt;
    if (this.ambientRippleAccum <= 0) {
      this.ambientRippleAccum = 1.15 + Math.random() * 1.4;
      this.spawnRipple(
        80 + Math.random() * Math.max(100, this.width - 160),
        80 + Math.random() * Math.max(100, this.height - 160),
        28 + Math.random() * 24,
        'rgba(204, 251, 241, 0.28)',
        1.5
      );
    }
  }

  private updateBlinkAndSpring(dt: number): void {
    const p = this.player;
    p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
    p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);
    p.cheekPuff = Math.max(0, p.cheekPuff - dt * 2.3);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 6.5);
    p.hatBob += (0 - p.hatBob) * Math.min(1, dt * 10);

    if (p.blinkDuration > 0) {
      p.blinkDuration = Math.max(0, p.blinkDuration - dt);
    } else {
      p.blinkTimer -= dt;
      if (p.blinkTimer <= 0) {
        p.blinkDuration = 0.11;
        p.blinkTimer = 2.4 + Math.random() * 2.8;
      }
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    this.updateBlinkAndSpring(dt);

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (this.tongueBufferTimer > 0) this.tongueBufferTimer = Math.max(0, this.tongueBufferTimer - dt);
    if (this.dashBufferTimer > 0) this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);

    // Shield recharge timer
    if (this.upgrades.LOTUS_SHIELD > 0 && !p.shieldActive) {
      p.shieldCooldown -= dt;
      if (p.shieldCooldown <= 0) {
        p.shieldCooldown = 0;
        p.shieldActive = true;
        this.audio.playHeal();
        this.spawnRipple(p.x, p.y, 64, '#6EE7B7', 2.4);
        this.spawnCallout(p.x, p.y - 34, 'LÁ SEN HỒI!', '#A7F3D0', '#064E3B', 16);
      }
    }

    let inputX = 0;
    let inputY = 0;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inputX -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inputX += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inputY -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inputY += 1;

    if (inputX !== 0 || inputY !== 0) {
      const len = Math.hypot(inputX, inputY);
      inputX /= len;
      inputY /= len;
    } else if (this.isTouch && this.touchMoveId !== null && this.touchMoved) {
      const dx = this.touchTargetX - p.x;
      const dy = this.touchTargetY - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) {
        const pull = Math.min(1, d / 75);
        inputX = (dx / d) * pull;
        inputY = (dy / d) * pull;
      }
    }

    if (this.dashBufferTimer > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      this.dashBufferTimer = 0;
      const hasMove = Math.hypot(inputX, inputY) > 0.15;
      p.dashDirX = hasMove ? inputX : Math.cos(p.angle);
      p.dashDirY = hasMove ? inputY : Math.sin(p.angle);
      const dLen = Math.hypot(p.dashDirX, p.dashDirY) || 1;
      p.dashDirX /= dLen;
      p.dashDirY /= dLen;
      p.dashTimer = p.dashDuration;
      p.dashMaxCooldown = this.getDashCooldown();
      p.dashCooldown = p.dashMaxCooldown;
      p.invulnTimer = Math.max(p.invulnTimer, p.dashDuration + 0.12);
      p.scaleX = 1.34;
      p.scaleY = 0.74;
      p.hatBob = 3.2;
      this.audio.playDash();
      this.spawnRipple(p.x, p.y, 58, 'rgba(236, 253, 245, 0.78)', 3);
      this.spawnBurst(p.x, p.y, '#CCFBF1', 10, 'circle', 150);
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dashSpeed = 760 * (1 + this.upgrades.SPRING_DASH * 0.08);
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;
      if (p.dashTimer === 0) {
        p.scaleX = 0.84;
        p.scaleY = 1.2;
        this.spawnRipple(p.x, p.y, 48, 'rgba(209, 250, 229, 0.65)', 2.4);
        if (this.upgrades.SHOCKWAVE_HOP > 0) {
          this.triggerHopShockwave();
        }
      }
    } else {
      const moveSpeed = this.getMoveSpeed() * (this.tongue.active ? 0.56 : 1);
      const targetVx = inputX * moveSpeed;
      const targetVy = inputY * moveSpeed;
      const accel = inputX !== 0 || inputY !== 0 ? 11.5 : 8.2;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
      p.vy += (targetVy - p.vy) * Math.min(1, dt * accel);
    }

    p.x = clamp(p.x + p.vx * dt, this.arenaPadding, this.width - this.arenaPadding);
    p.y = clamp(p.y + p.vy * dt, this.arenaPadding + 18, this.height - this.arenaPadding);

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 26 && p.dashTimer <= 0) {
      p.swimCycle += dt * (4.5 + speed * 0.032);
      this.swimRippleAccum -= dt;
      if (this.swimRippleAccum <= 0) {
        this.swimRippleAccum = 0.24;
        this.spawnRipple(
          p.x - Math.cos(p.angle) * 14,
          p.y - Math.sin(p.angle) * 14,
          30,
          'rgba(204, 251, 241, 0.36)',
          1.7
        );
      }
    }

    if (!this.tongue.active) {
      if (this.pointerActive && !this.isTouch) {
        const aimAngle = Math.atan2(this.pointerY - p.y, this.pointerX - p.x);
        p.angle = lerpAngle(p.angle, aimAngle, dt * 18);
      } else if (speed > 28) {
        p.angle = lerpAngle(p.angle, Math.atan2(p.vy, p.vx), dt * 14);
      }
    }

    if (this.tongueBufferTimer > 0 && !this.tongue.active && this.tongue.cooldown <= 0) {
      this.tongueBufferTimer = 0;
      this.fireTongue();
    }
  }

  private triggerHopShockwave(): void {
    const p = this.player;
    const radius = 115 + this.upgrades.SHOCKWAVE_HOP * 28;
    this.spawnRipple(p.x, p.y, radius, '#34D399', 4);
    this.spawnBurst(p.x, p.y, '#6EE7B7', 12, 'circle', 210);

    // Clear enemy projectiles caught in shockwave
    for (const pr of this.projectiles) {
      if (pr.active && dist(p.x, p.y, pr.x, pr.y) <= radius) {
        pr.active = false;
        this.spawnBurst(pr.x, pr.y, '#A7F3D0', 4, 'circle', 90);
      }
    }

    // Push & stun nearby hazards
    for (const c of this.critters) {
      if (
        !c.captured &&
        (c.kind === 'wasp' || c.kind === 'crab' || c.kind === 'mosquito' || c.kind === 'beetle')
      ) {
        const d = dist(p.x, p.y, c.x, c.y);
        if (d <= radius + c.radius) {
          const push = Math.atan2(c.y - p.y, c.x - p.x);
          c.vx = Math.cos(push) * 260;
          c.vy = Math.sin(push) * 260;
          if (c.phase !== 'stunned') {
            this.waspsStunned += 1;
            this.stunHazard(c, 'SÓNG CHOÁNG!');
          }
        }
      }
    }
  }

  private fireTongue(): void {
    const p = this.player;
    const twinLevel = this.upgrades.TWIN_TONGUE;
    const offsets =
      twinLevel >= 2 ? [-0.21, 0, 0.21] : twinLevel === 1 ? [-0.14, 0.14] : [0];

    this.tongue.active = true;
    this.tongue.phase = 'extend';
    this.tongue.angle = p.angle;
    this.tongue.length = 12;
    this.tongue.maxLength = this.getMaxTongueLength();
    this.tongue.tipRadius = this.getTongueTipRadius();
    this.tongue.caughtIds = [];
    this.tongue.bossHitThisSnap = false;
    this.tongue.rays = offsets.map((offset) => {
      const a = p.angle + offset;
      return {
        angleOffset: offset,
        angle: a,
        length: 12,
        tipX: p.x + Math.cos(a) * 12,
        tipY: p.y + Math.sin(a) * 12,
      };
    });
    this.tongue.tipX = this.tongue.rays[0].tipX;
    this.tongue.tipY = this.tongue.rays[0].tipY;

    p.scaleX = 1.24;
    p.scaleY = 0.82;
    p.hatTilt = -0.26;
    this.audio.playTongueSnap();
  }

  private updateTongue(dt: number): void {
    const t = this.tongue;
    const p = this.player;
    if (t.cooldown > 0) t.cooldown = Math.max(0, t.cooldown - dt);
    if (!t.active) {
      t.maxLength = this.getMaxTongueLength();
      return;
    }

    const extendSpeed = 1280 * (this.feverActive ? 1.18 : 1);
    const retractSpeed = 1380;

    if (t.phase === 'extend') {
      t.length += extendSpeed * dt;
      if (t.length >= t.maxLength) {
        t.length = t.maxLength;
        t.phase = 'retract';
      }
    } else {
      t.length -= retractSpeed * dt;
      if (t.length <= 12) {
        this.finishTongueRetract();
        return;
      }
    }

    for (let r = 0; r < t.rays.length; r++) {
      const ray = t.rays[r];
      ray.length = t.length;
      ray.tipX = p.x + Math.cos(ray.angle) * t.length;
      ray.tipY = p.y + Math.sin(ray.angle) * t.length;
    }
    t.tipX = p.x + Math.cos(t.angle) * t.length;
    t.tipY = p.y + Math.sin(t.angle) * t.length;

    // Check collisions against critters for every tongue ray
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      if (c.captured) continue;

      let hitRayIndex = -1;
      const hitDist = t.tipRadius + c.radius;
      for (let r = 0; r < t.rays.length; r++) {
        if (dist(t.rays[r].tipX, t.rays[r].tipY, c.x, c.y) <= hitDist) {
          hitRayIndex = r;
          break;
        }
      }
      if (hitRayIndex === -1) continue;

      const isHazard =
        c.kind === 'wasp' || c.kind === 'crab' || c.kind === 'mosquito' || c.kind === 'beetle';

      if (isHazard && c.phase !== 'stunned' && !this.feverActive) {
        if (c.kind === 'mosquito') {
          // Mosquito is agile and frail — direct tongue strike catches it cleanly!
          this.captureCritter(c, hitRayIndex);
        } else if (c.kind === 'beetle') {
          t.phase = 'retract';
          this.spawnBurst(c.x, c.y, '#FDE68A', 9, 'circle', 150);
          this.spawnCallout(c.x, c.y - 22, 'GIÁP CỨNG!', '#FDE68A', '#451A03', 17);
          this.audio.playCrabTelegraph();
          this.addShake(0.22);
          break;
        } else if (c.kind === 'crab') {
          t.phase = 'retract';
          this.spawnBurst(c.x, c.y, '#FCA5A5', 10, 'circle', 160);
          this.spawnCallout(c.x, c.y - 22, 'CỨNG QUÁ!', '#FECACA', '#7F1D1D', 17);
          this.audio.playCrabTelegraph();
          this.addShake(0.24);
          break;
        } else {
          // Wasp stings if poked while angry
          t.phase = 'retract';
          this.spawnBurst(c.x, c.y, '#FCA5A5', 10, 'circle', 160);
          this.spawnCallout(c.x, c.y - 22, 'CHÍCH ĐAU!', '#FCA5A5', '#7F1D1D', 18);
          this.damagePlayer(c.x, c.y);
          break;
        }
      } else {
        this.captureCritter(c, hitRayIndex);
      }
    }

    // Check collision against Boss
    if (this.boss && !t.bossHitThisSnap && this.boss.phase !== 'enter') {
      const b = this.boss;
      for (let r = 0; r < t.rays.length; r++) {
        const ray = t.rays[r];
        if (dist(ray.tipX, ray.tipY, b.x, b.y) <= t.tipRadius + b.radius) {
          t.bossHitThisSnap = true;
          t.phase = 'retract';
          this.hitBossWithTongue(ray.tipX, ray.tipY);
          break;
        }
      }
    }

    // Pull captured critters along their respective tongue ray
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      if (!c.captured) continue;
      const ray = t.rays[c.captureRayIndex] || t.rays[0];
      const pullLen = Math.max(12, t.length - c.captureOffset);
      c.x = p.x + Math.cos(ray.angle) * pullLen;
      c.y = p.y + Math.sin(ray.angle) * pullLen;
    }
  }

  private captureCritter(c: Critter, rayIndex: number): void {
    c.captured = true;
    c.captureRayIndex = rayIndex;
    c.captureOffset = this.tongue.caughtIds.length * 10;
    this.tongue.caughtIds.push(c.id);
    this.spawnParticle(c.x, c.y, 0, 0, c.radius + 6, 0.24, '#FEF9C3', 'ring');
    this.spawnBurst(
      c.x,
      c.y,
      c.kind === 'firefly' ? '#FDE047' : c.kind === 'butterfly' ? '#F5D0FE' : '#ECFDF5',
      6,
      'circle',
      120
    );

    if (this.upgrades.LIGHTNING_TIP > 0 && c.kind !== 'dew') {
      this.triggerChainLightning(c.x, c.y, this.upgrades.LIGHTNING_TIP);
    }
  }

  private triggerChainLightning(fromX: number, fromY: number, level: number): void {
    const maxTargets = level;
    const range = 175 + level * 35;
    let jumps = 0;

    // Chain to non-captured critters or hazards
    for (const other of this.critters) {
      if (jumps >= maxTargets) break;
      if (other.captured || other.kind === 'dew') continue;
      const d = dist(fromX, fromY, other.x, other.y);
      if (d > 10 && d <= range) {
        const isHazard =
          other.kind === 'wasp' ||
          other.kind === 'crab' ||
          other.kind === 'mosquito' ||
          other.kind === 'beetle';
        if (isHazard && other.phase !== 'stunned') {
          this.spawnLightningArc(fromX, fromY, other.x, other.y);
          this.waspsStunned += 1;
          this.stunHazard(other, 'GIẬT SÉT!');
          jumps += 1;
        }
      }
    }

    // Also chain onto Boss if within range and off cooldown
    if (
      jumps < maxTargets &&
      this.boss &&
      this.boss.phase !== 'enter' &&
      this.boss.tongueHitCooldown <= 0 &&
      dist(fromX, fromY, this.boss.x, this.boss.y) <= range + this.boss.radius
    ) {
      this.spawnLightningArc(fromX, fromY, this.boss.x, this.boss.y);
      this.boss.tongueHitCooldown = 0.6;
      this.damageBoss(1, 'SÉT GIẬT -1!');
      jumps += 1;
    }

    if (jumps > 0) {
      this.audio.playZap();
    }
  }

  private hitBossWithTongue(hitX: number, hitY: number): void {
    const b = this.boss;
    if (!b) return;
    if (b.tongueHitCooldown > 0) return;
    b.tongueHitCooldown = 0.25;

    let dmg = 1 + this.upgrades.CRIT_CROWN;
    if (b.phase === 'stunned' || this.feverActive) {
      dmg += 1;
    }

    this.spawnBurst(hitX, hitY, b.phase === 'stunned' ? '#FDE047' : '#FECDD3', 10, 'star', 190);
    if (this.upgrades.LIGHTNING_TIP > 0) {
      this.triggerChainLightning(hitX, hitY, this.upgrades.LIGHTNING_TIP);
    }

    this.damageBoss(dmg, b.phase === 'stunned' ? `CHÍ MẠNG -${dmg}!` : `-${dmg} HP`);
  }

  private damageBoss(amount: number, calloutText: string): void {
    const b = this.boss;
    if (!b) return;

    b.hp = Math.max(0, b.hp - amount);
    b.hitFlash = 0.2;
    b.scaleX = 1.14;
    b.scaleY = 0.88;
    this.waveProgress = Math.max(0, b.maxHp - b.hp);

    this.combo += 1;
    this.comboTimer = COMBO_WINDOW;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    if (!this.feverActive) {
      this.fever = Math.min(100, this.fever + 12 * (1 + this.upgrades.FEVER_BOOST * 0.32));
    }

    this.score += 180 * amount;
    this.audio.playBossHit();
    this.hitstopTimer = 0.045;
    this.addShake(0.32);
    this.spawnCallout(b.x, b.y - b.radius - 20, calloutText, '#FEF08A', '#713F12', 21);

    if (b.hp <= 0) {
      this.defeatBoss();
      return;
    }
    this.emitHud();
  }

  private defeatBoss(): void {
    const b = this.boss;
    if (!b) return;

    this.bossesDefeated += 1;
    const bossBonus = 1200 + this.wave * 200;
    this.score += bossBonus;
    this.audio.playBossDefeat();
    this.hitstopTimer = 0.08;
    this.addShake(0.65);

    this.spawnRipple(b.x, b.y, 180, '#FDE047', 5);
    this.spawnBurst(b.x, b.y, '#FACC15', 28, 'star', 310);
    this.spawnBurst(b.x, b.y, '#F472B6', 18, 'petal', 260);
    this.spawnCallout(b.x, b.y - 30, `HẠ BOSS! +${bossBonus}`, '#FEF08A', '#78350F', 28);

    // Clear enemy projectiles & remaining hazards safely
    for (const pr of this.projectiles) pr.active = false;
    this.critters = [];

    if (this.hp < this.maxHp) {
      this.hp += 1;
    }

    this.boss = null;
    this.completeWave(true);
  }

  private finishTongueRetract(): void {
    const t = this.tongue;
    const p = this.player;
    t.active = false;
    t.cooldown = 0.085;
    p.hatTilt = -0.14;

    if (t.caughtIds.length === 0) return;

    const eaten = this.critters.filter((c) => c.captured);
    this.critters = this.critters.filter((c) => !c.captured);

    let gainedPoints = 0;
    let edibleCount = 0;
    let hasSpecial = false;
    let healed = false;

    for (const c of eaten) {
      if (c.kind === 'dew') {
        healed = true;
        if (this.hp < this.maxHp) {
          this.hp += 1;
          this.spawnCallout(p.x, p.y - 42, '+1 TIM!', '#FBCFE8', '#831843', 22);
        } else {
          gainedPoints += 350;
          this.spawnCallout(p.x, p.y - 42, '+350 ĐẦY TIM!', '#FBCFE8', '#831843', 19);
        }
        this.spawnBurst(p.x, p.y, '#F472B6', 14, 'petal', 180);
        continue;
      }

      edibleCount += 1;
      this.combo += 1;
      this.comboTimer = COMBO_WINDOW;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      const crownBonus = 1 + this.upgrades.CRIT_CROWN * 0.35;
      const comboMult = (1 + Math.min(2.5, (this.combo - 1) * 0.16)) * crownBonus;
      const feverMult = this.feverActive ? 1.5 : 1;
      gainedPoints += Math.round(c.points * comboMult * feverMult);

      if (c.kind === 'firefly') {
        hasSpecial = true;
        p.dashCooldown = 0;
      } else if (c.kind === 'butterfly') {
        hasSpecial = true;
        p.dashCooldown = 0;
        this.comboTimer = COMBO_WINDOW + 1.4;
        this.spawnBurst(p.x, p.y, '#F0ABFC', 14, 'petal', 200);
      } else if (c.kind === 'ladybug') {
        hasSpecial = true;
      } else if (
        c.kind === 'dragonfly' ||
        c.kind === 'wasp' ||
        c.kind === 'crab' ||
        c.kind === 'mosquito' ||
        c.kind === 'beetle'
      ) {
        hasSpecial = true;
      }

      if (!this.feverActive) {
        const baseGain =
          c.kind === 'ladybug'
            ? 30
            : c.kind === 'butterfly'
            ? 26
            : c.kind === 'firefly'
            ? 24
            : c.kind === 'wasp' || c.kind === 'crab' || c.kind === 'beetle'
            ? 28
            : c.kind === 'dragonfly' || c.kind === 'mosquito'
            ? 20
            : 13;
        this.fever = Math.min(
          100,
          this.fever + baseGain * (1 + this.upgrades.FEVER_BOOST * 0.32)
        );
      }
    }

    if (edibleCount >= 2) {
      const bonus = edibleCount === 2 ? 150 : edibleCount === 3 ? 350 : 650;
      gainedPoints += bonus;
      const label =
        edibleCount === 2 ? 'XIÊN ĐÔI!' : edibleCount === 3 ? 'XIÊN BA!' : 'THẦN SẦU!';
      this.spawnCallout(p.x, p.y - 54, label, '#FDE047', '#713F12', 24);
      this.spawnBurst(p.x, p.y, '#FDE047', 16, 'star', 220);
      this.hitstopTimer = 0.045;
      this.addShake(0.32);
    }

    if (gainedPoints > 0) {
      this.score += gainedPoints;
      this.spawnCallout(
        p.x + (Math.random() - 0.5) * 20,
        p.y - 28,
        `+${gainedPoints}`,
        this.feverActive ? '#FEF08A' : '#ECFDF5',
        '#062013',
        edibleCount >= 2 ? 21 : 17
      );
    }

    if (edibleCount > 0) {
      this.totalCatches += edibleCount;
      this.waveCatches += edibleCount;
      if (!this.boss) {
        this.waveProgress = Math.min(this.waveGoal, this.waveProgress + edibleCount);
      }
      p.scaleX = 0.82;
      p.scaleY = 1.24;
      p.cheekPuff = 1;
      this.audio.playCatch(this.combo, hasSpecial, edibleCount);
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
    } else if (healed) {
      this.audio.playHeal();
    }

    if (!this.feverActive && this.fever >= 100) {
      this.feverActive = true;
      this.feverRemaining = FEVER_DURATION;
      this.hitstopTimer = 0.055;
      this.addShake(0.38);
      this.audio.playFeverStart();
      this.spawnRipple(p.x, p.y, 130, '#FDE047', 4);
      this.spawnBurst(p.x, p.y, '#FACC15', 22, 'star', 270);
      this.spawnCallout(p.x, p.y - 68, 'BÙNG NỔ ẾCH VÀNG!', '#FEF08A', '#78350F', 26);
    }

    if (!this.boss && this.waveProgress >= this.waveGoal) {
      this.completeWave(false);
      return;
    }

    this.emitHud();
  }

  private completeWave(wasBossWave: boolean): void {
    const waveBonus = (wasBossWave ? 600 : 250) + this.wave * 150;
    this.score += waveBonus;
    this.saveRecords();
    if (!wasBossWave) {
      this.audio.playWaveClear();
    }
    this.heldKeys.clear();
    this.touchMoveId = null;

    this.roundSummary = {
      completedWave: this.wave,
      nextWave: this.wave + 1,
      waveBonus,
      score: this.score,
      waveCatches: this.waveCatches,
      maxCombo: this.maxCombo,
      wasBossWave,
      choices: pickUpgradeChoices(this.upgrades, this.hp, this.maxHp),
    };
    this.state = 'ROUND_SUMMARY';
    this.emitHud();
  }

  private updateSpawners(dt: number): void {
    const preyCount = this.critters.filter(
      (c) =>
        c.kind === 'fly' ||
        c.kind === 'firefly' ||
        c.kind === 'dragonfly' ||
        c.kind === 'ladybug' ||
        c.kind === 'butterfly'
    ).length;
    const maxPrey = this.boss ? 5 : Math.min(11, 6 + Math.floor(this.wave * 0.7));

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && preyCount < maxPrey) {
      this.spawnTimer = this.boss ? 1.5 : Math.max(0.55, 1.35 - this.wave * 0.07);
      const roll = Math.random();
      let kind: CritterKind = 'fly';
      if (this.wave >= 2 && roll < 0.16) {
        kind = 'butterfly';
      } else if (this.wave >= 2 && roll < 0.34) {
        kind = 'dragonfly';
      } else if (roll < 0.5) {
        kind = 'ladybug';
      } else if (roll < 0.72) {
        kind = 'firefly';
      }
      this.spawnCritter(kind, false);
    }

    if (preyCount < 2) {
      this.spawnCritter('fly', false);
    }

    // Hazards unlock gradually on regular waves (waves 2, 4, 5, 7, ...)
    if (!this.boss && this.wave >= 2) {
      const hazardCount = this.critters.filter(
        (c) => c.kind === 'wasp' || c.kind === 'crab' || c.kind === 'mosquito' || c.kind === 'beetle'
      ).length;
      const maxHazards = Math.min(6, 1 + Math.floor((this.wave - 1) * 0.8));
      this.hazardSpawnTimer -= dt;
      if (this.hazardSpawnTimer <= 0 && hazardCount < maxHazards) {
        this.hazardSpawnTimer = Math.max(2.5, 5.2 - this.wave * 0.3);
        const options: CritterKind[] = ['wasp'];
        if (this.wave >= 2) options.push('mosquito');
        if (this.wave >= 3) options.push('crab');
        if (this.wave >= 4) options.push('beetle');
        const kind = options[Math.floor(Math.random() * options.length)];
        this.spawnCritter(kind, false);
      }
    }

    if (this.hp < this.maxHp) {
      const hasDew = this.critters.some((c) => c.kind === 'dew');
      if (!hasDew) {
        this.dewSpawnTimer -= dt;
        if (this.dewSpawnTimer <= 0) {
          this.dewSpawnTimer = this.boss ? 11 : 15 + Math.random() * 5;
          this.spawnCritter('dew', true);
        }
      }
    }
  }

  private spawnCritter(kind: CritterKind, insidePond: boolean): void {
    const pad = this.arenaPadding + 20;
    let x = this.width * 0.5;
    let y = this.height * 0.5;

    for (let attempt = 0; attempt < 16; attempt++) {
      if (insidePond) {
        x = pad + Math.random() * Math.max(80, this.width - pad * 2);
        y = pad + 26 + Math.random() * Math.max(80, this.height - pad * 2 - 26);
      } else {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) {
          x = pad + Math.random() * (this.width - pad * 2);
          y = pad * 0.5;
        } else if (edge === 1) {
          x = this.width - pad * 0.5;
          y = pad + Math.random() * (this.height - pad * 2);
        } else if (edge === 2) {
          x = pad + Math.random() * (this.width - pad * 2);
          y = this.height - pad * 0.5;
        } else {
          x = pad * 0.5;
          y = pad + Math.random() * (this.height - pad * 2);
        }
      }

      const safeMin =
        kind === 'wasp' || kind === 'crab' || kind === 'mosquito' || kind === 'beetle' ? 230 : 120;
      if (dist(x, y, this.player.x, this.player.y) >= safeMin) {
        break;
      }
    }

    const angleToCenter =
      Math.atan2(this.height * 0.5 - y, this.width * 0.5 - x) + (Math.random() - 0.5) * 1.1;

    const waveSpeedScale = 1 + Math.min(0.48, (this.wave - 1) * 0.055);
    const config: Record<CritterKind, { r: number; speed: number; pts: number }> = {
      fly: { r: 12, speed: 88 * waveSpeedScale, pts: 100 },
      firefly: { r: 13, speed: 74 * waveSpeedScale, pts: 220 },
      dragonfly: { r: 14, speed: 240 * waveSpeedScale, pts: 360 },
      ladybug: { r: 12, speed: 155 * waveSpeedScale, pts: 280 },
      butterfly: { r: 14, speed: 112 * waveSpeedScale, pts: 420 },
      wasp: { r: 16, speed: 108 * waveSpeedScale, pts: 450 },
      crab: { r: 18, speed: 82 * waveSpeedScale, pts: 500 },
      mosquito: { r: 14, speed: 98 * waveSpeedScale, pts: 380 },
      beetle: { r: 18, speed: 92 * waveSpeedScale, pts: 650 },
      dew: { r: 14, speed: 32, pts: 0 },
    };

    const cfg = config[kind];
    this.critters.push({
      id: this.nextCritterId++,
      kind,
      x,
      y,
      vx: Math.cos(angleToCenter) * cfg.speed * 0.5,
      vy: Math.sin(angleToCenter) * cfg.speed * 0.5,
      radius: cfg.r,
      angle: angleToCenter,
      wingPhase: Math.random() * Math.PI * 2,
      life: kind === 'dew' ? 12 : 999,
      bobSeed: Math.random() * Math.PI * 2,
      baseSpeed: cfg.speed,
      points: cfg.pts,
      captured: false,
      captureOffset: 0,
      captureRayIndex: 0,
      phase: 'roam',
      phaseTimer:
        kind === 'dragonfly' || kind === 'ladybug'
          ? 0.8 + Math.random() * 0.7
          : kind === 'mosquito'
          ? 1.9 + Math.random() * 1.1
          : 2.2 + Math.random() * 1.0,
      chargeDirX: Math.cos(angleToCenter),
      chargeDirY: Math.sin(angleToCenter),
      hitFlash: 0,
      scaleX: 1,
      scaleY: 1,
      spawnAlpha: 0,
    });
  }

  private updatePassiveCritter(c: Critter, dt: number): void {
    c.spawnAlpha = Math.min(1, c.spawnAlpha + dt * 3.5);
    c.wingPhase += dt * (c.kind === 'dragonfly' ? 42 : 34);
    const pad = this.arenaPadding + 16;

    if (c.kind === 'fly') {
      c.angle += Math.sin(this.time * 3.1 + c.bobSeed) * 2.4 * dt;
      c.vx = Math.cos(c.angle) * c.baseSpeed;
      c.vy = Math.sin(c.angle) * c.baseSpeed;
    } else if (c.kind === 'firefly') {
      c.angle += Math.sin(this.time * 1.9 + c.bobSeed) * 1.65 * dt;
      c.vx = Math.cos(c.angle) * c.baseSpeed;
      c.vy = Math.sin(c.angle) * c.baseSpeed;
    } else if (c.kind === 'butterfly') {
      c.angle += Math.sin(this.time * 2.4 + c.bobSeed) * 2.6 * dt;
      c.vx = Math.cos(c.angle) * c.baseSpeed;
      c.vy = Math.sin(c.angle) * c.baseSpeed;
    } else if (c.kind === 'ladybug') {
      c.phaseTimer -= dt;
      if (c.phase === 'roam') {
        c.vx *= Math.pow(0.05, dt);
        c.vy *= Math.pow(0.05, dt);
        if (c.phaseTimer <= 0) {
          c.phase = 'charge';
          c.phaseTimer = 0.45 + Math.random() * 0.25;
          c.angle += (Math.random() - 0.5) * 1.6;
          c.vx = Math.cos(c.angle) * c.baseSpeed;
          c.vy = Math.sin(c.angle) * c.baseSpeed;
        }
      } else {
        if (c.phaseTimer <= 0) {
          c.phase = 'roam';
          c.phaseTimer = 0.55 + Math.random() * 0.45;
        }
      }
    } else if (c.kind === 'dragonfly') {
      c.phaseTimer -= dt;
      if (c.phase === 'roam') {
        c.vx *= Math.pow(0.08, dt);
        c.vy *= Math.pow(0.08, dt);
        if (c.phaseTimer <= 0) {
          c.phase = 'charge';
          c.phaseTimer = 0.48 + Math.random() * 0.25;
          const margin = 120;
          const tx = margin + Math.random() * Math.max(80, this.width - margin * 2);
          const ty = margin + Math.random() * Math.max(80, this.height - margin * 2);
          c.angle = Math.atan2(ty - c.y, tx - c.x);
          c.vx = Math.cos(c.angle) * c.baseSpeed;
          c.vy = Math.sin(c.angle) * c.baseSpeed;
        }
      } else if (c.phaseTimer <= 0) {
        c.phase = 'roam';
        c.phaseTimer = 1.05 + Math.random() * 0.65;
      }
    } else if (c.kind === 'dew') {
      c.life -= dt;
      c.angle += dt * 0.5;
      c.vx = Math.cos(this.time * 0.9 + c.bobSeed) * c.baseSpeed;
      c.vy = Math.sin(this.time * 1.1 + c.bobSeed) * c.baseSpeed;
    }

    // Magnet pull upgrade (Nam Châm Phấn Sen)
    if (this.state === 'PLAYING' && this.upgrades.MAGNET_DEW > 0) {
      const pullRadius = 120 + this.upgrades.MAGNET_DEW * 45;
      const d = dist(this.player.x, this.player.y, c.x, c.y);
      if (d > 10 && d < pullRadius) {
        const pullAngle = Math.atan2(this.player.y - c.y, this.player.x - c.x);
        const pullStrength = c.kind === 'dew' ? 140 : 44 + this.upgrades.MAGNET_DEW * 24;
        c.x += Math.cos(pullAngle) * pullStrength * dt;
        c.y += Math.sin(pullAngle) * pullStrength * dt;
      }
    }

    c.x += c.vx * dt;
    c.y += c.vy * dt;

    if (c.x < pad) {
      c.x = pad;
      c.angle = lerpAngle(c.angle, 0, 0.5);
    } else if (c.x > this.width - pad) {
      c.x = this.width - pad;
      c.angle = lerpAngle(c.angle, Math.PI, 0.5);
    }
    if (c.y < pad + 20) {
      c.y = pad + 20;
      c.angle = lerpAngle(c.angle, Math.PI * 0.5, 0.5);
    } else if (c.y > this.height - pad) {
      c.y = this.height - pad;
      c.angle = lerpAngle(c.angle, -Math.PI * 0.5, 0.5);
    }
  }

  private updateCritters(dt: number): void {
    const p = this.player;
    const pad = this.arenaPadding + 10;

    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      if (c.captured) continue;
      if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt * 6);
      c.scaleX += (1 - c.scaleX) * Math.min(1, dt * 10);
      c.scaleY += (1 - c.scaleY) * Math.min(1, dt * 10);

      if (
        c.kind === 'fly' ||
        c.kind === 'firefly' ||
        c.kind === 'dragonfly' ||
        c.kind === 'ladybug' ||
        c.kind === 'butterfly' ||
        c.kind === 'dew'
      ) {
        this.updatePassiveCritter(c, dt);

        if (c.kind === 'dew') {
          if (c.life <= 0) {
            this.critters.splice(i, 1);
            continue;
          }
          if (dist(p.x, p.y, c.x, c.y) <= p.radius + c.radius + 4) {
            this.critters.splice(i, 1);
            this.audio.playHeal();
            this.spawnBurst(p.x, p.y, '#F472B6', 14, 'petal', 180);
            if (this.hp < this.maxHp) {
              this.hp += 1;
              this.spawnCallout(p.x, p.y - 36, '+1 TIM!', '#FBCFE8', '#831843', 22);
            } else {
              this.score += 350;
              this.spawnCallout(p.x, p.y - 36, '+350!', '#FBCFE8', '#831843', 20);
            }
            this.emitHud();
          }
        }
        continue;
      }

      // Hazards: wasp, crab, mosquito, beetle
      c.spawnAlpha = Math.min(1, c.spawnAlpha + dt * 3);
      c.wingPhase += dt * (c.phase === 'windup' || c.phase === 'charge' ? 56 : 36);
      c.phaseTimer -= dt;

      const toPlayerAngle = Math.atan2(p.y - c.y, p.x - c.x);

      if (c.phase === 'roam') {
        const orbitOffset =
          c.kind === 'crab' || c.kind === 'beetle'
            ? Math.PI * 0.35
            : Math.sin(this.time * 1.5 + c.bobSeed) * 0.75;
        const desired = toPlayerAngle + orbitOffset;
        c.angle = lerpAngle(c.angle, desired, dt * 3.2);
        c.vx = Math.cos(c.angle) * c.baseSpeed;
        c.vy = Math.sin(c.angle) * c.baseSpeed;
        c.x = clamp(c.x + c.vx * dt, pad, this.width - pad);
        c.y = clamp(c.y + c.vy * dt, pad + 20, this.height - pad);

        if (c.phaseTimer <= 0 && dist(p.x, p.y, c.x, c.y) < Math.min(this.width, this.height) * 0.7) {
          c.phase = 'windup';
          c.phaseTimer = c.kind === 'mosquito' ? 0.75 : c.kind === 'crab' || c.kind === 'beetle' ? 0.72 : 0.66;
          c.angle = toPlayerAngle;
          c.chargeDirX = Math.cos(toPlayerAngle);
          c.chargeDirY = Math.sin(toPlayerAngle);
          if (c.kind === 'wasp' || c.kind === 'mosquito') this.audio.playWaspTelegraph();
          else this.audio.playCrabTelegraph();
        }
      } else if (c.phase === 'windup') {
        c.x = clamp(c.x - c.chargeDirX * 20 * dt, pad, this.width - pad);
        c.y = clamp(c.y - c.chargeDirY * 20 * dt, pad + 20, this.height - pad);
        if (c.phaseTimer <= 0) {
          if (c.kind === 'mosquito') {
            // Fires toxic venom droplet toward the frog, then dashes back slightly
            this.spawnProjectile(
              'venom',
              c.x + c.chargeDirX * 16,
              c.y + c.chargeDirY * 16,
              c.chargeDirX * 265,
              c.chargeDirY * 265,
              7.5
            );
            c.phase = 'recover';
            c.phaseTimer = 0.9;
            c.vx = -c.chargeDirX * 140;
            c.vy = -c.chargeDirY * 140;
            c.scaleX = 0.85;
            c.scaleY = 1.2;
          } else {
            c.phase = 'charge';
            c.phaseTimer = c.kind === 'crab' || c.kind === 'beetle' ? 0.64 : 0.56;
            const lungeSpeed =
              (c.kind === 'beetle' ? 450 : c.kind === 'crab' ? 430 : 410) *
              (1 + Math.min(0.35, (this.wave - 2) * 0.05));
            c.vx = c.chargeDirX * lungeSpeed;
            c.vy = c.chargeDirY * lungeSpeed;
            c.scaleX = 1.28;
            c.scaleY = 0.78;
            if (c.kind === 'crab' || c.kind === 'beetle') {
              this.spawnRipple(c.x, c.y, 44, 'rgba(254, 202, 202, 0.6)', 2.4);
            }
          }
        }
      } else if (c.phase === 'charge') {
        c.x += c.vx * dt;
        c.y += c.vy * dt;

        const hitWall =
          c.x <= pad || c.x >= this.width - pad || c.y <= pad + 18 || c.y >= this.height - pad;
        if (hitWall) {
          c.x = clamp(c.x, pad, this.width - pad);
          c.y = clamp(c.y, pad + 18, this.height - pad);
          this.stunHazard(c, 'CỤNG BỜ!');
        } else if (c.phaseTimer <= 0) {
          c.phase = 'recover';
          c.phaseTimer = 0.75;
        }
      } else if (c.phase === 'recover') {
        c.vx *= Math.pow(0.05, dt);
        c.vy *= Math.pow(0.05, dt);
        c.x = clamp(c.x + c.vx * dt, pad, this.width - pad);
        c.y = clamp(c.y + c.vy * dt, pad + 20, this.height - pad);
        if (c.phaseTimer <= 0) {
          c.phase = 'roam';
          c.phaseTimer = 1.9 + Math.random() * 1.2;
        }
      } else if (c.phase === 'stunned') {
        c.vx *= Math.pow(0.06, dt);
        c.vy *= Math.pow(0.06, dt);
        c.x = clamp(c.x + c.vx * dt, pad, this.width - pad);
        c.y = clamp(c.y + c.vy * dt, pad + 18, this.height - pad);
        if (c.phaseTimer <= 0) {
          c.phase = 'roam';
          c.phaseTimer = 2.0 + Math.random() * 1.0;
        }
      }

      const hitDist = p.radius + c.radius - 4;
      if (dist(p.x, p.y, c.x, c.y) <= hitDist) {
        if (p.dashTimer > 0 && c.phase !== 'stunned') {
          const pushAngle = Math.atan2(c.y - p.y, c.x - p.x);
          c.vx = Math.cos(pushAngle) * 260;
          c.vy = Math.sin(pushAngle) * 260;
          this.waspsStunned += 1;
          this.stunHazard(c, c.kind === 'beetle' ? 'LẬT NGỬA!' : 'CHOÁNG!');
          this.hitstopTimer = 0.04;
          this.addShake(0.28);
        } else if (this.feverActive) {
          const pushAngle = Math.atan2(c.y - p.y, c.x - p.x);
          c.vx = Math.cos(pushAngle) * 320;
          c.vy = Math.sin(pushAngle) * 320;
          this.stunHazard(c, 'CHOÁNG!');
        } else if (c.phase !== 'stunned' && p.invulnTimer <= 0) {
          this.damagePlayer(c.x, c.y);
          c.phase = 'recover';
          c.phaseTimer = 1.05;
          const away = Math.atan2(c.y - p.y, c.x - p.x);
          c.vx = Math.cos(away) * 190;
          c.vy = Math.sin(away) * 190;
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;
    const p = this.player;
    const pad = this.arenaPadding + 28;

    b.spawnAlpha = Math.min(1, b.spawnAlpha + dt * 2.5);
    b.wingPhase += dt * (b.phase === 'windup_charge' || b.phase === 'charge' ? 54 : 34);
    b.hitFlash = Math.max(0, b.hitFlash - dt * 6);
    b.tongueHitCooldown = Math.max(0, b.tongueHitCooldown - dt);
    b.scaleX += (1 - b.scaleX) * Math.min(1, dt * 10);
    b.scaleY += (1 - b.scaleY) * Math.min(1, dt * 10);
    b.phaseTimer -= dt;

    // Periodic minion summon during boss battle so player keeps combo/fever flowing
    b.summonTimer -= dt;
    if (b.summonTimer <= 0 && b.phase !== 'enter') {
      b.summonTimer = 5.4;
      if (this.critters.length < 7) {
        if (b.kind === 'queen_wasp' && Math.random() < 0.45) {
          this.spawnCritter('wasp', false);
        } else {
          this.spawnCritter(Math.random() < 0.5 ? 'firefly' : 'ladybug', false);
        }
      }
    }

    const toPlayerAngle = Math.atan2(p.y - b.y, p.x - b.x);

    if (b.phase === 'enter') {
      const targetY = this.height * 0.28;
      b.y += (targetY - b.y) * Math.min(1, dt * 3.8);
      b.angle = lerpAngle(b.angle, toPlayerAngle, dt * 4);
      if (b.phaseTimer <= 0) {
        b.phase = 'roam';
        b.phaseTimer = 1.6;
        this.spawnRipple(b.x, b.y, 110, '#FCA5A5', 3.5);
      }
    } else if (b.phase === 'roam') {
      const orbitAngle = toPlayerAngle + Math.PI * 0.25;
      b.angle = lerpAngle(b.angle, toPlayerAngle, dt * 4.2);
      const roamSpeed = b.kind === 'king_crab' ? 88 : 112;
      b.vx = Math.cos(orbitAngle) * roamSpeed;
      b.vy = Math.sin(orbitAngle) * roamSpeed;
      b.x = clamp(b.x + b.vx * dt, pad, this.width - pad);
      b.y = clamp(b.y + b.vy * dt, pad + 24, this.height - pad);

      if (b.phaseTimer <= 0) {
        b.attackIndex = (b.attackIndex + 1) % 2;
        if (b.attackIndex === 0) {
          b.phase = 'windup_charge';
          b.phaseTimer = 0.78;
          b.chargesRemaining = b.kind === 'queen_wasp' ? 2 : 1;
          b.angle = toPlayerAngle;
          b.chargeDirX = Math.cos(toPlayerAngle);
          b.chargeDirY = Math.sin(toPlayerAngle);
          if (b.kind === 'king_crab') this.audio.playCrabTelegraph();
          else this.audio.playWaspTelegraph();
        } else {
          b.phase = 'windup_barrage';
          b.phaseTimer = 0.82;
          b.angle = toPlayerAngle;
          this.audio.playBossRoar();
        }
      }
    } else if (b.phase === 'windup_charge') {
      b.x = clamp(b.x - b.chargeDirX * 18 * dt, pad, this.width - pad);
      b.y = clamp(b.y - b.chargeDirY * 18 * dt, pad + 24, this.height - pad);
      if (b.phaseTimer <= 0) {
        b.phase = 'charge';
        b.phaseTimer = b.kind === 'king_crab' ? 0.72 : 0.6;
        const spd = b.kind === 'king_crab' ? 470 : 510;
        b.vx = b.chargeDirX * spd;
        b.vy = b.chargeDirY * spd;
        b.scaleX = 1.24;
        b.scaleY = 0.8;
        this.spawnRipple(b.x, b.y, 75, 'rgba(254, 202, 202, 0.7)', 3);
      }
    } else if (b.phase === 'charge') {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const hitWall =
        b.x <= pad || b.x >= this.width - pad || b.y <= pad + 20 || b.y >= this.height - pad;
      if (hitWall) {
        b.x = clamp(b.x, pad, this.width - pad);
        b.y = clamp(b.y, pad + 20, this.height - pad);
        this.stunBoss('CỤNG BỜ! x2 ĐAU');
      } else if (b.phaseTimer <= 0) {
        b.chargesRemaining -= 1;
        if (b.chargesRemaining > 0) {
          b.phase = 'windup_charge';
          b.phaseTimer = 0.45;
          b.angle = toPlayerAngle;
          b.chargeDirX = Math.cos(toPlayerAngle);
          b.chargeDirY = Math.sin(toPlayerAngle);
          this.audio.playWaspTelegraph();
        } else {
          b.phase = 'recover';
          b.phaseTimer = 0.95;
        }
      }
    } else if (b.phase === 'windup_barrage') {
      b.angle = lerpAngle(b.angle, toPlayerAngle, dt * 6);
      if (b.phaseTimer <= 0) {
        if (b.kind === 'king_crab') {
          // Fan of 5 crimson bubbles aimed toward player
          const count = 5;
          for (let k = 0; k < count; k++) {
            const a = toPlayerAngle + (k - 2) * 0.24;
            this.spawnProjectile(
              'bubble',
              b.x + Math.cos(a) * b.radius,
              b.y + Math.sin(a) * b.radius,
              Math.cos(a) * 235,
              Math.sin(a) * 235,
              9
            );
          }
        } else {
          // Queen Wasp radial stinger volley
          const count = 8;
          for (let k = 0; k < count; k++) {
            const a = toPlayerAngle + (k / count) * Math.PI * 2;
            this.spawnProjectile(
              'stinger',
              b.x + Math.cos(a) * b.radius,
              b.y + Math.sin(a) * b.radius,
              Math.cos(a) * 255,
              Math.sin(a) * 255,
              7.5
            );
          }
        }
        b.scaleX = 0.85;
        b.scaleY = 1.18;
        b.phase = 'recover';
        b.phaseTimer = 1.05;
      }
    } else if (b.phase === 'recover' || b.phase === 'stunned') {
      b.vx *= Math.pow(0.05, dt);
      b.vy *= Math.pow(0.05, dt);
      b.x = clamp(b.x + b.vx * dt, pad, this.width - pad);
      b.y = clamp(b.y + b.vy * dt, pad + 24, this.height - pad);
      if (b.phaseTimer <= 0) {
        b.phase = 'roam';
        b.phaseTimer = 1.5;
      }
    }

    // Player-Boss body collision
    if (b.phase !== 'enter' && dist(p.x, p.y, b.x, b.y) <= p.radius + b.radius - 6) {
      if (p.dashTimer > 0 && b.phase !== 'stunned') {
        const push = Math.atan2(b.y - p.y, b.x - p.x);
        b.vx = Math.cos(push) * 220;
        b.vy = Math.sin(push) * 220;
        this.waspsStunned += 1;
        this.stunBoss('HÚC CHOÁNG BOSS!');
        this.hitstopTimer = 0.05;
      } else if (this.feverActive && b.phase !== 'stunned') {
        this.stunBoss('ẾCH VÀNG CHOÁNG!');
      } else if (b.phase !== 'stunned' && p.invulnTimer <= 0) {
        this.damagePlayer(b.x, b.y);
      }
    }
  }

  private stunBoss(label: string): void {
    const b = this.boss;
    if (!b) return;
    b.phase = 'stunned';
    b.phaseTimer = 2.6;
    b.hitFlash = 0.24;
    b.scaleX = 0.82;
    b.scaleY = 1.2;
    this.audio.playStun();
    this.addShake(0.42);
    this.spawnBurst(b.x, b.y, '#FEF08A', 14, 'star', 210);
    this.spawnCallout(b.x, b.y - b.radius - 24, label, '#FEF08A', '#713F12', 22);
  }

  private spawnProjectile(
    kind: EnemyProjectile['kind'],
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number
  ): void {
    const slot = this.projectiles.find((pr) => !pr.active);
    if (!slot) return;
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.radius = radius;
    slot.angle = Math.atan2(vy, vx);
    slot.life = 4.2;
    slot.maxLife = 4.2;
    slot.color = kind === 'bubble' ? '#F87171' : kind === 'stinger' ? '#FACC15' : '#C084FC';
    slot.stroke = kind === 'bubble' ? '#7F1D1D' : kind === 'stinger' ? '#111827' : '#4C1D95';
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (
        pr.life <= 0 ||
        pr.x < -20 ||
        pr.x > this.width + 20 ||
        pr.y < -20 ||
        pr.y > this.height + 20
      ) {
        pr.active = false;
        continue;
      }

      if (dist(p.x, p.y, pr.x, pr.y) <= p.radius + pr.radius - 4) {
        pr.active = false;
        if (this.feverActive || p.dashTimer > 0) {
          this.spawnBurst(pr.x, pr.y, '#FEF08A', 6, 'star', 120);
        } else if (p.invulnTimer <= 0) {
          this.damagePlayer(pr.x, pr.y);
        }
      }
    }
  }

  private spawnLightningArc(x1: number, y1: number, x2: number, y2: number): void {
    const slot = this.lightningArcs.find((a) => !a.active);
    if (!slot) return;
    slot.active = true;
    slot.x1 = x1;
    slot.y1 = y1;
    slot.x2 = x2;
    slot.y2 = y2;
    slot.life = 0.22;
    slot.maxLife = 0.22;
  }

  private updateLightningArcs(dt: number): void {
    for (const arc of this.lightningArcs) {
      if (!arc.active) continue;
      arc.life -= dt;
      if (arc.life <= 0) arc.active = false;
    }
  }

  private stunHazard(c: Critter, text: string): void {
    c.phase = 'stunned';
    c.phaseTimer = 3.4;
    c.hitFlash = 0.22;
    c.scaleX = 0.78;
    c.scaleY = 1.24;
    this.audio.playStun();
    this.spawnBurst(c.x, c.y, '#FEF08A', 9, 'star', 160);
    this.spawnCallout(c.x, c.y - 24, text, '#FEF08A', '#713F12', 18);
  }

  private damagePlayer(srcX: number, srcY: number): void {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    // Check Lá Sen Hộ Thể shield first!
    if (p.shieldActive) {
      p.shieldActive = false;
      p.shieldMaxCooldown = this.getShieldCooldown();
      p.shieldCooldown = p.shieldMaxCooldown;
      p.invulnTimer = 1.25;
      p.scaleX = 1.22;
      p.scaleY = 0.82;
      this.audio.playShieldBlock();
      this.addShake(0.28);
      this.spawnRipple(p.x, p.y, 90, '#34D399', 4);
      this.spawnBurst(p.x, p.y, '#6EE7B7', 16, 'petal', 210);
      this.spawnCallout(p.x, p.y - 38, 'LÁ SEN ĐỠ ĐÒN!', '#A7F3D0', '#064E3B', 19);

      // Clear close projectiles on shield pop
      for (const pr of this.projectiles) {
        if (pr.active && dist(p.x, p.y, pr.x, pr.y) < 110) {
          pr.active = false;
        }
      }
      this.emitHud();
      return;
    }

    this.hp = Math.max(0, this.hp - 1);
    this.combo = 0;
    this.comboTimer = 0;
    p.invulnTimer = 1.35;
    p.hitFlash = 0.26;
    p.scaleX = 1.3;
    p.scaleY = 0.72;
    this.hurtVignette = 1;
    this.hitstopTimer = 0.065;
    this.addShake(0.6);
    this.audio.playHurt();

    const away = Math.atan2(p.y - srcY, p.x - srcX);
    p.vx = Math.cos(away) * 320;
    p.vy = Math.sin(away) * 320;

    this.spawnBurst(p.x, p.y, '#FCA5A5', 14, 'circle', 210);
    this.spawnCallout(p.x, p.y - 36, 'ÁI DA! -1 TIM', '#FECACA', '#7F1D1D', 20);

    if (this.hp <= 0) {
      const isNewBest = this.saveRecords();
      this.state = 'GAME_OVER';
      this.heldKeys.clear();
      this.touchMoveId = null;
      this.audio.playGameOver();
      this.gameOver = {
        score: this.score,
        bestScore: this.bestScore,
        isNewBest,
        wave: this.wave,
        bestWave: this.bestWave,
        totalCatches: this.totalCatches,
        maxCombo: this.maxCombo,
        waspsStunned: this.waspsStunned,
        bossesDefeated: this.bossesDefeated,
        quip: getGameOverQuip(this.score, this.wave, this.bossesDefeated),
      };
    }

    this.emitHud();
  }

  private addShake(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  private spawnRipple(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth: number
  ): void {
    const slot = this.ripples.find((r) => !r.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 8;
    slot.maxRadius = maxRadius;
    slot.alpha = 0.75;
    slot.lineWidth = lineWidth;
    slot.color = color;
  }

  private updateRipples(dt: number): void {
    for (const r of this.ripples) {
      if (!r.active) continue;
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.2) + 18 * dt;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius) * 0.65;
      if (r.radius >= r.maxRadius) {
        r.active = false;
      }
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    maxLife: number,
    color: string,
    kind: Particle['kind']
  ): void {
    const slot = this.particles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.radius = radius;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.color = color;
    slot.outline = '#082517';
    slot.gravity = 0;
    slot.drag = 0.08;
    slot.kind = kind;
    slot.rotation = Math.random() * Math.PI * 2;
    slot.rotSpeed = (Math.random() - 0.5) * 9;
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    kind: Particle['kind'],
    maxSpeed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = maxSpeed * (0.4 + Math.random() * 0.6);
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        4 + Math.random() * 4,
        0.34 + Math.random() * 0.24,
        color,
        kind
      );
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vx *= Math.pow(p.drag, dt);
      p.vy *= Math.pow(p.drag, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotSpeed * dt;
    }
  }

  private spawnCallout(
    x: number,
    y: number,
    text: string,
    color: string,
    stroke: string,
    size: number
  ): void {
    const slot = this.callouts.find((c) => !c.active);
    if (!slot) return;
    slot.active = true;
    slot.x = clamp(x, 80, this.width - 80);
    slot.y = clamp(y, 70, this.height - 50);
    slot.vy = -52;
    slot.text = text;
    slot.color = color;
    slot.stroke = stroke;
    slot.size = size;
    slot.life = 0.92;
    slot.maxLife = 0.92;
    slot.scale = 1;
  }

  private updateCallouts(dt: number): void {
    for (const c of this.callouts) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        continue;
      }
      c.y += c.vy * dt;
      c.vy *= Math.pow(0.28, dt);
    }
  }

  private emitHud(): void {
    const p = this.player;
    const dashReadyRatio =
      p.dashCooldown <= 0 ? 1 : clamp(1 - p.dashCooldown / p.dashMaxCooldown, 0, 1);

    this.onHudChange({
      state: this.state,
      score: this.score,
      bestScore: this.bestScore,
      bestWave: this.bestWave,
      wave: this.wave,
      waveProgress: this.waveProgress,
      waveGoal: this.waveGoal,
      hp: this.hp,
      maxHp: this.maxHp,
      combo: this.combo,
      comboTimerRatio: this.combo > 0 ? clamp(this.comboTimer / COMBO_WINDOW, 0, 1) : 0,
      fever: Math.round(this.fever),
      feverActive: this.feverActive,
      feverRemaining: this.feverRemaining,
      dashReadyRatio,
      dashCooldownRemaining: p.dashCooldown,
      shieldReady: p.shieldActive,
      shieldCooldownRemaining: Math.max(0, p.shieldCooldown),
      hasShieldUpgrade: this.upgrades.LOTUS_SHIELD > 0,
      isMuted: this.audio.isMuted(),
      boss: this.boss
        ? {
            name: this.boss.name,
            subtitle: this.boss.subtitle,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            stunned: this.boss.phase === 'stunned',
          }
        : null,
      roundSummary: this.roundSummary,
      gameOver: this.gameOver,
    });
  }

  private render(): void {
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 14;
    const shakeX = (Math.random() - 0.5) * 2 * shakeMag;
    const shakeY = (Math.random() - 0.5) * 2 * shakeMag;

    let bannerAlpha = 0;
    if (this.waveBannerTimer > 0) {
      const elapsed = this.waveBannerDuration - this.waveBannerTimer;
      if (elapsed < 0.22) bannerAlpha = elapsed / 0.22;
      else if (this.waveBannerTimer < 0.45) bannerAlpha = this.waveBannerTimer / 0.45;
      else bannerAlpha = 1;
    }

    const world: RenderWorldState = {
      width: this.width,
      height: this.height,
      time: this.time,
      gameState: this.state,
      pointerX: this.pointerX,
      pointerY: this.pointerY,
      pointerActive: this.pointerActive,
      isTouch: this.isTouch,
      shakeX,
      shakeY,
      feverActive: this.feverActive,
      feverRemaining: this.feverRemaining,
      hurtVignette: this.hurtVignette,
      waveBannerText: this.waveBannerText,
      waveBannerAlpha: bannerAlpha,
      player: this.player,
      tongue: this.tongue,
      lilyPads: this.lilyPads,
      koi: this.koi,
      critters: this.critters,
      boss: this.boss,
      projectiles: this.projectiles,
      lightningArcs: this.lightningArcs,
      ripples: this.ripples,
      particles: this.particles,
      callouts: this.callouts,
      backdrop: this.backdrop,
      backdropReady: this.backdropReady,
      arenaPadding: this.arenaPadding,
    };

    renderPondWorld(this.ctx, world);
  }
}
