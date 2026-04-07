/**
 * @fileoverview Clase del jugador
 * @description Maneja el estado, movimiento y acciones del jugador
 */

import { Entity } from './Entity.js';
import { PlayerShot } from './Shot.js';
import { CONFIG } from '../config.js';
import { clamp } from '../utils.js';

/**
 * Clase que representa al jugador
 * @extends Entity
 */
export class Player extends Entity {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {Object} images - Objeto con las imágenes del jugador
   * @param {number} canvasWidth - Ancho del canvas
   * @param {number} canvasHeight - Alto del canvas
   */
  constructor(x, y, images, canvasWidth, canvasHeight) {
    super(x, y, images.normal);
    
    this.images = images;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    
    // Estadísticas
    this.lives = CONFIG.player.initialLives;
    this.maxLives = CONFIG.player.initialLives;
    this.score = 0;
    this.speed = CONFIG.player.speed;
    
    // Estados
    this.isDead = false;
    this.isInvincible = false;
    this.invincibilityTimer = 0;
    
    // Power-ups activos
    this.activePowerUps = {
      rapidFire: false,
      shield: false,
      doubleDamage: false
    };
    this.powerUpTimers = {};
    
    // Control de disparo
    this.lastShotTime = 0;
    this.shotDelay = CONFIG.player.shotDelay;
    
    // Movimiento
    this.movement = {
      left: false,
      right: false,
      up: false,
      down: false
    };
    
    // Parpadeo durante invencibilidad
    this.blinkTimer = 0;
    this.isVisible = true;
  }

  /**
   * Actualiza el estado del jugador
   * @param {number} deltaTime - Tiempo desde el último frame
   * @param {number} currentTime - Tiempo actual
   */
  update(deltaTime, currentTime) {
    if (this.isDead) return;
    
    // Actualizar invencibilidad
    this.updateInvincibility(deltaTime);
    
    // Actualizar power-ups
    this.updatePowerUps(currentTime);
    
    // Calcular movimiento
    this.velocityX = 0;
    this.velocityY = 0;
    
    if (this.movement.left) this.velocityX = -this.speed;
    if (this.movement.right) this.velocityX = this.speed;
    if (this.movement.up) this.velocityY = -this.speed;
    if (this.movement.down) this.velocityY = this.speed;
    
    // Normalizar movimiento diagonal
    if (this.velocityX !== 0 && this.velocityY !== 0) {
      const factor = 1 / Math.sqrt(2);
      this.velocityX *= factor;
      this.velocityY *= factor;
    }
    
    // Aplicar movimiento con límites
    this.x = clamp(
      this.x + this.velocityX,
      5,
      this.canvasWidth - this.width - 5
    );
    
    this.y = clamp(
      this.y + this.velocityY,
      this.canvasHeight / 2, // No puede subir más de la mitad
      this.canvasHeight - this.height - CONFIG.player.marginBottom
    );
  }

  /**
   * Actualiza el estado de invencibilidad
   * @param {number} deltaTime - Tiempo desde el último frame
   */
  updateInvincibility(deltaTime) {
    if (this.isInvincible) {
      this.invincibilityTimer -= deltaTime * 1000;
      this.blinkTimer += deltaTime * 1000;
      
      // Parpadeo cada 100ms
      if (this.blinkTimer >= 100) {
        this.isVisible = !this.isVisible;
        this.blinkTimer = 0;
      }
      
      if (this.invincibilityTimer <= 0) {
        this.isInvincible = false;
        this.isVisible = true;
      }
    }
  }

  /**
   * Actualiza los power-ups activos
   * @param {number} currentTime - Tiempo actual
   */
  updatePowerUps(currentTime) {
    Object.keys(this.powerUpTimers).forEach(powerUp => {
      if (this.powerUpTimers[powerUp] && currentTime >= this.powerUpTimers[powerUp]) {
        this.activePowerUps[powerUp] = false;
        delete this.powerUpTimers[powerUp];
      }
    });
    
    // Ajustar delay de disparo según power-up
    this.shotDelay = this.activePowerUps.rapidFire 
      ? CONFIG.player.shotDelay / 3 
      : CONFIG.player.shotDelay;
  }

  /**
   * Renderiza al jugador
   * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
   */
  render(ctx) {
    if (this.isDead || !this.isVisible) return;
    
    // Efecto visual de escudo
    if (this.activePowerUps.shield) {
      ctx.save();
      ctx.strokeStyle = CONFIG.ui.colors.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 100) * 0.3;
      ctx.beginPath();
      ctx.arc(
        this.x + this.width / 2,
        this.y + this.height / 2,
        Math.max(this.width, this.height) / 2 + 10,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }
    
    super.render(ctx);
  }

  /**
   * Intenta disparar
   * @param {number} currentTime - Tiempo actual
   * @param {HTMLImageElement} shotImage - Imagen del disparo
   * @returns {PlayerShot|null} El disparo creado o null si no puede disparar
   */
  shoot(currentTime, shotImage) {
    if (this.isDead) return null;
    
    if (currentTime - this.lastShotTime >= this.shotDelay) {
      this.lastShotTime = currentTime;
      
      const shotX = this.x + this.width / 2 - (shotImage?.width || 10) / 2;
      const shotY = this.y;
      
      return new PlayerShot(
        shotX, 
        shotY, 
        shotImage,
        this.activePowerUps.doubleDamage ? 2 : 1
      );
    }
    
    return null;
  }

  /**
   * El jugador recibe daño
   * @returns {boolean} true si el jugador muere
   */
  takeDamage() {
    if (this.isInvincible || this.activePowerUps.shield) {
      return false;
    }
    
    this.lives--;
    
    if (this.lives <= 0) {
      this.die();
      return true;
    }
    
    // Activar invencibilidad temporal
    this.isInvincible = true;
    this.invincibilityTimer = CONFIG.player.invincibilityDuration;
    
    return false;
  }

  /**
   * El jugador muere
   */
  die() {
    this.isDead = true;
    this.setImage(this.images.dead);
  }

  /**
   * Resetea el estado del jugador para un nuevo juego
   * @param {number} x - Nueva posición X
   * @param {number} y - Nueva posición Y
   */
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.lives = CONFIG.player.initialLives;
    this.score = 0;
    this.isDead = false;
    this.isInvincible = false;
    this.setImage(this.images.normal);
    this.activePowerUps = {
      rapidFire: false,
      shield: false,
      doubleDamage: false
    };
    this.powerUpTimers = {};
  }

  /**
   * Activa un power-up
   * @param {string} type - Tipo de power-up
   * @param {number} currentTime - Tiempo actual
   */
  activatePowerUp(type, currentTime) {
    switch (type) {
      case CONFIG.powerUps.types.RAPID_FIRE:
        this.activePowerUps.rapidFire = true;
        this.powerUpTimers.rapidFire = currentTime + CONFIG.powerUps.duration;
        break;
      case CONFIG.powerUps.types.SHIELD:
        this.activePowerUps.shield = true;
        this.powerUpTimers.shield = currentTime + CONFIG.powerUps.duration;
        break;
      case CONFIG.powerUps.types.EXTRA_LIFE:
        this.lives = Math.min(this.lives + 1, this.maxLives + 2);
        break;
      case CONFIG.powerUps.types.DOUBLE_DAMAGE:
        this.activePowerUps.doubleDamage = true;
        this.powerUpTimers.doubleDamage = currentTime + CONFIG.powerUps.duration;
        break;
    }
  }

  /**
   * Añade puntos al score
   * @param {number} points - Puntos a añadir
   */
  addScore(points) {
    this.score += points;
  }

  /**
   * Calcula la puntuación final
   * @returns {number} Puntuación total
   */
  getFinalScore() {
    return this.score + this.lives * 5;
  }

  /**
   * Establece el estado de movimiento
   * @param {string} direction - Dirección (left, right, up, down)
   * @param {boolean} isMoving - true si se está moviendo
   */
  setMovement(direction, isMoving) {
    if (this.movement.hasOwnProperty(direction)) {
      this.movement[direction] = isMoving;
    }
  }
}

export default Player;
