/**
 * @fileoverview Sistema de gestión de entrada
 * @description Maneja teclado, ratón y eventos táctiles con soporte para controles personalizables
 */

import { CONFIG } from '../config.js';

/**
 * Clase que gestiona todas las entradas del usuario
 */
export class InputManager {
  constructor() {
    // Estado de las teclas
    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      fire: false,
      pause: false,
      enter: false
    };
    
    // Teclas que solo deben activarse una vez por pulsación
    this.singlePressKeys = {
      pause: false,
      enter: false
    };
    
    // Callbacks para eventos
    this.callbacks = {
      onPause: null,
      onEnter: null,
      onFire: null
    };
    
    // Controles táctiles
    this.touchState = {
      left: false,
      right: false,
      up: false,
      down: false,
      fire: false
    };
    
    this.isTouchDevice = 'ontouchstart' in window;
    
    // Control de si estamos en modo de entrada de texto
    this.textInputMode = false;
    
    // Control de si estamos esperando una tecla para configurar
    this.waitingForKey = null;
    this.onKeyConfigured = null;
    
    // Mapeo de teclas personalizado
    this.customKeys = this.loadCustomKeys();
    
    // Bind de métodos
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
  }

  /**
   * Carga las teclas personalizadas del localStorage
   */
  loadCustomKeys() {
    try {
      const saved = localStorage.getItem('mataMurcielagos_controls');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Error loading custom controls:', e);
    }
    return null;
  }

  /**
   * Guarda las teclas personalizadas en localStorage
   */
  saveCustomKeys(keys) {
    try {
      localStorage.setItem('mataMurcielagos_controls', JSON.stringify(keys));
      this.customKeys = keys;
    } catch (e) {
      console.warn('Error saving custom controls:', e);
    }
  }

  /**
   * Obtiene las teclas actuales (personalizadas o por defecto)
   */
  getCurrentKeys() {
    return this.customKeys || CONFIG.defaultKeys;
  }

  /**
   * Reinicia los controles a los valores por defecto
   */
  resetToDefaultKeys() {
    try {
      localStorage.removeItem('mataMurcielagos_controls');
      this.customKeys = null;
    } catch (e) {
      console.warn('Error resetting controls:', e);
    }
  }

  /**
   * Inicia la espera de una tecla para configurar
   * @param {string} action - La acción a configurar (left, right, up, down, fire, pause)
   * @param {Function} callback - Callback cuando se configura la tecla
   */
  startKeyConfiguration(action, callback) {
    this.waitingForKey = action;
    this.onKeyConfigured = callback;
  }

  /**
   * Cancela la configuración de tecla
   */
  cancelKeyConfiguration() {
    this.waitingForKey = null;
    this.onKeyConfigured = null;
  }

  /**
   * Activa/desactiva el modo de entrada de texto
   * @param {boolean} enabled - Si el modo de texto está activo
   */
  setTextInputMode(enabled) {
    this.textInputMode = enabled;
    if (enabled) {
      this.resetAll();
    }
  }

  /**
   * Inicializa los event listeners
   */
  init() {
    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('keyup', this.handleKeyUp);
    
    if (this.isTouchDevice) {
      this.setupTouchControls();
    }
  }

  /**
   * Limpia los event listeners
   */
  destroy() {
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('keyup', this.handleKeyUp);
  }

  /**
   * Maneja el evento keydown
   * @param {KeyboardEvent} event - Evento de teclado
   */
  handleKeyDown(event) {
    // Si estamos esperando una tecla para configurar
    if (this.waitingForKey) {
      event.preventDefault();
      const keyCode = event.code;
      
      // No permitir ciertas teclas
      if (['Tab', 'CapsLock', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight'].includes(keyCode)) {
        return;
      }
      
      const currentKeys = this.getCurrentKeys();
      const newKeys = { ...currentKeys };
      
      // Establecer la nueva tecla
      newKeys[this.waitingForKey] = [keyCode];
      
      this.saveCustomKeys(newKeys);
      
      if (this.onKeyConfigured) {
        this.onKeyConfigured(this.waitingForKey, keyCode);
      }
      
      this.waitingForKey = null;
      this.onKeyConfigured = null;
      return;
    }
    
    // Si estamos en modo de entrada de texto, no procesar teclas de movimiento
    if (this.textInputMode) {
      return;
    }
    
    const action = this.getActionFromKey(event.code);
    
    if (action) {
      event.preventDefault();
      
      // Para teclas de una sola pulsación
      if (this.singlePressKeys.hasOwnProperty(action)) {
        if (!this.singlePressKeys[action]) {
          this.keys[action] = true;
          this.singlePressKeys[action] = true;
          
          // Ejecutar callback si existe
          if (action === 'pause' && this.callbacks.onPause) {
            this.callbacks.onPause();
          }
          if (action === 'enter' && this.callbacks.onEnter) {
            this.callbacks.onEnter();
          }
        }
      } else {
        this.keys[action] = true;
      }
    }
  }

  /**
   * Maneja el evento keyup
   * @param {KeyboardEvent} event - Evento de teclado
   */
  handleKeyUp(event) {
    if (this.textInputMode) return;
    
    const action = this.getActionFromKey(event.code);
    
    if (action) {
      event.preventDefault();
      this.keys[action] = false;
      
      // Resetear estado de teclas de una sola pulsación
      if (this.singlePressKeys.hasOwnProperty(action)) {
        this.singlePressKeys[action] = false;
      }
    }
  }

  /**
   * Obtiene la acción correspondiente a una tecla
   * @param {string} keyCode - Código de la tecla
   * @returns {string|null} Acción o null
   */
  getActionFromKey(keyCode) {
    const keys = this.getCurrentKeys();
    for (const [action, keyCodes] of Object.entries(keys)) {
      if (keyCodes.includes(keyCode)) {
        return action;
      }
    }
    return null;
  }

  /**
   * Obtiene el nombre legible de una tecla
   * @param {string} keyCode - Código de la tecla
   * @returns {string} Nombre legible
   */
  getKeyDisplayName(keyCode) {
    const displayNames = {
      'ArrowLeft': 'Izquierda',
      'ArrowRight': 'Derecha',
      'ArrowUp': 'Arriba',
      'ArrowDown': 'Abajo',
      'Space': 'Espacio',
      'Escape': 'Esc',
      'KeyA': 'A',
      'KeyB': 'B',
      'KeyC': 'C',
      'KeyD': 'D',
      'KeyE': 'E',
      'KeyF': 'F',
      'KeyG': 'G',
      'KeyH': 'H',
      'KeyI': 'I',
      'KeyJ': 'J',
      'KeyK': 'K',
      'KeyL': 'L',
      'KeyM': 'M',
      'KeyN': 'N',
      'KeyO': 'O',
      'KeyP': 'P',
      'KeyQ': 'Q',
      'KeyR': 'R',
      'KeyS': 'S',
      'KeyT': 'T',
      'KeyU': 'U',
      'KeyV': 'V',
      'KeyW': 'W',
      'KeyX': 'X',
      'KeyY': 'Y',
      'KeyZ': 'Z',
      'Digit0': '0',
      'Digit1': '1',
      'Digit2': '2',
      'Digit3': '3',
      'Digit4': '4',
      'Digit5': '5',
      'Digit6': '6',
      'Digit7': '7',
      'Digit8': '8',
      'Digit9': '9',
      'Enter': 'Enter',
      'Backspace': 'Retroceso',
      'Tab': 'Tab'
    };
    return displayNames[keyCode] || keyCode.replace('Key', '').replace('Digit', '');
  }

  /**
   * Configura controles táctiles
   */
  setupTouchControls() {
    // Los controles táctiles se crean en el UI
    // Aquí solo manejamos los eventos
  }

  /**
   * Maneja el inicio de un toque
   * @param {string} action - Acción asociada al control
   */
  handleTouchStart(action) {
    if (this.touchState.hasOwnProperty(action)) {
      this.touchState[action] = true;
      this.keys[action] = true;
    }
  }

  /**
   * Maneja el fin de un toque
   * @param {string} action - Acción asociada al control
   */
  handleTouchEnd(action) {
    if (this.touchState.hasOwnProperty(action)) {
      this.touchState[action] = false;
      this.keys[action] = false;
    }
  }

  /**
   * Verifica si una acción está activa
   * @param {string} action - Acción a verificar
   * @returns {boolean} true si está activa
   */
  isPressed(action) {
    return this.keys[action] || this.touchState[action] || false;
  }

  /**
   * Obtiene el estado de movimiento actual
   * @returns {Object} Estado de movimiento
   */
  getMovementState() {
    return {
      left: this.isPressed('left'),
      right: this.isPressed('right'),
      up: this.isPressed('up'),
      down: this.isPressed('down')
    };
  }

  /**
   * Verifica si se está disparando
   * @returns {boolean} true si se dispara
   */
  isFiring() {
    return this.isPressed('fire');
  }

  /**
   * Registra un callback para el evento de pausa
   * @param {Function} callback - Función a ejecutar
   */
  onPause(callback) {
    this.callbacks.onPause = callback;
  }

  /**
   * Registra un callback para el evento de enter
   * @param {Function} callback - Función a ejecutar
   */
  onEnter(callback) {
    this.callbacks.onEnter = callback;
  }

  /**
   * Resetea todas las teclas
   */
  resetAll() {
    Object.keys(this.keys).forEach(key => {
      this.keys[key] = false;
    });
    Object.keys(this.touchState).forEach(key => {
      this.touchState[key] = false;
    });
    Object.keys(this.singlePressKeys).forEach(key => {
      this.singlePressKeys[key] = false;
    });
  }
}

// Singleton
export const inputManager = new InputManager();
export default inputManager;
