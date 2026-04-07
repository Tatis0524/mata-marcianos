/**
 * @fileoverview Clases de disparos
 * @description Maneja los disparos del jugador y enemigos
 */

import { Entity } from './Entity.js';
import { CONFIG } from '../config.js';

/**
 * Clase base para disparos
 * @extends Entity
 */
export class Shot extends Entity {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {HTMLImageElement} image - Imagen del disparo
   * @param {number} direction - Dirección del disparo (1 = abajo, -1 = arriba)
   */
  constructor(x, y, image, direction = -1) {
    super(x, y, image);
    this.speed = CONFIG.shots.speed;
    this.direction = direction;
    this.damage = 1;
  }

  /**
   * Actualiza la posición del disparo
   * @param {number} deltaTime - Tiempo desde el último frame
   */
  update(deltaTime) {
    this.y += this.speed * this.direction;
  }

  /**
   * Verifica si el disparo está fuera de la pantalla
   * @param {number} canvasHeight - Alto del canvas
   * @returns {boolean} true si está fuera
   */
  isOutOfScreen(canvasHeight) {
    return this.y < -this.height || this.y > canvasHeight;
  }
}

/**
 * Disparo del jugador
 * @extends Shot
 */
export class PlayerShot extends Shot {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {HTMLImageElement} image - Imagen del disparo
   * @param {number} damage - Daño del disparo (por defecto 1, 2 con power-up)
   */
  constructor(x, y, image, damage = 1) {
    super(x, y, image, -1); // Dirección hacia arriba
    this.damage = damage;
    
    // Efecto visual para disparo potenciado
    this.isPowered = damage > 1;
  }

  /**
   * Renderiza el disparo
   * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
   */
  render(ctx) {
    if (!this.active) return;
    
    // Efecto de brillo para disparo potenciado
    if (this.isPowered) {
      ctx.save();
      ctx.shadowColor = CONFIG.ui.colors.primary;
      ctx.shadowBlur = 10;
      ctx.drawImage(this.image, this.x, this.y);
      ctx.restore();
    } else {
      super.render(ctx);
    }
  }

  /**
   * Verifica colisión con un enemigo
   * @param {Enemy} enemy - Enemigo a verificar
   * @returns {boolean} true si hay colisión
   */
  hitsEnemy(enemy) {
    if (!enemy || enemy.isDead) return false;
    
    const enemyBounds = enemy.getBounds();
    const shotBounds = this.getBounds();
    const padding = CONFIG.collision.shotPadding;
    
    return shotBounds.x + padding < enemyBounds.x + enemyBounds.width - padding &&
           shotBounds.x + shotBounds.width - padding > enemyBounds.x + padding &&
           shotBounds.y + padding < enemyBounds.y + enemyBounds.height - padding &&
           shotBounds.y + shotBounds.height - padding > enemyBounds.y + padding;
  }
}

/**
 * Disparo del enemigo
 * @extends Shot
 */
export class EnemyShot extends Shot {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {HTMLImageElement} image - Imagen del disparo
   */
  constructor(x, y, image, speed = 2) {
    super(x, y, image, 1);
    this.speed = speed; // sobreescribe el speed de Shot
  }

  /**
   * Verifica colisión con el jugador
   * @param {Player} player - Jugador a verificar
   * @returns {boolean} true si hay colisión
   */
  hitsPlayer(player) {
    if (!player || player.isDead || player.isInvincible) return false;
    
    const playerBounds = player.getBounds();
    const shotBounds = this.getBounds();
    const padding = CONFIG.collision.shotPadding;
    
    return shotBounds.x + padding < playerBounds.x + playerBounds.width - padding &&
           shotBounds.x + shotBounds.width - padding > playerBounds.x + padding &&
           shotBounds.y + padding < playerBounds.y + playerBounds.height - padding &&
           shotBounds.y + shotBounds.height - padding > playerBounds.y + padding;
  }
}

export default Shot;
