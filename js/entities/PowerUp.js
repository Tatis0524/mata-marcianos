/**
 * @fileoverview Clase de power-ups
 * @description Maneja los power-ups que aparecen al derrotar enemigos
 */

import { Entity } from './Entity.js';
import { CONFIG } from '../config.js';
import { getRandomNumber } from '../utils.js';

/**
 * Clase que representa un power-up
 * @extends Entity
 */
export class PowerUp extends Entity {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {string} type - Tipo de power-up
   */
  constructor(x, y, type) {
    super(x, y, null);
    
    this.type = type;
    this.speed = CONFIG.powerUps.speed;
    this.width = 30;
    this.height = 30;
    
    // Animación de flotación
    this.floatOffset = 0;
    this.floatSpeed = 0.05;
    this.baseY = y;
    
    // Colores según tipo
    this.colors = {
      [CONFIG.powerUps.types.RAPID_FIRE]: '#ffff00',
      [CONFIG.powerUps.types.SHIELD]: '#00ffff',
      [CONFIG.powerUps.types.EXTRA_LIFE]: '#ff00ff',
      [CONFIG.powerUps.types.DOUBLE_DAMAGE]: '#ff6600'
    };
    
    // Símbolos según tipo
    this.symbols = {
      [CONFIG.powerUps.types.RAPID_FIRE]: 'R',
      [CONFIG.powerUps.types.SHIELD]: 'S',
      [CONFIG.powerUps.types.EXTRA_LIFE]: '+',
      [CONFIG.powerUps.types.DOUBLE_DAMAGE]: 'x2'
    };
  }

  /**
   * Actualiza el power-up
   * @param {number} deltaTime - Tiempo desde el último frame
   */
  update(deltaTime) {
    // Movimiento hacia abajo
    this.y += this.speed;
    
    // Efecto de flotación
    this.floatOffset += this.floatSpeed;
    this.x += Math.sin(this.floatOffset) * 0.5;
  }

  /**
   * Renderiza el power-up
   * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
   */
  render(ctx) {
    if (!this.active) return;
    
    const color = this.colors[this.type] || '#ffffff';
    const symbol = this.symbols[this.type] || '?';
    
    ctx.save();
    
    // Brillo exterior
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    
    // Círculo de fondo
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.3 + Math.sin(this.floatOffset * 2) * 0.2;
    ctx.beginPath();
    ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2 + 5, 0, Math.PI * 2);
    ctx.fill();
    
    // Círculo principal
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Símbolo
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, this.x + this.width / 2, this.y + this.height / 2);
    
    ctx.restore();
  }

  /**
   * Verifica colisión con el jugador
   * @param {Player} player - Jugador a verificar
   * @returns {boolean} true si hay colisión
   */
  hitsPlayer(player) {
    if (!player || player.isDead) return false;
    
    const playerBounds = player.getBounds();
    
    return this.x < playerBounds.x + playerBounds.width &&
           this.x + this.width > playerBounds.x &&
           this.y < playerBounds.y + playerBounds.height &&
           this.y + this.height > playerBounds.y;
  }

  /**
   * Verifica si está fuera de la pantalla
   * @param {number} canvasHeight - Alto del canvas
   * @returns {boolean} true si está fuera
   */
  isOutOfScreen(canvasHeight) {
    return this.y > canvasHeight;
  }

  /**
   * Genera un power-up aleatorio
   * @param {number} x - Posición X
   * @param {number} y - Posición Y
   * @returns {PowerUp|null} Power-up generado o null si no se genera
   */
  static trySpawn(x, y) {
    if (Math.random() < CONFIG.powerUps.spawnChance) {
      const types = Object.values(CONFIG.powerUps.types);
      const randomType = types[getRandomNumber(types.length)];
      return new PowerUp(x, y, randomType);
    }
    return null;
  }
}

export default PowerUp;
