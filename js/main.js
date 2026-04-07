/**
 * @fileoverview Punto de entrada principal del juego
 * @description Inicializa el juego cuando el DOM está listo
 * @version 2.0.0
 */

import { Game } from './Game.js';

/**
 * Variable global del juego para depuración
 * @type {Game|null}
 */
let gameInstance = null;

/**
 * Inicializa el juego cuando el DOM está listo
 */
async function initGame() {
  const canvas = document.getElementById('canvas');
  
  if (!canvas) {
    console.error('No se encontró el elemento canvas');
    return;
  }
  
  // Verificar soporte de canvas
  if (!canvas.getContext) {
    console.error('Tu navegador no soporta HTML5 Canvas');
    showUnsupportedMessage(canvas);
    return;
  }
  
  try {
    // Crear e inicializar el juego
    gameInstance = new Game(canvas);
    await gameInstance.init();
    
    // Exponer para depuración
    if (typeof window !== 'undefined') {
      window.game = gameInstance;
    }
  } catch (error) {
    console.error('Error al inicializar el juego:', error);
  }
}

/**
 * Muestra mensaje de navegador no soportado
 * @param {HTMLElement} canvas - Elemento canvas
 */
function showUnsupportedMessage(canvas) {
  const container = canvas.parentElement;
  if (container) {
    container.innerHTML = `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        background: #1a1a2e;
        color: #fff;
        font-family: Arial, sans-serif;
        padding: 2rem;
        text-align: center;
      ">
        <h2 style="color: #ff6b6b; margin-bottom: 1rem;">Navegador No Soportado</h2>
        <p>Tu navegador no soporta HTML5 Canvas.</p>
        <p>Por favor, actualiza tu navegador o usa uno moderno como:</p>
        <ul style="list-style: none; padding: 0; margin-top: 1rem;">
          <li>Google Chrome</li>
          <li>Mozilla Firefox</li>
          <li>Microsoft Edge</li>
          <li>Safari</li>
        </ul>
      </div>
    `;
  }
}

// Inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}

// Exportar para uso como módulo
export { gameInstance, initGame };
