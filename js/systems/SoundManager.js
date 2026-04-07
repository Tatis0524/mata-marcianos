/**
 * @fileoverview Sistema de gestión de sonidos
 * @description Maneja todos los efectos de sonido y música del juego usando Web Audio API
 */

import { CONFIG } from '../config.js';

/**
 * Clase que gestiona todos los sonidos del juego
 * @singleton
 */
export class SoundManager {
  constructor() {
    this.enabled = CONFIG.sounds.enabled;
    this.audioContext = null;
    this.sounds = {};
    this.musicGainNode = null;
    this.effectsGainNode = null;
    this.masterGainNode = null;
    this.initialized = false;
    
    // Música de fondo
    this.backgroundMusicSource = null;
    this.backgroundMusicBuffer = null;
    this.isMusicPlaying = false;
  }

  /**
   * Inicializa el contexto de audio
   * @returns {Promise<void>}
   */
  async init() {
    if (this.initialized) return;
    
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // Crear nodos de ganancia para control de volumen
      this.masterGainNode = this.audioContext.createGain();
      this.masterGainNode.gain.value = CONFIG.sounds.volume.master;
      this.masterGainNode.connect(this.audioContext.destination);
      
      this.musicGainNode = this.audioContext.createGain();
      this.musicGainNode.gain.value = CONFIG.sounds.volume.music;
      this.musicGainNode.connect(this.masterGainNode);
      
      this.effectsGainNode = this.audioContext.createGain();
      this.effectsGainNode.gain.value = CONFIG.sounds.volume.effects;
      this.effectsGainNode.connect(this.masterGainNode);
      
      // Generar sonidos proceduralmente
      this.generateSounds();
      
      this.initialized = true;
    } catch (error) {
      console.warn('Web Audio API no disponible:', error);
      this.enabled = false;
    }
  }

  /**
   * Genera sonidos proceduralmente usando Web Audio API
   */
  generateSounds() {
    // Sonido de disparo del jugador
    this.sounds.playerShoot = () => this.playTone(800, 0.1, 'square', 0.3);
    
    // Sonido de disparo enemigo
    this.sounds.enemyShoot = () => this.playTone(300, 0.15, 'sawtooth', 0.2);
    
    // Sonido de impacto en enemigo
    this.sounds.hit = () => this.playNoise(0.1, 0.5);
    
    // Sonido de muerte de enemigo
    this.sounds.enemyDeath = () => {
      this.playTone(400, 0.1, 'square', 0.4);
      setTimeout(() => this.playTone(200, 0.2, 'square', 0.3), 50);
    };
    
    // Sonido de muerte del jugador
    this.sounds.playerDeath = () => {
      this.playTone(300, 0.1, 'sawtooth', 0.5);
      setTimeout(() => this.playTone(200, 0.15, 'sawtooth', 0.4), 100);
      setTimeout(() => this.playTone(100, 0.3, 'sawtooth', 0.3), 200);
    };
    
    // Sonido de power-up recogido
    this.sounds.powerUp = () => {
      this.playTone(523, 0.1, 'sine', 0.3);
      setTimeout(() => this.playTone(659, 0.1, 'sine', 0.3), 100);
      setTimeout(() => this.playTone(784, 0.15, 'sine', 0.3), 200);
    };
    
    // Sonido de pausa
    this.sounds.pause = () => this.playTone(440, 0.2, 'sine', 0.2);
    
    // Sonido de inicio de juego
    this.sounds.gameStart = () => {
      this.playTone(262, 0.1, 'square', 0.3);
      setTimeout(() => this.playTone(330, 0.1, 'square', 0.3), 100);
      setTimeout(() => this.playTone(392, 0.1, 'square', 0.3), 200);
      setTimeout(() => this.playTone(523, 0.2, 'square', 0.4), 300);
    };
    
    // Sonido de game over
    this.sounds.gameOver = () => {
      this.playTone(392, 0.2, 'sawtooth', 0.4);
      setTimeout(() => this.playTone(330, 0.2, 'sawtooth', 0.4), 200);
      setTimeout(() => this.playTone(262, 0.4, 'sawtooth', 0.4), 400);
    };
    
    // Sonido de victoria
    this.sounds.victory = () => {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        setTimeout(() => this.playTone(freq, 0.15, 'square', 0.3), i * 150);
      });
    };

// Sonido de botón/menú
    this.sounds.menuSelect = () => this.playTone(600, 0.05, 'sine', 0.2);
    
    // Sonido de nivel completado
    this.sounds.levelComplete = () => {
      const notes = [392, 494, 587, 784];
      notes.forEach((freq, i) => {
        setTimeout(() => this.playTone(freq, 0.2, 'square', 0.3), i * 120);
      });
    };
  }

  /**
   * Genera y reproduce música de fondo procedural
   */
  startBackgroundMusic() {
    // Solo iniciar si el sonido está habilitado y no está ya reproduciéndose
    if (!this.enabled || !this.audioContext || this.isMusicPlaying) return;
    
    try {
      // Asegurar que el contexto esté activo
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }
      
      this.isMusicPlaying = true;
      this.playBackgroundLoop();
    } catch (error) {
      console.warn('Error starting background music:', error);
    }
  }

  /**
   * Loop de música de fondo
   */
  playBackgroundLoop() {
    if (!this.isMusicPlaying || !this.enabled) return;
    
    // Notas base para el loop (estilo espacial/arcade)
    const bassNotes = [65.41, 82.41, 73.42, 87.31]; // C2, E2, D2, F2
    const melodyNotes = [261.63, 329.63, 293.66, 349.23, 392.00, 329.63]; // C4, E4, D4, F4, G4, E4
    
    const loopDuration = 4000; // 4 segundos por loop
    const noteInterval = loopDuration / bassNotes.length;
    
    // Reproducir notas de bajo
    bassNotes.forEach((freq, i) => {
      setTimeout(() => {
        if (this.isMusicPlaying) {
          this.playMusicTone(freq, noteInterval / 1000 * 0.8, 'sine', 0.15);
        }
      }, i * noteInterval);
    });
    
    // Reproducir melodía
    const melodyInterval = loopDuration / melodyNotes.length;
    melodyNotes.forEach((freq, i) => {
      setTimeout(() => {
        if (this.isMusicPlaying) {
          this.playMusicTone(freq, melodyInterval / 1000 * 0.5, 'triangle', 0.1);
        }
      }, i * melodyInterval + 100);
    });
    
    // Repetir el loop
    setTimeout(() => {
      if (this.isMusicPlaying) {
        this.playBackgroundLoop();
      }
    }, loopDuration);
  }

  /**
   * Reproduce un tono de música (va al nodo de música)
   */
  playMusicTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!this.enabled || !this.audioContext || !this.musicGainNode) return;
    
    try {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      
      gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
      
      oscillator.connect(gainNode);
      gainNode.connect(this.musicGainNode);
      
      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + duration);
    } catch (error) {
      // Silenciar errores
    }
  }

  /**
   * Detiene la música de fondo
   */
  stopBackgroundMusic() {
    this.isMusicPlaying = false;
  }

  /**
   * Reproduce un tono simple
   * @param {number} frequency - Frecuencia en Hz
   * @param {number} duration - Duración en segundos
   * @param {string} type - Tipo de onda (sine, square, sawtooth, triangle)
   * @param {number} volume - Volumen (0-1)
   */
  playTone(frequency, duration, type = 'sine', volume = 0.5) {
    if (!this.enabled || !this.audioContext) return;
    
    try {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      
      gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
      
      oscillator.connect(gainNode);
      gainNode.connect(this.effectsGainNode);
      
      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + duration);
    } catch (error) {
      // Silenciar errores de audio
    }
  }

  /**
   * Reproduce ruido blanco
   * @param {number} duration - Duración en segundos
   * @param {number} volume - Volumen (0-1)
   */
  playNoise(duration, volume = 0.3) {
    if (!this.enabled || !this.audioContext) return;
    
    try {
      const bufferSize = this.audioContext.sampleRate * duration;
      const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();
      
      source.buffer = buffer;
      gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
      
      source.connect(gainNode);
      gainNode.connect(this.effectsGainNode);
      
      source.start();
    } catch (error) {
      // Silenciar errores de audio
    }
  }

  /**
   * Reproduce un sonido por nombre
   * @param {string} soundName - Nombre del sonido
   */
  play(soundName) {
    if (!this.enabled || !this.sounds[soundName]) return;
    
    // Asegurar que el contexto esté activo
    if (this.audioContext?.state === 'suspended') {
      this.audioContext.resume();
    }
    
    this.sounds[soundName]();
  }

  /**
   * Activa/desactiva el sonido
   * @param {boolean} enabled - Estado deseado
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      // Detener música de fondo al desactivar sonido
      this.stopBackgroundMusic();
      if (this.audioContext) {
        this.audioContext.suspend();
      }
    } else if (enabled && this.audioContext) {
      this.audioContext.resume();
      // Reiniciar música si estaba habilitada
      this.startBackgroundMusic();
    }
  }

  /**
   * Alterna el estado del sonido
   * @returns {boolean} Nuevo estado
   */
  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /**
   * Establece el volumen maestro
   * @param {number} volume - Volumen (0-1)
   */
  setMasterVolume(volume) {
    if (this.masterGainNode) {
      this.masterGainNode.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Establece el volumen de efectos
   * @param {number} volume - Volumen (0-1)
   */
  setEffectsVolume(volume) {
    if (this.effectsGainNode) {
      this.effectsGainNode.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

/**
   * Establece el volumen de música
   * @param {number} volume - Volumen (0-1)
   */
  setMusicVolume(volume) {
    if (this.musicGainNode) {
      this.musicGainNode.gain.value = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Obtiene el volumen maestro actual
   * @returns {number} Volumen (0-1)
   */
  getMasterVolume() {
    return this.masterGainNode ? this.masterGainNode.gain.value : CONFIG.sounds.volume.master;
  }

  /**
   * Obtiene el volumen de efectos actual
   * @returns {number} Volumen (0-1)
   */
  getEffectsVolume() {
    return this.effectsGainNode ? this.effectsGainNode.gain.value : CONFIG.sounds.volume.effects;
  }

  /**
   * Obtiene el volumen de música actual
   * @returns {number} Volumen (0-1)
   */
  getMusicVolume() {
    return this.musicGainNode ? this.musicGainNode.gain.value : CONFIG.sounds.volume.music;
  }

  /**
   * Verifica si el sonido está habilitado
   * @returns {boolean}
   */
  isEnabled() {
    return this.enabled;
  }
}

// Singleton
export const soundManager = new SoundManager();
export default soundManager;
