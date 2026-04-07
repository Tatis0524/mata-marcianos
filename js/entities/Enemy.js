/**
 * @fileoverview Clases de enemigos (murciélagos)
 * @description Maneja los diferentes tipos de enemigos del juego
 */

import { Entity } from './Entity.js';
import { EnemyShot } from './Shot.js';
import { CONFIG } from '../config.js';
import { getRandomNumber, getRandomInRange } from '../utils.js';

/**
 * Clase base para enemigos
 * @extends Entity
 */
export class Enemy extends Entity {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {Object} images - Objeto con frames de animación y muerte
   * @param {number} life - Vida inicial
   * @param {number} shots - Disparos disponibles
   * @param {number} canvasWidth - Ancho del canvas
   * @param {number} canvasHeight - Alto del canvas
   */
  constructor(x, y, images, life, shots, canvasWidth, canvasHeight) {
    super(x, y, images.animation[0]);
    
    this.images = images;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    
    // Obtener dimensiones reales de la imagen
    const firstFrame = images.animation[0];
    if (firstFrame) {
      this.width = 80;   // ancho del marciano en píxeles
      this.height = 80;  // alto del marciano en píxeles
    }
    
    // Estadísticas
    this.life = life;
    this.maxLife = life;
    this.shots = shots;
    this.pointsOnKill = CONFIG.enemy.pointsPerKill;
    
    // Movimiento
    this.speed = CONFIG.enemy.initialSpeed;
    this.goDownSpeed = CONFIG.enemy.initialSpeed;
    this.direction = 'right';
    
    // Calcular rango de movimiento horizontal
    const horizontalOffset = getRandomInRange(
      CONFIG.enemy.minHorizontalOffset,
      CONFIG.enemy.maxHorizontalOffset
    );
    this.minX = getRandomNumber(canvasWidth - horizontalOffset);
    this.maxX = this.minX + horizontalOffset - 40;
    
    // Animación
    this.currentFrame = 0;
    this.animationTimer = 0;
    this.animationSpeed = 15; // Frames entre cambios de sprite
    
    // Estados
    this.isDead = false;
    this.deathTimer = 0;
    this.deathDuration = 600; // ms que se muestra la imagen de muerte
    this.canShoot = true;
    
    // Control de disparos - intervalo constante basado en nivel
    this.baseShootInterval = 2500; // Intervalo base en ms
    this.shootTimer = this.baseShootInterval;
    this.minShootInterval = 1500; // Minimo entre disparos
    
    // Control de disparos
    this.shotImage = null;
    this.shotSpeed = 1.5; // velocidad por defecto, se sobreescribe desde Game.js
    this.pendingShots = [];
  }

  /**
   * Configura la imagen de disparo
   * @param {HTMLImageElement} shotImage - Imagen del disparo
   */
  setShotImage(shotImage) {
    this.shotImage = shotImage;
  }

  /**
   * Actualiza el estado del enemigo
   * @param {number} deltaTime - Tiempo desde el último frame (en segundos)
   * @returns {EnemyShot|null} Disparo generado o null
   */
  update(deltaTime) {
    if (this.isDead) {
      if (this.deathTimer > 0) {
        this.deathTimer -= 1000 / 60; // aprox deltaTime en ms
      }
      return null;
    }
        
    // Movimiento vertical (descenso)
    this.y += this.goDownSpeed;
    
    // Movimiento horizontal
    if (this.direction === 'right') {
      if (this.x < this.maxX) {
        this.x += this.speed;
      } else {
        this.direction = 'left';
      }
    } else {
      if (this.x > this.minX) {
        this.x -= this.speed;
      } else {
        this.direction = 'right';
      }
    }
    
    // Animación
    this.animationTimer++;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer = 0;
      this.currentFrame = (this.currentFrame + 1) % this.images.animation.length;
      this.image = this.images.animation[this.currentFrame];
    }
    
    // Control de disparo - intervalo constante
    this.shootTimer -= deltaTime * 1000;
    if (this.shootTimer <= 0 && this.shots > 0 && this.canShoot) {
      // Intervalo constante con pequeña variacion
      this.shootTimer = this.minShootInterval + (Math.random() * 500);
      return this.shoot();
    }
    
    return null;
  }

  /**
   * El enemigo dispara
   * @returns {EnemyShot|null} El disparo creado
   */
  shoot() {
    if (this.shots <= 0 || this.isDead || !this.shotImage) return null;
    
    this.shots--;
    const shotX = this.x + this.width / 2 - (this.shotImage?.width || 10) / 2;
    const shotY = this.y + this.height;
    
    return new EnemyShot(shotX, shotY, this.shotImage, this.shotSpeed);
  }

  /**
   * El enemigo recibe daño
   * @param {number} damage - Cantidad de daño
   * @returns {boolean} true si el enemigo muere
   */
  takeDamage(damage = 1) {
    this.life -= damage;
    
    if (this.life <= 0) {
      this.die();
      return true;
    }
    
    return false;
  }

  /**
   * El enemigo muere
   */
  die() {
    this.isDead = true;
    this.canShoot = false;
    this.setImage(this.images.killed);
  }

  /**
   * Verifica si el enemigo está fuera de la pantalla (por abajo)
   * @returns {boolean} true si está fuera
   */
  isOutOfScreen() {
    return this.y > this.canvasHeight + 15;
  }

  /**
   * Obtiene el porcentaje de vida restante
   * @returns {number} Porcentaje de vida (0-1)
   */
  getHealthPercentage() {
    return this.life / this.maxLife;
  }

  /**
   * Renderiza al enemigo con barra de vida
   * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
   */
  render(ctx) {
    if (!this.active) return;
    
    super.render(ctx);
    
    // Barra de vida del enemigo (solo si tiene más de 1 vida y no está muerto)
    if (!this.isDead && this.maxLife > 1) {
      const barWidth = this.width * 0.8;
      const barHeight = 4;
      const barX = this.x + (this.width - barWidth) / 2;
      const barY = this.y - 8;
      
      // Fondo de la barra
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(barX, barY, barWidth, barHeight);
      
      // Barra de vida
      const healthWidth = barWidth * this.getHealthPercentage();
      const healthColor = this.getHealthPercentage() > 0.5 
        ? CONFIG.ui.colors.success 
        : this.getHealthPercentage() > 0.25 
          ? CONFIG.ui.colors.warning 
          : CONFIG.ui.colors.danger;
      
      ctx.fillStyle = healthColor;
      ctx.fillRect(barX, barY, healthWidth, barHeight);
    }
  }
}

/**
 * Murciélago normal (enemigo estándar)
 * @extends Enemy
 */
export class Bat extends Enemy {
  constructor(images, level, canvasWidth, canvasHeight) {
    const x = getRandomNumber(canvasWidth - 80);
    const y = -50;
    const life = CONFIG.enemy.initialLife + Math.floor(level * CONFIG.difficulty.lifeIncreasePerLevel);
    const shots = CONFIG.enemy.initialShots + Math.floor(level * CONFIG.difficulty.shotsIncreasePerLevel);

    super(x, y, images, life, shots, canvasWidth, canvasHeight);

    this.pointsOnKill = 10;
    this.speed = Math.min(
      CONFIG.enemy.initialSpeed + level * CONFIG.difficulty.speedIncreasePerLevel,
      CONFIG.enemy.initialSpeed * CONFIG.difficulty.maxSpeedMultiplier
    );
    this.goDownSpeed = this.speed * 0.35;

    // Rango horizontal aleatorio (varía cada vez que cambia de dirección)
    this.leftLimit = 0;
    this.rightLimit = canvasWidth - this.width;
    this._assignNewLimits();
    this.direction = Math.random() < 0.5 ? 'right' : 'left';
  }

  _assignNewLimits() {
    // El rango varía: a veces casi de muro a muro, a veces solo un tramo
    const margin = Math.random() * (this.canvasWidth * 0.35);
    this.leftLimit = margin * Math.random();
    this.rightLimit = this.canvasWidth - this.width - (margin * Math.random());
    // Garantizar mínimo de recorrido
    if (this.rightLimit - this.leftLimit < 100) {
      this.leftLimit = 0;
      this.rightLimit = this.canvasWidth - this.width;
    }
  }

  update(deltaTime) {
    if (this.isDead) return null;

    // Movimiento horizontal puro
    if (this.direction === 'right') {
      this.x += this.speed;
      if (this.x >= this.rightLimit) {
        this.x = this.rightLimit;
        this.direction = 'left';
        this._assignNewLimits(); // nuevo rango al rebotar
      }
    } else {
      this.x -= this.speed;
      if (this.x <= this.leftLimit) {
        this.x = this.leftLimit;
        this.direction = 'right';
        this._assignNewLimits();
      }
    }

    // Descenso continuo
    this.y += this.goDownSpeed;

    // Animación
    this.animationTimer++;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer = 0;
      this.currentFrame = (this.currentFrame + 1) % this.images.animation.length;
      this.image = this.images.animation[this.currentFrame];
    }

    // Disparo
    this.shootTimer -= deltaTime * 1000;
    if (this.shootTimer <= 0 && this.shots > 0 && this.canShoot) {
      this.shootTimer = this.minShootInterval + (Math.random() * 500);
      return this.shoot();
    }

    return null;
  }
}

/**
 * Jefe final
 * @extends Enemy
 */
export class Boss extends Enemy {
  /**
   * @param {Object} images - Imágenes del jefe
   * @param {number} canvasWidth - Ancho del canvas
   * @param {number} canvasHeight - Alto del canvas
   */
  constructor(images, canvasWidth, canvasHeight) {
      const x = canvasWidth / 2 - 75;  // centrar mejor con el nuevo tamaño
      const y = -100;
      
      super(x, y, images, CONFIG.boss.life, CONFIG.boss.shots, canvasWidth, canvasHeight);
      
      this.width = 150;   // jefe más grande
      this.height = 150;
      this.pointsOnKill = 50;
      this.goDownSpeed = CONFIG.boss.speed;
      this.speed = CONFIG.enemy.initialSpeed * 1.5;
      this.isBoss = true;
  }
  update(deltaTime) {
      if (this.isDead) return null;

      // Movimiento horizontal puro de lado a lado
      this.x += this.speed * (this.direction === 'right' ? 1 : -1);
      if (this.x >= this.canvasWidth - this.width) {
        this.x = this.canvasWidth - this.width;
        this.direction = 'left';
      }
      if (this.x <= 0) {
        this.x = 0;
        this.direction = 'right';
      }

      // Descenso continuo (más lento que los normales)
      this.y += this.goDownSpeed;

      // Animación
      this.animationTimer++;
      if (this.animationTimer >= this.animationSpeed) {
        this.animationTimer = 0;
        this.currentFrame = (this.currentFrame + 1) % this.images.animation.length;
        this.image = this.images.animation[this.currentFrame];
      }

      // Disparo
      this.shootTimer -= deltaTime * 1000;
      if (this.shootTimer <= 0 && this.shots > 0 && this.canShoot) {
        this.shootTimer = this.minShootInterval + (Math.random() * 500);
        return this.shoot();
      }

      return null;
    }
}

export default Enemy;
