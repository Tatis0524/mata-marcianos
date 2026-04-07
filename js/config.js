/**
 * @fileoverview Configuración global del juego "Mata Murciélagos"
 * @description Constantes y configuraciones centralizadas para facilitar el ajuste del juego
 * @version 3.0.0
 */

export const CONFIG = {
  // Configuración del canvas
  canvas: {
    width: 600,
    height: 650,
    backgroundColor: '#0a0a1a'
  },

  // Tamaños de canvas disponibles
  canvasSizes: [
    { label: 'Pequeno (600x650)', width: 600, height: 650 },
    { label: 'Mediano (800x700)', width: 800, height: 700 },
    { label: 'Grande (1000x800)', width: 1000, height: 800 },
    { label: 'Muy Grande (1200x900)', width: 1200, height: 900 }
  ],

  // Estados del juego
  states: {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver',
    VICTORY: 'victory',
    ENTERING_NAME: 'enteringName',
    ENTERING_NAME_START: 'enteringNameStart',
    SETTINGS: 'settings',
    INSTRUCTIONS: 'instructions',
    CONTROLS: 'controls',
    CONFIRM_MENU: 'confirmMenu'
  },

  // Configuración del jugador
  player: {
    initialLives: 3,
    speed: 3,
    marginBottom: 10,
    defaultHeight: 66,
    invincibilityDuration: 2000,
    shotDelay: 500
  },

  // Configuración de enemigos por nivel (dificultad progresiva)
// DESPUÉS
  levels: [
      { enemies: 3, enemyLife: 1, enemyShots: 2, enemySpeed: 1.0, bossLife: 5,  bossShots: 10, shotSpeed: 1.5 },
      { enemies: 5, enemyLife: 2, enemyShots: 3, enemySpeed: 1.5, bossLife: 7,  bossShots: 15, shotSpeed: 2.0 },
      { enemies: 7, enemyLife: 2, enemyShots: 4, enemySpeed: 2.0, bossLife: 9,  bossShots: 20, shotSpeed: 2.5 },
      { enemies: 9, enemyLife: 3, enemyShots: 5, enemySpeed: 2.5, bossLife: 11, bossShots: 25, shotSpeed: 3.0 },
      { enemies: 12, enemyLife: 3, enemyShots: 6, enemySpeed: 3.0, bossLife: 13, bossShots: 30, shotSpeed: 3.5 },
    ],

  // Configuración de dificultad seleccionable
  difficultySettings: {
    easy: { lifeMultiplier: 0.5, speedMultiplier: 0.7, shotsMultiplier: 0.5, label: 'Facil' },
    normal: { lifeMultiplier: 1, speedMultiplier: 1, shotsMultiplier: 1, label: 'Normal' },
    hard: { lifeMultiplier: 1.5, speedMultiplier: 1.3, shotsMultiplier: 1.5, label: 'Dificil' }
  },

  // Configuración de enemigos
  enemy: {
    initialSpeed: 1.0,
    initialLife: 1,
    initialShots: 2,
    minHorizontalOffset: 100,
    maxHorizontalOffset: 400,
    totalEnemies: 3,
    pointsPerKill: 10
  },

  // Configuración del jefe final
  boss: {
    life: 5,
    shots: 10,
    speed: 0.3,
    pointsPerKill: 50
  },

  // Configuración de disparos
  shots: {
    speed: 5,
    playerShotDelay: 250
  },

  // Configuración de niveles y dificultad
  difficulty: {
    lifeIncreasePerLevel: 1,
    shotsIncreasePerLevel: 1,
    speedIncreasePerLevel: 0.1,
    maxSpeedMultiplier: 2
  },

  // Configuración de power-ups
  powerUps: {
    spawnChance: 0.15,
    duration: 10000,
    speed: 2,
    types: {
      RAPID_FIRE: 'rapidFire',
      SHIELD: 'shield',
      EXTRA_LIFE: 'extraLife',
      DOUBLE_DAMAGE: 'doubleDamage'
    }
  },

  // Configuración de almacenamiento
  storage: {
    key: 'mataMurcielagos_scores',
    settingsKey: 'mataMurcielagos_settings',
    maxScores: 30
  },

  // Configuración de sonidos
  sounds: {
    enabled: true,
    volume: {
      master: 0.7,
      effects: 0.8,
      music: 0.4
    }
  },

  // Mapeo de teclas por defecto
  defaultKeys: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    fire: ['Space'],
    pause: ['KeyP', 'Escape'],
    enter: ['Enter']
  },

  // Mapeo de teclas actual (se puede modificar)
  keys: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    fire: ['Space'],
    pause: ['KeyP', 'Escape'],
    enter: ['Enter']
  },

  // Configuración de colisiones
  collision: {
    playerPadding: 5,
    enemyPadding: 5,
    shotPadding: 2
  },

  // Configuración visual
  ui: {
    colors: {
      primary: '#00ff88',
      secondary: '#ff6b6b',
      accent: '#4ecdc4',
      text: '#ffffff',
      textSecondary: '#aaaaaa',
      danger: '#ff4444',
      warning: '#ffaa00',
      success: '#44ff44',
      background: '#0a0a1a',
      overlay: 'rgba(0, 0, 0, 0.8)'
    },
    fonts: {
      main: 'Arial, sans-serif',
      title: 'Impact, Arial Black, sans-serif'
    },
    healthBar: {
      width: 150,
      height: 20,
      x: 20,
      y: 15
    }
  }
};

/**
 * Rutas de los assets del juego
 */
export const ASSETS = {
  images: {
    player: 'images/bueno.png',
    playerDead: 'images/bueno_muerto.png',
    playerShot: 'images/disparo_bueno.png',
    enemyShot: 'images/disparo_malo.png',
    backgroundMain: 'images/fondovertical.png',
    backgroundBoss: 'images/fondovertical_jefe.png',
    enemyDead: 'images/malo_muerto.png',
    bossDead: 'images/jefe_muerto.png',
    logo: 'images/autentia.png'
  },
  enemyFrames: Array.from({ length: 6 }, (_, i) => `images/malo${i + 1}.png`),
  bossFrames: Array.from({ length: 6 }, (_, i) => `images/jefe${i + 1}.png`),
  powerUpImages: {
    rapidFire: 'images/powerup_rapid.png',
    shield: 'images/powerup_shield.png',
    extraLife: 'images/powerup_life.png',
    doubleDamage: 'images/powerup_damage.png'
  }
};

export default CONFIG;
