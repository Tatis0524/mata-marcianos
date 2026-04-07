/**
 * @fileoverview Funciones de utilidad para el juego
 * @description Helpers y funciones auxiliares reutilizables
 */

/**
 * Genera un número aleatorio entre 0 y el rango especificado
 * @param {number} range - Rango máximo (exclusivo)
 * @returns {number} Número aleatorio
 */
export const getRandomNumber = (range) => Math.floor(Math.random() * range);

/**
 * Genera un número aleatorio entre min y max
 * @param {number} min - Valor mínimo (inclusivo)
 * @param {number} max - Valor máximo (exclusivo)
 * @returns {number} Número aleatorio en el rango
 */
export const getRandomInRange = (min, max) => Math.floor(Math.random() * (max - min)) + min;

/**
 * Rellena con cero a la izquierda si el número es menor a 10
 * @param {number} number - Número a formatear
 * @returns {string} Número formateado
 */
export const padZero = (number) => number < 10 ? `0${number}` : String(number);

/**
 * Formatea una fecha para mostrar
 * @param {Date} date - Fecha a formatear
 * @returns {string} Fecha formateada
 */
export const formatDate = (date = new Date()) => {
  return `${padZero(date.getDate())}/${padZero(date.getMonth() + 1)}/${date.getFullYear()} ` +
         `${padZero(date.getHours())}:${padZero(date.getMinutes())}:${padZero(date.getSeconds())}`;
};

/**
 * Limita un valor entre un mínimo y un máximo
 * @param {number} value - Valor a limitar
 * @param {number} min - Valor mínimo
 * @param {number} max - Valor máximo
 * @returns {number} Valor limitado
 */
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Detecta colisión entre dos rectángulos (AABB)
 * @param {Object} rect1 - Primer rectángulo {x, y, width, height}
 * @param {Object} rect2 - Segundo rectángulo {x, y, width, height}
 * @param {number} padding - Padding para hacer el hitbox más pequeño
 * @returns {boolean} true si hay colisión
 */
export const checkCollision = (rect1, rect2, padding = 0) => {
  const r1 = {
    x: rect1.x + padding,
    y: rect1.y + padding,
    width: rect1.width - padding * 2,
    height: rect1.height - padding * 2
  };
  const r2 = {
    x: rect2.x + padding,
    y: rect2.y + padding,
    width: rect2.width - padding * 2,
    height: rect2.height - padding * 2
  };

  return r1.x < r2.x + r2.width &&
         r1.x + r1.width > r2.x &&
         r1.y < r2.y + r2.height &&
         r1.y + r1.height > r2.y;
};

/**
 * Detecta colisión circular (más precisa para sprites circulares)
 * @param {Object} circle1 - {x, y, radius}
 * @param {Object} circle2 - {x, y, radius}
 * @returns {boolean} true si hay colisión
 */
export const checkCircleCollision = (circle1, circle2) => {
  const dx = circle1.x - circle2.x;
  const dy = circle1.y - circle2.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance < circle1.radius + circle2.radius;
};

/**
 * Convierte un rectángulo a círculo para colisiones
 * @param {Object} rect - {x, y, width, height}
 * @returns {Object} {x, y, radius}
 */
export const rectToCircle = (rect) => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
  radius: Math.min(rect.width, rect.height) / 2 * 0.8 // 80% del tamaño para hitbox más justo
});

/**
 * Elimina un elemento de un array de forma eficiente
 * @param {Array} array - Array del que eliminar
 * @param {number} index - Índice a eliminar
 * @returns {Array} Array modificado
 */
export const removeFromArray = (array, index) => {
  if (index >= 0 && index < array.length) {
    array.splice(index, 1);
  }
  return array;
};

/**
 * Carga una imagen y devuelve una promesa
 * @param {string} src - Ruta de la imagen
 * @returns {Promise<HTMLImageElement>} Promesa con la imagen cargada
 */
export const loadImage = (src) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Error cargando imagen: ${src}`));
    img.src = src;
  });
};

/**
 * Carga múltiples imágenes en paralelo
 * @param {string[]} sources - Array de rutas de imágenes
 * @returns {Promise<HTMLImageElement[]>} Promesa con array de imágenes
 */
export const loadImages = (sources) => Promise.all(sources.map(loadImage));

/**
 * Debounce para funciones
 * @param {Function} func - Función a ejecutar
 * @param {number} wait - Tiempo de espera en ms
 * @returns {Function} Función con debounce
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Throttle para funciones
 * @param {Function} func - Función a ejecutar
 * @param {number} limit - Límite de tiempo en ms
 * @returns {Function} Función con throttle
 */
export const throttle = (func, limit) => {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};
