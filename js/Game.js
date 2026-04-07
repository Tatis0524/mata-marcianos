/**
 * @fileoverview Clase principal del juego
 * @description Orquesta todos los sistemas y maneja el game loop
 * @version 4.0.0
 */

import { CONFIG, ASSETS } from './config.js';
import { Player } from './entities/Player.js';
import { Bat, Boss } from './entities/Enemy.js';
import { PowerUp } from './entities/PowerUp.js';
import { Renderer } from './systems/Renderer.js';
import { inputManager } from './systems/InputManager.js';
import { soundManager } from './systems/SoundManager.js';
import { storageManager } from './systems/StorageManager.js';
import { loadImage, loadImages, checkCollision } from './utils.js';

/**
 * Clase principal que controla el juego
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas - Canvas del juego
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    
    // Estado del juego
    this.state = CONFIG.states.MENU;
    this.isRunning = false;
    this.isPaused = false;
    
    // Entidades
    this.player = null;
    this.currentEnemy = null;
    this.enemies = [];
    this.playerShots = [];
    this.enemyShots = [];
    this.powerUps = [];
    
    // Progresion
    this.level = 1;
    this.maxLevel = CONFIG.levels.length;
    this.enemyCount = 0;
    this.totalEnemies = CONFIG.levels[0].enemies;
    this.enemiesKilled = 0;
    
    // Imagenes
    this.images = {};
    
    // Timing
    this.lastTime = 0;
    this.deltaTime = 0;
    this.animationFrameId = null;
    
    // Entrada de nombre
    this.playerName = '';
    this.isEnteringName = false;
    
    // Configuracion
    this.settings = this.loadSettings();
    this.selectedMenuOption = 0;
    this.selectedSettingsOption = 0;
    this.selectedControlOption = 0;
    this.selectedGameOverOption = 0;
    this.waitingForKey = null;
    
    // Transicion entre niveles
    this.levelTransitionTimer = 0;
    this.isLevelTransition = false;
    
    // Animacion de muerte
    this.deathAnimationTimer = 0;
    this.showingDeathAnimation = false;
    
    // Bind de metodos
    this.gameLoop = this.gameLoop.bind(this);
    this.handleClick = this.handleClick.bind(this);
    this.handleKeyPress = this.handleKeyPress.bind(this);
  }

  /**
   * Carga la configuracion guardada
   */
  loadSettings() {
    try {
      const saved = localStorage.getItem(CONFIG.storage.settingsKey);
      if (saved) {
        const settings = JSON.parse(saved);
        // Asegurar que soundEnabled se preserve
        return {
          difficulty: settings.difficulty || 'normal',
          masterVolume: settings.masterVolume ?? 0.7,
          effectsVolume: settings.effectsVolume ?? 0.8,
          musicVolume: settings.musicVolume ?? 0.4,
          soundEnabled: settings.soundEnabled ?? true,
          canvasSize: settings.canvasSize || 0
        };
      }
    } catch (e) {
      console.warn('Error loading settings:', e);
    }
    return {
      difficulty: 'normal',
      masterVolume: 0.7,
      effectsVolume: 0.8,
      musicVolume: 0.4,
      soundEnabled: true,
      canvasSize: 0
    };
  }

  /**
   * Guarda la configuracion
   */
  saveSettings() {
    try {
      localStorage.setItem(CONFIG.storage.settingsKey, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Error saving settings:', e);
    }
  }

  /**
   * Inicializa el juego
   */
  async init() {
    try {
      // Inicializar sistemas primero
      inputManager.init();
      await soundManager.init();
      
      // Aplicar configuracion de volumen y sonido
      if (!this.settings.soundEnabled) {
        soundManager.setEnabled(false);
      }
      soundManager.setMasterVolume(this.settings.masterVolume);
      soundManager.setEffectsVolume(this.settings.effectsVolume);
      soundManager.setMusicVolume(this.settings.musicVolume);
      
      // Aplicar tamano de canvas
      this.applyCanvasSize(this.settings.canvasSize);
      
      // Migrar datos antiguos de localStorage
      storageManager.migrateOldData();
      
      // Configurar callbacks de input
      inputManager.onPause(() => this.togglePause());
      inputManager.onEnter(() => this.handleEnter());
      
      // Event listeners
      this.canvas.addEventListener('click', this.handleClick);
      document.addEventListener('keypress', this.handleKeyPress);
      document.addEventListener('keydown', this.handleKeyDown.bind(this));
      
      // Iniciar el loop del juego ANTES de cargar assets
      this.isRunning = true;
      this.lastTime = performance.now();
      this.state = CONFIG.states.MENU;
      this.assetsLoaded = false;
      this.gameLoop();
      
      // Cargar imagenes en segundo plano
      await this.loadAssets();
      this.assetsLoaded = true;
      
      // Iniciar musica de fondo si el sonido esta habilitado
      if (this.settings.soundEnabled) {
        soundManager.startBackgroundMusic();
      }
      
    } catch (error) {
      console.error('Error inicializando el juego:', error);
      this.assetsLoaded = false;
    }
  }

  /**
   * Aplica el tamano de canvas seleccionado
   */
  applyCanvasSize(sizeIndex) {
    const sizes = CONFIG.canvasSizes;
    const size = sizes[sizeIndex] || sizes[0];
    
    this.canvas.width = size.width;
    this.canvas.height = size.height;
    
    // Actualizar renderer
    this.renderer.resize(size.width, size.height);
  }

  /**
   * Maneja teclas especiales (keydown)
   */
  handleKeyDown(event) {
    // Entrada de nombre al inicio
    if (this.state === CONFIG.states.ENTERING_NAME_START) {
      if (event.key === 'Backspace') {
        event.preventDefault();
        this.playerName = this.playerName.slice(0, -1);
      }
      return;
    }
    
    // Entrada de nombre para record
    if (this.state === CONFIG.states.ENTERING_NAME) {
      if (event.key === 'Backspace') {
        event.preventDefault();
        this.playerName = this.playerName.slice(0, -1);
      }
      return;
    }
    
    // Navegacion en menu
    if (this.state === CONFIG.states.MENU) {
      if (event.code === 'ArrowUp') {
        event.preventDefault();
        this.selectedMenuOption = Math.max(0, this.selectedMenuOption - 1);
        soundManager.play('menuSelect');
      } else if (event.code === 'ArrowDown') {
        event.preventDefault();
        this.selectedMenuOption = Math.min(3, this.selectedMenuOption + 1);
        soundManager.play('menuSelect');
      } else if (event.code === 'Digit1') {
        this.selectedMenuOption = 0;
        this.handleMenuSelection();
      } else if (event.code === 'Digit2') {
        this.selectedMenuOption = 1;
        this.handleMenuSelection();
      } else if (event.code === 'Digit3') {
        this.selectedMenuOption = 2;
        this.handleMenuSelection();
      } else if (event.code === 'Digit4') {
        this.selectedMenuOption = 3;
        this.handleMenuSelection();
      }
      return;
    }
    
    // Navegacion en Game Over
    if (this.state === CONFIG.states.GAME_OVER || this.state === CONFIG.states.VICTORY) {
      if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
        event.preventDefault();
        this.selectedGameOverOption = this.selectedGameOverOption === 0 ? 1 : 0;
        soundManager.play('menuSelect');
      }
      return;
    }
    
    // Navegacion en configuracion
    if (this.state === CONFIG.states.SETTINGS) {
      if (event.code === 'ArrowUp') {
        event.preventDefault();
        this.selectedSettingsOption = Math.max(0, this.selectedSettingsOption - 1);
        soundManager.play('menuSelect');
      } else if (event.code === 'ArrowDown') {
        event.preventDefault();
        this.selectedSettingsOption = Math.min(6, this.selectedSettingsOption + 1);
        soundManager.play('menuSelect');
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault();
        this.adjustSetting(-1);
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        this.adjustSetting(1);
      } else if (event.code === 'Escape') {
        event.preventDefault();
        this.state = CONFIG.states.MENU;
        soundManager.play('menuSelect');
      }
      return;
    }
    
    // Navegacion en controles
    if (this.state === CONFIG.states.CONTROLS) {
      if (this.waitingForKey) {
        return;
      }
      
      if (event.code === 'ArrowUp') {
        event.preventDefault();
        this.selectedControlOption = Math.max(0, this.selectedControlOption - 1);
        soundManager.play('menuSelect');
      } else if (event.code === 'ArrowDown') {
        event.preventDefault();
        this.selectedControlOption = Math.min(7, this.selectedControlOption + 1);
        soundManager.play('menuSelect');
      } else if (event.code === 'Escape') {
        event.preventDefault();
        this.state = CONFIG.states.SETTINGS;
        soundManager.play('menuSelect');
      }
      return;
    }

    // Tecla M para volver al menu durante el juego
    if (
      (this.state === CONFIG.states.PLAYING || this.state === CONFIG.states.PAUSED) &&
      event.code === 'KeyM'
    ) {
      this.state = CONFIG.states.CONFIRM_MENU;
      return;
    }

    // Confirmacion de menu
    if (this.state === CONFIG.states.CONFIRM_MENU) {
      if (event.code === 'Enter') {
        this.enemies = [];
        this.playerShots = [];
        this.enemyShots = [];
        this.powerUps = [];
        this.showMenu();
      } else if (event.code === 'Escape') {
        this.state = CONFIG.states.PLAYING;
      }
      return;
    }
    
    // Instrucciones
    if (this.state === CONFIG.states.INSTRUCTIONS) {
      if (event.code === 'Escape' || event.code === 'Enter') {
        event.preventDefault();
        this.state = CONFIG.states.MENU;
        soundManager.play('menuSelect');
      }
      return;
    }
  }

  /**
   * Ajusta una configuracion
   */
  adjustSetting(direction) {
    const options = ['master', 'effects', 'music', 'difficulty', 'canvasSize', 'controls', 'back'];
    const option = options[this.selectedSettingsOption];
    
    switch (option) {
      case 'master':
        this.settings.masterVolume = Math.max(0, Math.min(1, this.settings.masterVolume + direction * 0.1));
        soundManager.setMasterVolume(this.settings.masterVolume);
        this.saveSettings();
        soundManager.play('menuSelect');
        break;
      case 'effects':
        this.settings.effectsVolume = Math.max(0, Math.min(1, this.settings.effectsVolume + direction * 0.1));
        soundManager.setEffectsVolume(this.settings.effectsVolume);
        this.saveSettings();
        soundManager.play('menuSelect');
        break;
      case 'music':
        this.settings.musicVolume = Math.max(0, Math.min(1, this.settings.musicVolume + direction * 0.1));
        soundManager.setMusicVolume(this.settings.musicVolume);
        this.saveSettings();
        break;
      case 'difficulty':
        const difficulties = ['easy', 'normal', 'hard'];
        const currentIndex = difficulties.indexOf(this.settings.difficulty);
        const newIndex = Math.max(0, Math.min(difficulties.length - 1, currentIndex + direction));
        this.settings.difficulty = difficulties[newIndex];
        this.saveSettings();
        soundManager.play('menuSelect');
        break;
      case 'canvasSize':
        const maxSize = CONFIG.canvasSizes.length - 1;
        this.settings.canvasSize = Math.max(0, Math.min(maxSize, this.settings.canvasSize + direction));
        this.applyCanvasSize(this.settings.canvasSize);
        this.saveSettings();
        soundManager.play('menuSelect');
        break;
    }
  }

  /**
   * Carga todos los assets del juego
   */
  async loadAssets() {
    try {
      const [
        playerImg,
        playerDeadImg,
        playerShotImg,
        enemyShotImg,
        bgMain,
        bgBoss,
        enemyDead,
        bossDead
      ] = await loadImages([
        ASSETS.images.player,
        ASSETS.images.playerDead,
        ASSETS.images.playerShot,
        ASSETS.images.enemyShot,
        ASSETS.images.backgroundMain,
        ASSETS.images.backgroundBoss,
        ASSETS.images.enemyDead,
        ASSETS.images.bossDead
      ]);
      
      this.images.player = { normal: playerImg, dead: playerDeadImg };
      this.images.playerShot = playerShotImg;
      this.images.enemyShot = enemyShotImg;
      
      const enemyFrames = await loadImages(ASSETS.enemyFrames);
      const bossFrames = await loadImages(ASSETS.bossFrames);
      
      this.images.enemy = { animation: enemyFrames, killed: enemyDead };
      this.images.boss = { animation: bossFrames, killed: bossDead };
      
      this.renderer.setBackgrounds(bgMain, bgBoss);
    } catch (error) {
      console.error('Error cargando assets:', error);
      this.createPlaceholderAssets();
    }
  }

  /**
   * Crea assets placeholder si no se pueden cargar las imagenes
   */
  createPlaceholderAssets() {
    const createPlaceholder = (width, height, color) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
      const img = new Image();
      img.src = canvas.toDataURL();
      return img;
    };
    
    this.images.player = {
      normal: createPlaceholder(60, 66, '#00ff88'),
      dead: createPlaceholder(60, 66, '#ff4444')
    };
    this.images.playerShot = createPlaceholder(10, 20, '#00ffff');
    this.images.enemyShot = createPlaceholder(10, 20, '#ff0000');
    
    const enemyFrames = [];
    const bossFrames = [];
    for (let i = 0; i < 6; i++) {
      enemyFrames.push(createPlaceholder(50, 50, '#8844ff'));
      bossFrames.push(createPlaceholder(100, 100, '#ff4444'));
    }
    
    this.images.enemy = {
      animation: enemyFrames,
      killed: createPlaceholder(50, 50, '#444444')
    };
    this.images.boss = {
      animation: bossFrames,
      killed: createPlaceholder(100, 100, '#444444')
    };
  }

  /**
   * Game loop principal
   */
  gameLoop(currentTime = performance.now()) {
    if (!this.isRunning) return;
    
    this.deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    this.deltaTime = Math.min(this.deltaTime, 0.1);
    
    this.update(currentTime);
    this.render();
    
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  }

  /**
   * Actualiza el estado del juego
   */
  update(currentTime) {
    switch (this.state) {
      case CONFIG.states.PLAYING:
        if (!this.isPaused && !this.isLevelTransition && !this.showingDeathAnimation) {
          this.updatePlaying(currentTime);
        }
        break;
    }
    
    // Manejar transicion de nivel
    if (this.isLevelTransition) {
      this.levelTransitionTimer -= this.deltaTime * 1000;
      if (this.levelTransitionTimer <= 0) {
        this.isLevelTransition = false;
        this.startNextLevel();
      }
    }
    
    // Manejar animacion de muerte
    if (this.showingDeathAnimation) {
      this.deathAnimationTimer -= this.deltaTime * 1000;
      if (this.deathAnimationTimer <= 0) {
        this.showingDeathAnimation = false;
        this.finishGameOver();
      }
    }
  }

  /**
   * Actualiza el estado durante el juego
   */
  updatePlaying(currentTime) {
    const movement = inputManager.getMovementState();
    Object.entries(movement).forEach(([direction, isMoving]) => {
      this.player.setMovement(direction, isMoving);
    });
    
    if (inputManager.isFiring()) {
      const shot = this.player.shoot(currentTime, this.images.playerShot);
      if (shot) {
        this.playerShots.push(shot);
        soundManager.play('playerShoot');
      }
    }
    
    this.player.update(this.deltaTime, currentTime);
    
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (!enemy.isDead) {
        const enemyShot = enemy.update(this.deltaTime);
        if (enemyShot) {
          this.enemyShots.push(enemyShot);
          soundManager.play('enemyShoot');
        }
        if (enemy.isOutOfScreen()) {
          this.enemies.splice(i, 1);
          this.enemyEscapedOne();
        }
      }
    }
    this.currentEnemy = this.enemies[0] || null;
    
    this.updatePlayerShots();
    this.updateEnemyShots();
    this.updatePowerUps(currentTime);
    this.checkPlayerEnemyCollision();
  }

  /**
   * Actualiza los disparos del jugador
   */
  updatePlayerShots() {
    for (let i = this.playerShots.length - 1; i >= 0; i--) {
      const shot = this.playerShots[i];
      shot.update(this.deltaTime);
      
      if (shot.isOutOfScreen(this.canvas.height)) {
        this.playerShots.splice(i, 1);
        continue;
      }
      
      let hit = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const enemy = this.enemies[j];
        if (!enemy.isDead && shot.hitsEnemy(enemy)) {
          soundManager.play('hit');
          this.playerShots.splice(i, 1);
          if (enemy.takeDamage(shot.damage)) {
            this.onEnemyKilledOne(enemy, j);
          }
          hit = true;
          break;
        }
      }
    }
  }

  /**
   * Actualiza los disparos enemigos
   */
  updateEnemyShots() {
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const shot = this.enemyShots[i];
      shot.update(this.deltaTime);
      
      if (shot.isOutOfScreen(this.canvas.height)) {
        this.enemyShots.splice(i, 1);
        continue;
      }
      
      if (shot.hitsPlayer(this.player)) {
        this.enemyShots.splice(i, 1);
        this.onPlayerHit();
      }
    }
  }

  /**
   * Actualiza los power-ups
   */
  updatePowerUps(currentTime) {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const powerUp = this.powerUps[i];
      powerUp.update(this.deltaTime);
      
      if (powerUp.isOutOfScreen(this.canvas.height)) {
        this.powerUps.splice(i, 1);
        continue;
      }
      
      if (powerUp.hitsPlayer(this.player)) {
        this.player.activatePowerUp(powerUp.type, currentTime);
        soundManager.play('powerUp');
        this.powerUps.splice(i, 1);
      }
    }
  }

  /**
   * Verifica colision entre jugador y enemigo
   */
  checkPlayerEnemyCollision() {
      if (this.player.isDead) return;
      const playerBounds = this.player.getBounds();
      for (const enemy of this.enemies) {
        if (!enemy.isDead && checkCollision(playerBounds, enemy.getBounds(), CONFIG.collision.playerPadding)) {
          this.onPlayerHit();
          break;
        }
      }
    }

  /**
   * Callback cuando el jugador es golpeado
   */
  onPlayerHit() {
    if (this.player.takeDamage()) {
      soundManager.play('playerDeath');
      this.startDeathAnimation();
    } else {
      soundManager.play('hit');
      this.enemyShots = [];
    }
  }

  /**
   * Inicia la animacion de muerte del jugador
   */
  startDeathAnimation() {
    this.showingDeathAnimation = true;
    this.deathAnimationTimer = 2000; // 2 segundos de animacion
    this.player.die();
  }

  /**
   * Finaliza el game over despues de la animacion
   */
  finishGameOver() {
    soundManager.play('gameOver');
    this.state = CONFIG.states.GAME_OVER;
    this.selectedGameOverOption = 0;
  }

  /**
   * Callback cuando un enemigo es derrotado
   */
    onEnemyKilledOne(enemy, index) {
      soundManager.play('enemyDeath');
      const points = enemy.isBoss ? 50 : 10;
      this.player.addScore(points);
      this.enemiesKilled++;

      const powerUp = PowerUp.trySpawn(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2
      );
      if (powerUp) this.powerUps.push(powerUp);

      this.enemyCount++;

      // Mostrar imagen de muerte ANTES de eliminar del array
      enemy.die(); // ya pone isDead = true y cambia la imagen
      
      setTimeout(() => {
        const idx = this.enemies.indexOf(enemy);
        if (idx !== -1) this.enemies.splice(idx, 1);

        if (this.enemyCount >= this.totalEnemies && this.enemies.length === 0) {
          setTimeout(() => this.onLevelComplete(), 300);
        } else if (this.enemies.length === 0 && this.enemyCount < this.totalEnemies) {
          setTimeout(() => this.spawnNextWave(), 300);
        }
      }, 700); // 700ms mostrando imagen de muerte
    }

    enemyEscapedOne() {
      this.enemyCount++;
      if (this.enemyCount >= this.totalEnemies && this.enemies.length === 0) {
        setTimeout(() => this.onLevelComplete(), 1000);
      } else if (this.enemies.length === 0 && this.enemyCount < this.totalEnemies) {
        setTimeout(() => this.spawnNextWave(), 500);
      }
    }

  /**
   * Callback cuando se completa un nivel
   */
  onLevelComplete() {
    soundManager.play('levelComplete');
    
    if (this.level >= this.maxLevel) {
      // Victoria final
      this.victory();
    } else {
      // Mostrar pantalla de transicion
      this.isLevelTransition = true;
      this.levelTransitionTimer = 3000; // 3 segundos
    }
  }

  /**
   * Inicia el siguiente nivel
   */
  startNextLevel() {
    this.level++;
    this.enemyCount = 0;
    this.enemiesKilled = 0;
    
    // Configurar nivel segun dificultad
    const levelConfig = CONFIG.levels[this.level - 1];
    
    this.totalEnemies = levelConfig.enemies;
    
    // Limpiar proyectiles
    this.playerShots = [];
    this.enemyShots = [];
    this.powerUps = [];
    this.enemies = [];
    
    // Resetear fondo
    this.renderer.setBossBackground(false);
    
    // Generar primer enemigo del nuevo nivel
    this.spawnNextWave()
    
    inputManager.resetAll();
  }

  /**
   * Callback cuando un enemigo escapa
   */
  enemyEscaped() {
    this.currentEnemy.die();
    this.enemyCount++;
    
    if (this.enemyCount >= this.totalEnemies) {
      setTimeout(() => this.onLevelComplete(), 1000);
    } else {
      setTimeout(() => this.spawnNextWave(), 500);
    }
  }

  /**
   * Genera el siguiente enemigo
   */
  spawnNextWave() {
    const levelConfig = CONFIG.levels[this.level - 1];
    const diffMultiplier = CONFIG.difficultySettings[this.settings.difficulty];

    const remaining = this.totalEnemies - this.enemyCount;
    if (remaining <= 0) return;

    // El último enemigo del nivel es el jefe
    const isBoss = (remaining === 1);

    if (isBoss) {
      const boss = new Boss(this.images.boss, this.canvas.width, this.canvas.height);
      boss.life = Math.ceil(levelConfig.bossLife * diffMultiplier.lifeMultiplier);
      boss.maxLife = boss.life;
      boss.shots = Math.ceil(levelConfig.bossShots * diffMultiplier.shotsMultiplier);
      boss.minShootInterval = Math.max(600, 3000 - (this.level * 350));
      boss.baseShootInterval = boss.minShootInterval;
      boss.shootTimer = boss.minShootInterval;
      boss.shotSpeed = levelConfig.shotSpeed * 1.2; // jefe dispara un poco más rápido
      boss.setShotImage(this.images.enemyShot);
      this.enemies.push(boss);
      this.renderer.setBossBackground(true);
    } else {
      const enemy = new Bat(
        this.images.enemy,
        this.level,
        this.canvas.width,
        this.canvas.height
      );
      enemy.life = Math.ceil(levelConfig.enemyLife * diffMultiplier.lifeMultiplier);
      enemy.maxLife = enemy.life;
      enemy.shots = Math.ceil(levelConfig.enemyShots * diffMultiplier.shotsMultiplier);
      enemy.speed = levelConfig.enemySpeed * diffMultiplier.speedMultiplier;
      enemy.goDownSpeed = levelConfig.enemySpeed * diffMultiplier.speedMultiplier * 0.35;
      // Nivel 1 muy lento, va acelerando
      enemy.minShootInterval = Math.max(800, 3500 - (this.level * 400));
      enemy.baseShootInterval = enemy.minShootInterval;
      enemy.shootTimer = enemy.minShootInterval;
      enemy.shotSpeed = levelConfig.shotSpeed;
      enemy.setShotImage(this.images.enemyShot);
      this.enemies.push(enemy);
    }
  }

  /**
   * Renderiza el juego
   */
  render() {
    this.renderer.clear();
    this.renderer.drawBackground();
    
    switch (this.state) {
      case CONFIG.states.MENU:
        this.renderer.drawMenuScreen(null, storageManager.getTopScores(), this.selectedMenuOption);
        break;
        
      case CONFIG.states.INSTRUCTIONS:
        this.renderer.drawInstructionsScreen(inputManager.getCurrentKeys(), inputManager);
        break;
        
      case CONFIG.states.SETTINGS:
        this.renderer.drawSettingsScreen(this.settings, this.selectedSettingsOption, soundManager);
        break;
        
      case CONFIG.states.CONTROLS:
        this.renderer.drawControlsScreen(
          inputManager.getCurrentKeys(),
          this.selectedControlOption,
          this.waitingForKey,
          inputManager
        );
        break;
      
      case CONFIG.states.CONFIRM_MENU:
        this.renderGame();
        this.renderer.drawMenuConfirmScreen();
        break;
        
      case CONFIG.states.ENTERING_NAME_START:
        this.renderer.drawNameEntryStartScreen(this.playerName);
        break;
        
      case CONFIG.states.PLAYING:
        this.renderGame();
        if (this.isPaused) {
          this.renderer.drawPauseScreen();
        }
        if (this.isLevelTransition) {
          this.renderer.drawLevelCompleteScreen(this.level, this.player.score);
        }
        if (this.showingDeathAnimation) {
          this.renderer.drawDeathAnimation(this.deathAnimationTimer);
        }
        break;
        
      case CONFIG.states.PAUSED:
        this.renderGame();
        this.renderer.drawPauseScreen();
        break;
        
      case CONFIG.states.GAME_OVER:
        this.renderGame();
        this.renderer.drawGameOverScreen(
          this.player.getFinalScore(),
          this.playerName,
          this.selectedGameOverOption
        );
        break;
        
      case CONFIG.states.ENTERING_NAME:
        this.renderGame();
        this.renderer.drawNameEntryScreen(this.playerName, this.player.getFinalScore());
        break;
        
      case CONFIG.states.VICTORY:
        this.renderGame();
        this.renderer.drawVictoryScreen(
          this.player.score,
          this.player.lives,
          this.player.getFinalScore(),
          this.playerName,
          this.selectedGameOverOption
        );
        break;
    }
    
    this.renderer.render();
  }

  /**
   * Renderiza las entidades del juego
   */
  renderGame() {
    const ctx = this.renderer.getContext();
    
    this.powerUps.forEach(powerUp => powerUp.render(ctx));
    this.playerShots.forEach(shot => shot.render(ctx));
    this.enemyShots.forEach(shot => shot.render(ctx));
    
    if (this.currentEnemy) {
      this.enemies.forEach(enemy => enemy.render(ctx));
    }
    
    if (this.player) {
      this.player.render(ctx);
    }
    
    if (this.player) {
      this.renderer.drawHUD(
        this.player,
        this.level,
        this.totalEnemies - this.enemyCount,
        this.isPaused,
        () => this.togglePause()
      );
    }
  }

  /**
   * Muestra el menu principal
   */
  showMenu() {
    this.state = CONFIG.states.MENU;
    this.selectedMenuOption = 0;
  }

  /**
   * Maneja la seleccion del menu
   */
  handleMenuSelection() {
    switch (this.selectedMenuOption) {
      case 0: // Jugar
        this.state = CONFIG.states.ENTERING_NAME_START;
        this.playerName = '';
        inputManager.setTextInputMode(true);
        break;
      case 1: // Instrucciones
        this.state = CONFIG.states.INSTRUCTIONS;
        break;
      case 2: // Configuracion
        this.state = CONFIG.states.SETTINGS;
        this.selectedSettingsOption = 0;
        break;
      case 3: // Salir
        this.exitGame();
        break;
    }
    soundManager.play('menuSelect');
  }

  /**
   * Sale del juego
   */
  exitGame() {
    this.stop();
    // Mostrar mensaje de despedida
    this.renderer.clear();
    const ctx = this.renderer.getContext();
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Gracias por jugar!', this.canvas.width / 2, this.canvas.height / 2);
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '18px Arial';
    ctx.fillText('Puedes cerrar esta ventana', this.canvas.width / 2, this.canvas.height / 2 + 40);
    this.renderer.render();
  }

  /**
   * Inicia una nueva partida
   */
  startGame() {
    soundManager.play('gameStart');
    
    this.state = CONFIG.states.PLAYING;
    this.isPaused = false;
    this.level = 1;
    this.enemyCount = 0;
    this.enemiesKilled = 0;
    this.playerShots = [];
    this.enemyShots = [];
    this.powerUps = [];
    this.enemies = [];
    this.isLevelTransition = false;
    this.showingDeathAnimation = false;
    
    // Configurar nivel inicial
    const levelConfig = CONFIG.levels[0];
    this.totalEnemies = levelConfig.enemies;
    
    // Crear jugador
    const playerX = this.canvas.width / 2 - 30;
    const playerY = this.canvas.height - 80;
    this.player = new Player(
      playerX,
      playerY,
      this.images.player,
      this.canvas.width,
      this.canvas.height
    );
    
    this.renderer.setBossBackground(false);
    this.spawnNextWave()
    inputManager.setTextInputMode(false);
    inputManager.resetAll();
  }

  /**
   * Alterna el estado de pausa
   */
  togglePause() {
    if (this.state !== CONFIG.states.PLAYING && this.state !== CONFIG.states.PAUSED) {
      return;
    }
    
    this.isPaused = !this.isPaused;
    this.state = this.isPaused ? CONFIG.states.PAUSED : CONFIG.states.PLAYING;
    soundManager.play('pause');
  }

  /**
   * Victoria
   */
  victory() {
    soundManager.play('victory');
    this.state = CONFIG.states.VICTORY;
    this.selectedGameOverOption = 0;
    
    // Guardar puntuacion automaticamente
    storageManager.saveScore(
      this.playerName.trim() || 'Jugador',
      this.player.getFinalScore(),
      {
        level: this.level,
        enemiesKilled: this.enemiesKilled
      }
    );
  }

  /**
   * Maneja el evento Enter
   */
  handleEnter() {
    switch (this.state) {
      case CONFIG.states.MENU:
        this.handleMenuSelection();
        break;
      case CONFIG.states.ENTERING_NAME_START:
        if (this.playerName.trim().length >= 2) {
          this.startGame();
        }
        break;
      case CONFIG.states.GAME_OVER:
      case CONFIG.states.VICTORY:
        this.handleGameOverSelection();
        break;
      case CONFIG.states.ENTERING_NAME:
        this.saveAndReturn();
        break;
      case CONFIG.states.SETTINGS:
        if (this.selectedSettingsOption === 5) { // Controles
          this.state = CONFIG.states.CONTROLS;
          this.selectedControlOption = 0;
          soundManager.play('menuSelect');
        } else if (this.selectedSettingsOption === 6) { // Volver
          this.state = CONFIG.states.MENU;
          soundManager.play('menuSelect');
        }
        break;
      case CONFIG.states.CONTROLS:
        this.handleControlsEnter();
        break;
      case CONFIG.states.INSTRUCTIONS:
        this.state = CONFIG.states.MENU;
        soundManager.play('menuSelect');
        break;
    }
  }

  /**
   * Maneja la seleccion en Game Over/Victoria
   */
  handleGameOverSelection() {
    // Guardar puntuacion primero
    storageManager.saveScore(
      this.playerName.trim() || 'Jugador',
      this.player.getFinalScore(),
      {
        level: this.level,
        enemiesKilled: this.enemiesKilled
      }
    );
    
    if (this.selectedGameOverOption === 0) {
      // Volver a jugar
      this.startGame();
    } else {
      // Salir al menu
      this.showMenu();
    }
    soundManager.play('menuSelect');
  }

  /**
   * Guarda la puntuacion y vuelve al menu (para entrada de nombre record)
   */
  saveAndReturn() {
    if (this.playerName.trim() || this.player) {
      storageManager.saveScore(
        this.playerName.trim() || 'Jugador',
        this.player.getFinalScore(),
        {
          level: this.level,
          enemiesKilled: this.enemiesKilled
        }
      );
    }
    
    inputManager.setTextInputMode(false);
    this.showMenu();
  }

  /**
   * Maneja Enter en pantalla de controles
   */
  handleControlsEnter() {
    const controls = ['left', 'right', 'up', 'down', 'fire', 'pause', 'reset', 'back'];
    const selectedAction = controls[this.selectedControlOption];
    
    if (selectedAction === 'back') {
      this.state = CONFIG.states.SETTINGS;
      soundManager.play('menuSelect');
    } else if (selectedAction === 'reset') {
      inputManager.resetToDefaultKeys();
      soundManager.play('menuSelect');
    } else {
      // Esperar nueva tecla
      this.waitingForKey = selectedAction;
      inputManager.startKeyConfiguration(selectedAction, (action, keyCode) => {
        this.waitingForKey = null;
        soundManager.play('menuSelect');
      });
    }
  }

  /**
   * Maneja clics en el canvas
   */
  handleClick(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    const centerX = this.canvas.width / 2;
    
    // Menu principal
    if (this.state === CONFIG.states.MENU) {
      const buttons = [
        { y: this.canvas.height / 2 - 80, option: 0 },
        { y: this.canvas.height / 2 - 20, option: 1 },
        { y: this.canvas.height / 2 + 40, option: 2 },
        { y: this.canvas.height / 2 + 100, option: 3 }
      ];
      
      buttons.forEach(btn => {
        if (x >= centerX - 140 && x <= centerX + 140 && y >= btn.y && y <= btn.y + 45) {
          this.selectedMenuOption = btn.option;
          this.handleMenuSelection();
        }
      });
      return;
    }
    
    // Configuracion - clics en flechas de volumen
    if (this.state === CONFIG.states.SETTINGS) {
      const startY = 120;
      const itemHeight = 50;
      
      // Detectar clic en opciones
      for (let i = 0; i <= 6; i++) {
        const optionY = startY + i * itemHeight;
        if (y >= optionY - 5 && y <= optionY + 40) {
          this.selectedSettingsOption = i;
          
          // Si es una opcion ajustable, detectar clic en flechas
          if (i <= 4) {
            if (x >= centerX + 95 && x <= centerX + 130) {
                this.adjustSetting(-1);
            } else if (x >= centerX + 195 && x <= centerX + 230) {
                this.adjustSetting(1);
            }
          } else if (i === 5 || i === 6) {
            // Controles o Volver
            this.handleEnter();
          }
          return;
        }
      }
      return;
    }
    
    // Controles - clics en opciones
    if (this.state === CONFIG.states.CONTROLS) {
      const startY = 100;
      const itemHeight = 50;
      
      for (let i = 0; i <= 7; i++) {
        const optionY = startY + i * itemHeight;
        if (y >= optionY - 5 && y <= optionY + 40) {
          this.selectedControlOption = i;
          this.handleControlsEnter();
          return;
        }
      }
      return;
    }
    
    // Instrucciones - clic para volver
    if (this.state === CONFIG.states.INSTRUCTIONS) {
      // Boton volver en la parte inferior
      if (y >= this.canvas.height - 80 && y <= this.canvas.height - 20) {
        this.state = CONFIG.states.MENU;
        soundManager.play('menuSelect');
      }
      return;
    }
    
    // Game Over / Victoria - botones
    if (this.state === CONFIG.states.GAME_OVER || this.state === CONFIG.states.VICTORY) {
      const btnY1 = this.canvas.height / 2 + 80;
      const btnY2 = this.canvas.height / 2 + 140;
      
      if (x >= centerX - 100 && x <= centerX + 100) {
        if (y >= btnY1 && y <= btnY1 + 45) {
          this.selectedGameOverOption = 0;
          this.handleGameOverSelection();
        } else if (y >= btnY2 && y <= btnY2 + 45) {
          this.selectedGameOverOption = 1;
          this.handleGameOverSelection();
        }
      }
      return;
    }
    
    // Durante el juego - boton de pausa
    if (this.state === CONFIG.states.PLAYING || this.state === CONFIG.states.PAUSED) {
      // Boton pausa
      if (x >= this.canvas.width - 80 && x <= this.canvas.width - 10 && y >= 10 && y <= 45) {
        this.togglePause();
      }
      // Boton Menu esquina inferior derecha
      if (x >= this.canvas.width - 90 && x <= this.canvas.width - 10 &&
          y >= this.canvas.height - 40 && y <= this.canvas.height - 12) {
        this.state = CONFIG.states.CONFIRM_MENU;
      }

      // Clics en pantalla de confirmacion
      if (this.state === CONFIG.states.CONFIRM_MENU) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        // Botón Sí
        if (x >= centerX - 110 && x <= centerX + 110 && y >= centerY + 20 && y <= centerY + 60) {
          this.enemies = [];
          this.playerShots = [];
          this.enemyShots = [];
          this.powerUps = [];
          this.showMenu();
        }
        // Botón Cancelar
        if (x >= centerX - 110 && x <= centerX + 110 && y >= centerY + 75 && y <= centerY + 115) {
          this.state = CONFIG.states.PLAYING;
        }
        return;
      }
      return;
    }
    
    // Entrada de nombre - boton continuar
    if (this.state === CONFIG.states.ENTERING_NAME_START) {
      const btnY = this.canvas.height / 2 + 80;
      if (x >= centerX - 100 && x <= centerX + 100 && y >= btnY && y <= btnY + 45) {
        if (this.playerName.trim().length >= 2) {
          this.startGame();
        }
      }
      return;
    }
  }

  /**
   * Maneja pulsaciones de teclas para entrada de texto
   */
  handleKeyPress(event) {
    // Entrada de nombre al inicio
    if (this.state === CONFIG.states.ENTERING_NAME_START) {
      const key = event.key;
      
      if (key === 'Enter') {
        if (this.playerName.trim().length >= 2) {
          this.startGame();
        }
      } else if (key.length === 1 && this.playerName.length < 15) {
        if (/[a-zA-Z0-9 ]/.test(key)) {
          this.playerName += key;
        }
      }
      return;
    }
    
    // Entrada de nombre para record
    if (this.state === CONFIG.states.ENTERING_NAME) {
      const key = event.key;
      
      if (key === 'Enter') {
        this.saveAndReturn();
      } else if (key.length === 1 && this.playerName.length < 15) {
        if (/[a-zA-Z0-9 ]/.test(key)) {
          this.playerName += key;
        }
      }
      return;
    }
  }

  /**
   * Detiene el juego
   */
  stop() {
    this.isRunning = false;
    soundManager.stopBackgroundMusic();
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    inputManager.destroy();
    this.canvas.removeEventListener('click', this.handleClick);
    document.removeEventListener('keypress', this.handleKeyPress);
  }
}

export default Game;
