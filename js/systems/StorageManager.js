/**
 * @fileoverview Sistema de almacenamiento de puntuaciones
 * @description Maneja el guardado y recuperación de puntuaciones usando LocalStorage
 */

import { CONFIG } from '../config.js';
import { formatDate } from '../utils.js';

/**
 * Estructura de una puntuación guardada
 * @typedef {Object} ScoreEntry
 * @property {string} name - Nombre del jugador
 * @property {number} score - Puntuación obtenida
 * @property {string} date - Fecha formateada
 * @property {number} timestamp - Timestamp para ordenación
 * @property {number} level - Nivel alcanzado
 * @property {number} enemiesKilled - Enemigos eliminados
 */

/**
 * Clase que gestiona el almacenamiento de puntuaciones
 */
export class StorageManager {
  constructor() {
    this.storageKey = CONFIG.storage.key;
    this.maxScores = CONFIG.storage.maxScores;
  }

  /**
   * Obtiene todas las puntuaciones guardadas
   * @returns {ScoreEntry[]} Array de puntuaciones
   */
  getScores() {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (!data) return [];
      
      const scores = JSON.parse(data);
      return Array.isArray(scores) ? scores : [];
    } catch (error) {
      console.warn('Error al leer puntuaciones:', error);
      return [];
    }
  }

  /**
   * Guarda una nueva puntuación
   * @param {string} name - Nombre del jugador
   * @param {number} score - Puntuación obtenida
   * @param {Object} stats - Estadísticas adicionales
   * @returns {number} Posición en el ranking (-1 si no entra)
   */
  saveScore(name, score, stats = {}) {
    const scores = this.getScores();
    
    // Formato de fecha mas corto para mostrar
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const dateShort = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    
    const newEntry = {
      name: name.substring(0, 15) || 'Jugador',
      score: Math.round(score),
      date: dateShort,
      timestamp: Date.now(),
      level: stats.level || 1,
      enemiesKilled: stats.enemiesKilled || 0
    };
    
    // Añadir nueva puntuación
    scores.push(newEntry);
    
    // Ordenar por puntuación descendente
    scores.sort((a, b) => b.score - a.score);
    
    // Encontrar posición del nuevo score
    const position = scores.findIndex(s => s.timestamp === newEntry.timestamp);
    
    // Mantener solo las mejores puntuaciones
    const topScores = scores.slice(0, this.maxScores);
    
    // Guardar
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(topScores));
    } catch (error) {
      console.warn('Error al guardar puntuación:', error);
    }
    
    // Devolver posición si está en el top
    return position < this.maxScores ? position + 1 : -1;
  }

  /**
   * Obtiene las mejores puntuaciones
   * @param {number} limit - Número máximo de puntuaciones
   * @returns {ScoreEntry[]} Array de mejores puntuaciones
   */
  getTopScores(limit = this.maxScores) {
    const scores = this.getScores();
    return scores.slice(0, limit);
  }

  /**
   * Verifica si una puntuación entraría en el top
   * @param {number} score - Puntuación a verificar
   * @returns {boolean} true si entraría en el top
   */
  isHighScore(score) {
    const scores = this.getScores();
    
    if (scores.length < this.maxScores) return true;
    
    const lowestTopScore = scores[scores.length - 1]?.score || 0;
    return score > lowestTopScore;
  }

  /**
   * Obtiene la mejor puntuación
   * @returns {ScoreEntry|null} Mejor puntuación o null
   */
  getBestScore() {
    const scores = this.getScores();
    return scores[0] || null;
  }

  /**
   * Limpia todas las puntuaciones
   */
  clearScores() {
    try {
      localStorage.removeItem(this.storageKey);
    } catch (error) {
      console.warn('Error al limpiar puntuaciones:', error);
    }
  }

  /**
   * Migra datos del formato antiguo al nuevo
   * Busca claves con formato de fecha antigua y las convierte
   */
  migrateOldData() {
    try {
      const newScores = [];
      const keysToRemove = [];
      
      // Buscar claves con formato antiguo (DD/MM/YYYY HH:MM:SS)
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        
        // Verificar si es una clave con formato de fecha antiguo
        if (key && /^\d{2}\/\d{2}\/\d{4}\s\d{2}:\d{2}:\d{2}$/.test(key)) {
          const value = localStorage.getItem(key);
          const score = parseInt(value, 10);
          
          if (!isNaN(score)) {
            newScores.push({
              name: 'Jugador',
              score: score,
              date: key,
              timestamp: this.parseDateString(key),
              level: 1,
              enemiesKilled: 0
            });
            keysToRemove.push(key);
          }
        }
      }
      
      // Si hay datos para migrar
      if (newScores.length > 0) {
        // Combinar con datos existentes
        const existingScores = this.getScores();
        const allScores = [...existingScores, ...newScores];
        
        // Ordenar y limitar
        allScores.sort((a, b) => b.score - a.score);
        const topScores = allScores.slice(0, this.maxScores);
        
        // Guardar en nuevo formato
        localStorage.setItem(this.storageKey, JSON.stringify(topScores));
        
        // Eliminar claves antiguas
        keysToRemove.forEach(key => localStorage.removeItem(key));
        
        console.log(`Migrados ${newScores.length} registros al nuevo formato`);
      }
    } catch (error) {
      console.warn('Error durante la migración de datos:', error);
    }
  }

  /**
   * Convierte string de fecha antiguo a timestamp
   * @param {string} dateStr - Fecha en formato DD/MM/YYYY HH:MM:SS
   * @returns {number} Timestamp
   */
  parseDateString(dateStr) {
    try {
      const [datePart, timePart] = dateStr.split(' ');
      const [day, month, year] = datePart.split('/').map(Number);
      const [hours, minutes, seconds] = timePart.split(':').map(Number);
      return new Date(year, month - 1, day, hours, minutes, seconds).getTime();
    } catch {
      return Date.now();
    }
  }
}

// Singleton
export const storageManager = new StorageManager();
export default storageManager;
