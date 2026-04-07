/**
 * @fileoverview Clase base para todas las entidades del juego
 * @description Proporciona funcionalidad común para jugador, enemigos, disparos y power-ups
 */

/**
 * Clase base abstracta para entidades del juego
 * @abstract
 */
export class Entity {
  /**
   * @param {number} x - Posición X inicial
   * @param {number} y - Posición Y inicial
   * @param {HTMLImageElement} image - Imagen del sprite
   */
  constructor(x, y, image = null) {
    this.x = x;
    this.y = y;
    this.image = image;
    this.width = image?.width || 0;
    this.height = image?.height || 0;
    this.speed = 0;
    this.active = true;
    this.velocityX = 0;
    this.velocityY = 0;
  }

  /**
   * Actualiza el estado de la entidad
   * @param {number} deltaTime - Tiempo transcurrido desde el último frame
   * @abstract
   */
  update(deltaTime) {
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;
  }

  /**
   * Renderiza la entidad en el canvas
   * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
   */
render(ctx) {
    if (this.image && this.active) {
      ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
    }
  }

  /**
   * Obtiene el rectángulo de colisión de la entidad
   * @returns {Object} Rectángulo {x, y, width, height}
   */
  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }

  /**
   * Obtiene el centro de la entidad
   * @returns {Object} Centro {x, y}
   */
  getCenter() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2
    };
  }

  /**
   * Verifica si la entidad está fuera de los límites del canvas
   * @param {number} canvasWidth - Ancho del canvas
   * @param {number} canvasHeight - Alto del canvas
   * @returns {boolean} true si está fuera
   */
  isOutOfBounds(canvasWidth, canvasHeight) {
    return this.x + this.width < 0 ||
           this.x > canvasWidth ||
           this.y + this.height < 0 ||
           this.y > canvasHeight;
  }

  /**
   * Desactiva la entidad
   */
  destroy() {
    this.active = false;
  }

  /**
   * Cambia la imagen de la entidad
   * @param {HTMLImageElement} newImage - Nueva imagen
   */
  setImage(newImage) {
    this.image = newImage;
    // NO cambiar width/height para mantener tamaño y posición
  }
}

export default Entity;
