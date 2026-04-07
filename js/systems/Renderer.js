/**
 * @fileoverview Sistema de renderizado
 * @description Maneja todo el dibujado en el canvas incluyendo HUD y UI
 */

import { CONFIG } from '../config.js';

/**
 * Clase que gestiona el renderizado del juego
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas - Canvas principal
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Buffer para double buffering
    this.buffer = document.createElement('canvas');
    this.buffer.width = canvas.width;
    this.buffer.height = canvas.height;
    this.bufferCtx = this.buffer.getContext('2d');
    
    // Imagenes de fondo
    this.backgroundMain = null;
    this.backgroundBoss = null;
    this.currentBackground = null;
  }

  /**
   * Redimensiona el canvas
   */
  resize(width, height) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.buffer.width = width;
    this.buffer.height = height;
  }

  /**
   * Dibuja un rectangulo con esquinas redondeadas
   */
  drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Establece las imagenes de fondo
   */
  setBackgrounds(main, boss) {
    this.backgroundMain = main;
    this.backgroundBoss = boss;
    this.currentBackground = main;
  }

  /**
   * Cambia al fondo del jefe
   */
  setBossBackground(isBoss) {
    this.currentBackground = isBoss ? this.backgroundBoss : this.backgroundMain;
  }

  /**
   * Limpia el buffer
   */
  clear() {
    this.bufferCtx.clearRect(0, 0, this.buffer.width, this.buffer.height);
  }

  /**
   * Dibuja el fondo
   */
  drawBackground() {
    if (this.currentBackground) {
      // Escalar el fondo para que cubra todo el canvas
      this.bufferCtx.drawImage(this.currentBackground, 0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.bufferCtx.fillStyle = CONFIG.canvas.backgroundColor;
      this.bufferCtx.fillRect(0, 0, this.buffer.width, this.buffer.height);
    }
  }

  /**
   * Renderiza el buffer al canvas principal
   */
  render() {
    this.ctx.drawImage(this.buffer, 0, 0);
  }

  /**
   * Dibuja el HUD del juego
   */
  drawHUD(player, level, enemiesRemaining, isPaused, onPauseClick) {
    const ctx = this.bufferCtx;
    const ui = CONFIG.ui;
    
    // Panel superior semitransparente
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, this.canvas.width, 55);
    
    // Barra de vida
    this.drawHealthBar(player.lives, player.maxLives);
    
    // Puntuacion
    ctx.fillStyle = ui.colors.text;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`Puntos: ${player.score}`, this.canvas.width - 100, 25);
    
    // Nivel
    ctx.fillStyle = ui.colors.accent;
    ctx.textAlign = 'center';
    ctx.fillText(`Nivel ${level}`, this.canvas.width / 2, 25);
    
    // Enemigos restantes
    ctx.fillStyle = ui.colors.textSecondary;
    ctx.font = '14px Arial';
    ctx.fillText(`Enemigos: ${enemiesRemaining}`, this.canvas.width / 2, 42);
    
    // Boton de pausa
    this.drawPauseButton(isPaused);
    
    // Indicadores de power-ups activos
    this.drawPowerUpIndicators(player.activePowerUps);

    // Boton Menu - esquina inferior derecha
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    this.drawRoundedRect(ctx, this.canvas.width - 90, this.canvas.height - 40, 80, 28, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MENU (M)', this.canvas.width - 50, this.canvas.height - 26);
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * Dibuja el boton de pausa
   */
  drawPauseButton(isPaused) {
    const ctx = this.bufferCtx;
    const btnX = this.canvas.width - 75;
    const btnY = 12;
    const btnWidth = 60;
    const btnHeight = 30;
    
    // Fondo del boton
    ctx.fillStyle = isPaused ? '#ffaa00' : 'rgba(255, 255, 255, 0.2)';
    this.drawRoundedRect(ctx, btnX, btnY, btnWidth, btnHeight, 5);
    ctx.fill();
    
    // Borde
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Texto
    ctx.fillStyle = isPaused ? '#000000' : '#ffffff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isPaused ? 'PLAY' : 'PAUSA', btnX + btnWidth / 2, btnY + btnHeight / 2);
    ctx.textBaseline = 'alphabetic';
  }

  drawMenuConfirmScreen() {
  const ctx = this.bufferCtx;
  const centerX = this.canvas.width / 2;
  const centerY = this.canvas.height / 2;

  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

  ctx.fillStyle = CONFIG.ui.colors.warning;
  ctx.font = 'bold 28px Impact, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¿Volver al Menú?', centerX, centerY - 40);

  ctx.fillStyle = '#ffffff';
  ctx.font = '16px Arial';
  ctx.fillText('Perderás el progreso actual', centerX, centerY - 10);

  const buttons = [
    { label: 'SÍ, SALIR  (Enter)', y: centerY + 20, color: CONFIG.ui.colors.danger },
    { label: 'CANCELAR  (Esc)', y: centerY + 75, color: CONFIG.ui.colors.accent }
  ];

  buttons.forEach(btn => {
    const w = 220, h = 40;
    ctx.fillStyle = btn.color;
    this.drawRoundedRect(ctx, centerX - w / 2, btn.y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 15px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText(btn.label, centerX, btn.y + h / 2);
    ctx.textBaseline = 'alphabetic';
  });
}

  /**
   * Dibuja la barra de vida
   */
  drawHealthBar(lives, maxLives) {
    const ctx = this.bufferCtx;
    const bar = CONFIG.ui.healthBar;
    
    ctx.fillStyle = CONFIG.ui.colors.text;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Vidas:', bar.x, bar.y + 14);
    
    const barX = bar.x + 50;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(barX, bar.y, bar.width, bar.height);
    
    const healthWidth = (bar.width / maxLives) * lives;
    const healthPercent = lives / maxLives;
    
    let healthColor;
    if (healthPercent > 0.6) {
      healthColor = CONFIG.ui.colors.success;
    } else if (healthPercent > 0.3) {
      healthColor = CONFIG.ui.colors.warning;
    } else {
      healthColor = CONFIG.ui.colors.danger;
    }
    
    ctx.fillStyle = healthColor;
    ctx.fillRect(barX, bar.y, healthWidth, bar.height);
    
    ctx.strokeStyle = CONFIG.ui.colors.text;
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, bar.y, bar.width, bar.height);
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 1; i < maxLives; i++) {
      const x = barX + (bar.width / maxLives) * i;
      ctx.beginPath();
      ctx.moveTo(x, bar.y);
      ctx.lineTo(x, bar.y + bar.height);
      ctx.stroke();
    }
  }

  /**
   * Dibuja indicadores de power-ups activos
   */
  drawPowerUpIndicators(powerUps) {
    const ctx = this.bufferCtx;
    const startX = 20;
    const y = this.canvas.height - 30;
    let x = startX;
    
    const indicators = [
      { key: 'rapidFire', color: '#ffff00', label: 'R' },
      { key: 'shield', color: '#00ffff', label: 'S' },
      { key: 'doubleDamage', color: '#ff6600', label: 'x2' }
    ];
    
    indicators.forEach(indicator => {
      if (powerUps[indicator.key]) {
        ctx.save();
        ctx.shadowColor = indicator.color;
        ctx.shadowBlur = 10;
        
        ctx.fillStyle = indicator.color;
        ctx.beginPath();
        ctx.arc(x + 12, y, 12, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(indicator.label, x + 12, y);
        
        ctx.restore();
        
        x += 30;
      }
    });
  }

  /**
   * Dibuja la pantalla del menu principal
   */
  drawMenuScreen(logo, highScores, selectedOption = 0) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    if (this.currentBackground) {
      ctx.drawImage(this.currentBackground, 0, 0, this.canvas.width, this.canvas.height);
    } else {
      ctx.fillStyle = CONFIG.canvas.backgroundColor;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Titulo
    ctx.save();
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 52px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = CONFIG.ui.colors.primary;
    ctx.shadowBlur = 25;
    ctx.fillText('MATA', centerX, 80);
    ctx.fillText('MARCIANOS', centerX, 140);
    ctx.restore();
    
    // Botones del menu
    const buttons = [
      { label: 'JUGAR', y: centerY - 80 },
      { label: 'INSTRUCCIONES', y: centerY - 20 },
      { label: 'CONFIGURACION', y: centerY + 40 },
      { label: 'SALIR', y: centerY + 100 }
    ];
    
    buttons.forEach((btn, index) => {
      const btnWidth = 280;
      const btnHeight = 45;
      const btnX = centerX - btnWidth / 2;
      const isSelected = selectedOption === index;
      
      const gradient = ctx.createLinearGradient(btnX, btn.y, btnX, btn.y + btnHeight);
      if (index === 0) {
        gradient.addColorStop(0, isSelected ? '#00ffaa' : '#00ff88');
        gradient.addColorStop(1, isSelected ? '#00dd88' : '#00cc6a');
      } else if (index === 3) {
        gradient.addColorStop(0, isSelected ? '#ff6666' : '#ff4444');
        gradient.addColorStop(1, isSelected ? '#dd4444' : '#cc3333');
      } else {
        gradient.addColorStop(0, isSelected ? '#5eddd5' : '#4ecdc4');
        gradient.addColorStop(1, isSelected ? '#4cc5bd' : '#3db5ad');
      }
      
      ctx.save();
      ctx.shadowColor = index === 0 ? '#00ff88' : index === 3 ? '#ff4444' : '#4ecdc4';
      ctx.shadowBlur = isSelected ? 20 : 15;
      ctx.fillStyle = gradient;
      this.drawRoundedRect(ctx, btnX, btn.y, btnWidth, btnHeight, 8);
      ctx.fill();
      ctx.restore();
      
      // Borde si esta seleccionado
      if (isSelected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        this.drawRoundedRect(ctx, btnX, btn.y, btnWidth, btnHeight, 8);
        ctx.stroke();
      }
      
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, centerX, btn.y + btnHeight / 2);
    });
    
    // Instrucciones de teclas
    ctx.fillStyle = CONFIG.ui.colors.textSecondary;
    ctx.font = '14px Arial';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Flechas: Navegar | Enter: Seleccionar | Clic: Seleccionar', centerX, centerY + 170);
    
    // Mejores puntuaciones
    if (highScores && highScores.length > 0) {
      ctx.fillStyle = CONFIG.ui.colors.accent;
      ctx.font = 'bold 16px Arial';
      ctx.fillText('TOP 3 PUNTUACIONES', centerX, centerY + 210);
      
      ctx.fillStyle = CONFIG.ui.colors.text;
      ctx.font = '14px Arial';
      highScores.slice(0, 3).forEach((score, i) => {
        const y = centerY + 235 + i * 22;
        const medal = i === 0 ? '1.' : i === 1 ? '2.' : '3.';
        const dateStr = score.date ? ` (${score.date})` : '';
        ctx.fillText(`${medal} ${score.name || 'Jugador'}: ${score.score} pts${dateStr}`, centerX, y);
      });
    }
    
    // Version
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = '12px Arial';
    ctx.fillText('v4.0 - JavaScript ES6+ / Canvas', centerX, this.canvas.height - 20);
  }

  /**
   * Dibuja la pantalla de instrucciones
   */
  drawInstructionsScreen(currentKeys, inputManager) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    
    // Fondo oscuro con mejor contraste
    ctx.fillStyle = 'rgba(10, 10, 30, 0.95)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Titulo
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 36px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('INSTRUCCIONES', centerX, 50);
    
    // Fondo para el contenido
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.drawRoundedRect(ctx, 40, 70, this.canvas.width - 80, this.canvas.height - 150, 10);
    ctx.fill();
    
    const startY = 100;
    const lineHeight = 24;
    let y = startY;
    
    // OBJETIVO
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = 'bold 18px Arial';
    ctx.fillText('OBJETIVO', centerX, y);
    y += lineHeight;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Arial';
    ctx.fillText('Destruye a todos los marcianos enemigos', centerX, y);
    y += lineHeight - 4;
    ctx.fillText('y derrota al jefe final de cada nivel.', centerX, y);
    y += lineHeight + 10;
    
    // CONTROLES
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = 'bold 18px Arial';
    ctx.fillText('CONTROLES ACTUALES', centerX, y);
    y += lineHeight;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Arial';
    const leftKey = inputManager.getKeyDisplayName(currentKeys.left[0]);
    const rightKey = inputManager.getKeyDisplayName(currentKeys.right[0]);
    const upKey = inputManager.getKeyDisplayName(currentKeys.up[0]);
    const downKey = inputManager.getKeyDisplayName(currentKeys.down[0]);
    const fireKey = inputManager.getKeyDisplayName(currentKeys.fire[0]);
    const pauseKey = inputManager.getKeyDisplayName(currentKeys.pause[0]);
    
    ctx.fillText(`Movimiento: ${leftKey} / ${rightKey} / ${upKey} / ${downKey}`, centerX, y);
    y += lineHeight - 4;
    ctx.fillText(`Disparar: ${fireKey}  |  Pausar: ${pauseKey}`, centerX, y);
    y += lineHeight + 10;
    
    // POWER-UPS
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = 'bold 18px Arial';
    ctx.fillText('POWER-UPS', centerX, y);
    y += lineHeight;
    
    ctx.font = '15px Arial';
    const powerUps = [
      { color: '#ffff00', label: 'R', desc: 'Disparo rapido' },
      { color: '#00ffff', label: 'S', desc: 'Escudo protector' },
      { color: '#ff69b4', label: '+', desc: 'Vida extra' },
      { color: '#ff6600', label: 'x2', desc: 'Doble dano' }
    ];
    
    powerUps.forEach(pu => {
      ctx.fillStyle = pu.color;
      ctx.fillText(`[${pu.label}]`, centerX - 80, y);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(pu.desc, centerX + 20, y);
      y += lineHeight - 4;
    });
    y += 10;
    
    // PUNTUACION
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = 'bold 18px Arial';
    ctx.fillText('PUNTUACION', centerX, y);
    y += lineHeight;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px Arial';
    ctx.fillText('10 puntos por enemigo eliminado', centerX, y);
    y += lineHeight - 4;
    ctx.fillText('50 puntos por derrotar al jefe', centerX, y);
    y += lineHeight - 4;
    ctx.fillText('5 puntos bonus por cada vida restante', centerX, y);
    y += lineHeight + 10;
    
    // Info adicional
    ctx.fillStyle = CONFIG.ui.colors.textSecondary;
    ctx.font = '14px Arial';
    ctx.fillText('El juego tiene 5 niveles de dificultad progresiva.', centerX, y);
    y += lineHeight - 4;
    ctx.fillText('Los controles se pueden personalizar en Configuracion.', centerX, y);
    
    // Boton volver
    const btnY = this.canvas.height - 60;
    const btnWidth = 200;
    const btnHeight = 40;
    
    ctx.fillStyle = CONFIG.ui.colors.accent;
    this.drawRoundedRect(ctx, centerX - btnWidth / 2, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText('VOLVER (ESC)', centerX, btnY + btnHeight / 2);
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * Dibuja la pantalla de configuracion
   */
  drawSettingsScreen(settings, selectedOption, soundManager) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    
    // Fondo oscuro con mejor contraste
    ctx.fillStyle = 'rgba(10, 10, 30, 0.95)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Titulo
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 36px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CONFIGURACION', centerX, 60);
    
    const currentSize = CONFIG.canvasSizes[settings.canvasSize] || CONFIG.canvasSizes[0];
    
    const options = [
      { label: 'Volumen General', value: Math.round(soundManager.getMasterVolume() * 100) + '%', key: 'master' },
      { label: 'Volumen Efectos', value: Math.round(soundManager.getEffectsVolume() * 100) + '%', key: 'effects' },
      { label: 'Volumen Musica', value: Math.round(soundManager.getMusicVolume() * 100) + '%', key: 'music' },
      { label: 'Dificultad', value: CONFIG.difficultySettings[settings.difficulty].label, key: 'difficulty' },
      // DESPUÉS
      { label: 'Tamano Pantalla', value: currentSize.width + 'x' + currentSize.height, key: 'canvasSize' },
      { label: 'Configurar Controles', value: '>', key: 'controls' },
      { label: 'Volver', value: '', key: 'back' }
    ];
    
    const startY = 110;
    const itemHeight = 55;
    
    options.forEach((option, i) => {
      const y = startY + i * itemHeight;
      const isSelected = selectedOption === i;
      
      // Fondo de opcion
      if (isSelected) {
        ctx.fillStyle = 'rgba(0, 255, 136, 0.25)';
        this.drawRoundedRect(ctx, centerX - 220, y - 5, 440, 45, 8);
        ctx.fill();
        ctx.strokeStyle = CONFIG.ui.colors.primary;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        this.drawRoundedRect(ctx, centerX - 220, y - 5, 440, 45, 8);
        ctx.fill();
      }
      
      // Etiqueta
      ctx.fillStyle = isSelected ? CONFIG.ui.colors.primary : '#ffffff';
      ctx.font = isSelected ? 'bold 18px Arial' : '18px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(option.label, centerX - 200, y + 22);
      
      // Valor (centrado entre las flechas)
      if (option.value) {
        ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255,255,255,0.8)';
        ctx.font = isSelected ? 'bold 16px Arial' : '16px Arial';
        ctx.textAlign = 'center';
        
        // Si tiene flechas, el valor va entre ellas
        if (['master', 'effects', 'music', 'difficulty', 'canvasSize'].includes(option.key)) {
          ctx.fillText(option.value, centerX + 160, y + 22);
        } else {
          ctx.textAlign = 'right';
          ctx.fillText(option.value, centerX + 200, y + 22);
        }
      }
      
      // Flechas para ajustes
      if (['master', 'effects', 'music', 'difficulty', 'canvasSize'].includes(option.key)) {
        ctx.fillStyle = isSelected ? CONFIG.ui.colors.accent : 'rgba(255,255,255,0.5)';
        ctx.font = 'bold 22px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('<', centerX + 110, y + 24); // flecha izquierda
        ctx.fillText('>', centerX + 210, y + 24); // flecha derecha
      }
    });
    
    // Instrucciones
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Flechas: Navegar | Izq/Der o Clic en flechas: Ajustar', centerX, this.canvas.height - 50);
    ctx.fillText('Enter o Clic: Seleccionar | ESC: Volver', centerX, this.canvas.height - 30);
  }

  /**
   * Dibuja la pantalla de configuracion de controles
   */
  drawControlsScreen(currentKeys, selectedControl, waitingForKey, inputManager) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    
    // Fondo oscuro con mejor contraste
    ctx.fillStyle = 'rgba(10, 10, 30, 0.95)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Titulo
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 36px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CONTROLES', centerX, 60);
    
    const controls = [
      { label: 'Mover Izquierda', action: 'left' },
      { label: 'Mover Derecha', action: 'right' },
      { label: 'Mover Arriba', action: 'up' },
      { label: 'Mover Abajo', action: 'down' },
      { label: 'Disparar', action: 'fire' },
      { label: 'Pausar', action: 'pause' },
      { label: 'Restablecer por Defecto', action: 'reset' },
      { label: 'Volver', action: 'back' }
    ];
    
    const startY = 100;
    const itemHeight = 55;
    
    controls.forEach((control, i) => {
      const y = startY + i * itemHeight;
      const isSelected = selectedControl === i;
      const isWaiting = waitingForKey === control.action;
      
      // Fondo de opcion
      if (isSelected) {
        ctx.fillStyle = 'rgba(0, 255, 136, 0.25)';
        this.drawRoundedRect(ctx, centerX - 220, y - 5, 440, 45, 8);
        ctx.fill();
        ctx.strokeStyle = CONFIG.ui.colors.primary;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        this.drawRoundedRect(ctx, centerX - 220, y - 5, 440, 45, 8);
        ctx.fill();
      }
      
      ctx.fillStyle = isSelected ? CONFIG.ui.colors.primary : '#ffffff';
      ctx.font = isSelected ? 'bold 18px Arial' : '18px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(control.label, centerX - 200, y + 22);
      
      if (control.action !== 'reset' && control.action !== 'back') {
        ctx.textAlign = 'right';
        if (isWaiting) {
          ctx.fillStyle = CONFIG.ui.colors.warning;
          ctx.fillText('Presiona una tecla...', centerX + 200, y + 22);
        } else {
          const keyDisplay = inputManager.getKeyDisplayName(currentKeys[control.action][0]);
          ctx.fillStyle = isSelected ? '#ffffff' : CONFIG.ui.colors.textSecondary;
          ctx.fillText(keyDisplay, centerX + 200, y + 22);
        }
      }
    });
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Enter o Clic: Cambiar tecla | ESC: Volver', centerX, this.canvas.height - 30);
  }

  /**
   * Dibuja la pantalla de entrada de nombre al inicio
   */
  drawNameEntryStartScreen(name) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    if (this.currentBackground) {
      ctx.drawImage(this.currentBackground, 0, 0, this.canvas.width, this.canvas.height);
    }
    
    ctx.fillStyle = 'rgba(10, 10, 30, 0.9)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Titulo
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 42px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BIENVENIDO', centerX, centerY - 120);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Arial';
    ctx.fillText('Ingresa tu nombre para comenzar:', centerX, centerY - 60);
    
    // Caja de texto
    const boxWidth = 300;
    const boxHeight = 50;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    this.drawRoundedRect(ctx, centerX - boxWidth / 2, centerY - 20, boxWidth, boxHeight, 8);
    ctx.fill();
    ctx.strokeStyle = CONFIG.ui.colors.primary;
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Nombre actual con cursor
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Arial';
    const cursor = Date.now() % 1000 < 500 ? '|' : '';
    ctx.fillText(name + cursor, centerX, centerY + 18);
    
    // Boton continuar
    const btnY = centerY + 60;
    const btnWidth = 200;
    const btnHeight = 45;
    const canContinue = name.trim().length >= 2;
    
    ctx.fillStyle = canContinue ? CONFIG.ui.colors.primary : 'rgba(100, 100, 100, 0.5)';
    this.drawRoundedRect(ctx, centerX - btnWidth / 2, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    
    ctx.fillStyle = canContinue ? '#000000' : '#888888';
    ctx.font = 'bold 18px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText('CONTINUAR', centerX, btnY + btnHeight / 2);
    ctx.textBaseline = 'alphabetic';
    
    // Instrucciones
    ctx.fillStyle = CONFIG.ui.colors.textSecondary;
    ctx.font = '16px Arial';
    ctx.fillText('Minimo 2 caracteres', centerX, centerY + 130);
  }

  /**
   * Dibuja la pantalla de pausa
   */
  drawPauseScreen() {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.fillStyle = CONFIG.ui.colors.warning;
    ctx.font = 'bold 48px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSA', centerX, centerY);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px Arial';
    ctx.fillText('Presiona P, ESC o el boton PLAY para continuar', centerX, centerY + 50);
  }

  /**
   * Dibuja la animacion de muerte
   */
  drawDeathAnimation(timer) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    // Efecto de flash rojo
    const alpha = Math.min(0.6, (2000 - timer) / 2000);
    ctx.fillStyle = `rgba(255, 0, 0, ${alpha * 0.3})`;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Texto
    ctx.fillStyle = CONFIG.ui.colors.danger;
    ctx.font = 'bold 36px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 20;
    ctx.fillText('HAS SIDO DERROTADO', centerX, centerY);
    ctx.shadowBlur = 0;
  }

  /**
   * Dibuja la pantalla de Game Over
   */
  drawGameOverScreen(score, playerName, selectedOption = 0) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.fillStyle = 'rgba(10, 10, 30, 0.9)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.fillStyle = CONFIG.ui.colors.danger;
    ctx.font = 'bold 56px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = CONFIG.ui.colors.danger;
    ctx.shadowBlur = 15;
    ctx.fillText('GAME OVER', centerX, centerY - 80);
    ctx.shadowBlur = 0;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Arial';
    ctx.fillText(`Jugador: ${playerName || 'Jugador'}`, centerX, centerY - 20);
    
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = 'bold 28px Arial';
    ctx.fillText(`Puntuacion Final: ${score}`, centerX, centerY + 30);
    
    // Botones
    const buttons = [
      { label: 'VOLVER A JUGAR', y: centerY + 80 },
      { label: 'SALIR AL MENU', y: centerY + 140 }
    ];
    
    buttons.forEach((btn, i) => {
      const btnWidth = 200;
      const btnHeight = 45;
      const isSelected = selectedOption === i;
      
      ctx.fillStyle = isSelected 
        ? (i === 0 ? CONFIG.ui.colors.primary : CONFIG.ui.colors.accent)
        : 'rgba(255, 255, 255, 0.2)';
      this.drawRoundedRect(ctx, centerX - btnWidth / 2, btn.y, btnWidth, btnHeight, 8);
      ctx.fill();
      
      if (isSelected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      
      ctx.fillStyle = isSelected ? '#000000' : '#ffffff';
      ctx.font = 'bold 16px Arial';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, centerX, btn.y + btnHeight / 2);
    });
    
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CONFIG.ui.colors.textSecondary;
    ctx.font = '14px Arial';
    ctx.fillText('Flechas: Navegar | Enter o Clic: Seleccionar', centerX, this.canvas.height - 30);
  }

  /**
   * Dibuja la pantalla de ingreso de nombre (record)
   */
  drawNameEntryScreen(name, score) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.fillStyle = 'rgba(10, 10, 30, 0.95)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('NUEVO RECORD!', centerX, centerY - 80);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Arial';
    ctx.fillText(`Puntuacion: ${score}`, centerX, centerY - 40);
    ctx.fillText('Ingresa tu nombre:', centerX, centerY + 10);
    
    const boxWidth = 200;
    const boxHeight = 40;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    this.drawRoundedRect(ctx, centerX - boxWidth / 2, centerY + 30, boxWidth, boxHeight, 8);
    ctx.fill();
    ctx.strokeStyle = CONFIG.ui.colors.primary;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.fillText(name + (Date.now() % 1000 < 500 ? '|' : ''), centerX, centerY + 58);
    
    ctx.font = '16px Arial';
    ctx.fillStyle = CONFIG.ui.colors.textSecondary;
    ctx.fillText('Presiona ENTER para confirmar', centerX, centerY + 100);
  }

  /**
   * Dibuja la pantalla de victoria de nivel
   */
  drawLevelCompleteScreen(level, score) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.fillStyle = 'rgba(0, 50, 0, 0.85)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 42px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = CONFIG.ui.colors.primary;
    ctx.shadowBlur = 20;
    ctx.fillText(`NIVEL ${level} COMPLETADO!`, centerX, centerY - 40);
    ctx.shadowBlur = 0;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px Arial';
    ctx.fillText(`Puntos actuales: ${score}`, centerX, centerY + 20);
    
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = '18px Arial';
    ctx.fillText('Preparando siguiente nivel...', centerX, centerY + 70);
  }

  /**
   * Dibuja la pantalla de victoria final
   */
  drawVictoryScreen(score, lives, totalScore, playerName, selectedOption = 0) {
    const ctx = this.bufferCtx;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    ctx.fillStyle = 'rgba(0, 30, 0, 0.9)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.fillStyle = CONFIG.ui.colors.primary;
    ctx.font = 'bold 48px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = CONFIG.ui.colors.primary;
    ctx.shadowBlur = 20;
    ctx.fillText('VICTORIA!', centerX, centerY - 120);
    ctx.shadowBlur = 0;
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Arial';
    ctx.fillText(`Felicidades ${playerName || 'Jugador'}!`, centerX, centerY - 70);
    ctx.fillText('Has completado todos los niveles!', centerX, centerY - 40);
    
    ctx.font = '18px Arial';
    ctx.fillText(`Puntos por enemigos: ${score}`, centerX, centerY);
    ctx.fillText(`Bonus por vidas (${lives} x 5): ${lives * 5}`, centerX, centerY + 25);
    
    ctx.fillStyle = CONFIG.ui.colors.accent;
    ctx.font = 'bold 26px Arial';
    ctx.fillText(`PUNTUACION TOTAL: ${totalScore}`, centerX, centerY + 70);
    
    // Botones
    const buttons = [
      { label: 'VOLVER A JUGAR', y: centerY + 110 },
      { label: 'SALIR AL MENU', y: centerY + 165 }
    ];
    
    buttons.forEach((btn, i) => {
      const btnWidth = 200;
      const btnHeight = 45;
      const isSelected = selectedOption === i;
      
      ctx.fillStyle = isSelected 
        ? CONFIG.ui.colors.primary
        : 'rgba(255, 255, 255, 0.2)';
      this.drawRoundedRect(ctx, centerX - btnWidth / 2, btn.y, btnWidth, btnHeight, 8);
      ctx.fill();
      
      if (isSelected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      
      ctx.fillStyle = isSelected ? '#000000' : '#ffffff';
      ctx.font = 'bold 16px Arial';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, centerX, btn.y + btnHeight / 2);
    });
    
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CONFIG.ui.colors.textSecondary;
    ctx.font = '14px Arial';
    ctx.fillText('Flechas: Navegar | Enter o Clic: Seleccionar', centerX, this.canvas.height - 20);
  }

  /**
   * Obtiene el contexto del buffer
   */
  getContext() {
    return this.bufferCtx;
  }
}

export default Renderer;
