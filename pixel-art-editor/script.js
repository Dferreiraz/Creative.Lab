/**
 * Pixel Art Editor
 * Lógica principal em Vanilla JavaScript utilizando HTML5 Canvas.
 */

'use strict';

/* ==========================================================================
   Configurações e Paletas
   ========================================================================== */

const CONFIG = {
  DEFAULT_GRID_SIZE: 16,
  // 576 e 768 são divisíveis exatamente por 16, 24 e 32 (pixels sempre inteiros).
  DISPLAY_SIZE: 576,
  EXPORT_SIZE: 768,
  MAX_HISTORY: 50,
  CHECKER_LIGHT: '#232329',
  CHECKER_DARK: '#1a1a1f',
  GRID_LINE_COLOR: 'rgba(255, 255, 255, 0.12)',
};

const TOOL_LABELS = {
  pencil: 'Lápis',
  eraser: 'Borracha',
  bucket: 'Balde',
};

const PALETTES = {
  retro: {
    label: 'Retrô',
    colors: [
      '#1a1c2c', '#5d275d', '#b13e53', '#ef7d57',
      '#ffcd75', '#a7f070', '#38b764', '#257179',
      '#29366f', '#3b5dc9', '#41a6f6', '#73eff7',
      '#f4f4f4', '#94b0c2', '#566c86', '#333c57',
    ],
  },
  cyberpunk: {
    label: 'Cyberpunk',
    colors: [
      '#0d0221', '#261447', '#5b1e68', '#ff007f',
      '#ff2a6d', '#ff6e27', '#f9c80e', '#e5ff00',
      '#05d9e8', '#00f5d4', '#00bbf9', '#3a86ff',
      '#8338ec', '#c77dff', '#f1f5f9', '#475569',
    ],
  },
  pastel: {
    label: 'Pastel',
    colors: [
      '#2b2d42', '#6d597a', '#b56576', '#e56b6f',
      '#ffadad', '#ffd6a5', '#fdffb6', '#caffbf',
      '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff',
      '#f8edeb', '#d8e2dc', '#b8b8d1', '#8d99ae',
    ],
  },
};

const PALETTE_KEYS = Object.keys(PALETTES);

/* ==========================================================================
   Estado da Aplicação
   ========================================================================== */

const state = {
  gridSize: CONFIG.DEFAULT_GRID_SIZE,
  pixels: createEmptyGrid(CONFIG.DEFAULT_GRID_SIZE),
  tool: 'pencil',
  currentColor: '#6366f1',
  currentPaletteKey: 'retro',
  showGrid: true,
  isDrawing: false,
  lastCell: null,
  hoverCell: null,
  snapshotBeforeStroke: null,
  strokeModified: false,
  history: [],
  pendingConfirmAction: null,
};

/* ==========================================================================
   Referências do DOM
   ========================================================================== */

const elements = {
  canvas: document.getElementById('pixel-canvas'),
  ctx: null,
  colorPicker: document.getElementById('color-picker'),
  colorHex: document.getElementById('color-hex'),
  paletteTabs: document.getElementById('palette-tabs'),
  paletteGrid: document.getElementById('palette-grid'),
  btnCyclePalette: document.getElementById('btn-cycle-palette'),
  toolButtons: document.querySelectorAll('[data-tool]'),
  sizeButtons: document.querySelectorAll('[data-size]'),
  btnToggleGrid: document.getElementById('btn-toggle-grid'),
  gridToggleLabel: document.getElementById('grid-toggle-label'),
  gridToggleDot: document.getElementById('grid-toggle-dot'),
  btnUndo: document.getElementById('btn-undo'),
  btnClear: document.getElementById('btn-clear'),
  btnExport: document.getElementById('btn-export'),
  statusSize: document.getElementById('status-size'),
  statusCoords: document.getElementById('status-coords'),
  statusTool: document.getElementById('status-tool'),
  statusHistory: document.getElementById('status-history'),
  modal: document.getElementById('confirm-modal'),
  modalTitle: document.getElementById('modal-title'),
  modalMessage: document.getElementById('modal-message'),
  modalCancel: document.getElementById('modal-cancel'),
  modalConfirm: document.getElementById('modal-confirm'),
  toast: document.getElementById('toast'),
};

elements.ctx = elements.canvas.getContext('2d');
elements.canvas.width = CONFIG.DISPLAY_SIZE;
elements.canvas.height = CONFIG.DISPLAY_SIZE;

let toastTimer = null;

/* ==========================================================================
   Utilitários do Grid
   ========================================================================== */

function createEmptyGrid(size) {
  return new Array(size * size).fill(null);
}

function getIndex(x, y, size = state.gridSize) {
  return y * size + x;
}

function isInBounds(x, y, size = state.gridSize) {
  return x >= 0 && y >= 0 && x < size && y < size;
}

function hasDrawnPixels() {
  return state.pixels.some((color) => color !== null);
}

function normalizeHex(hex) {
  return String(hex).trim().toLowerCase();
}

/**
 * Converte coordenadas do ponteiro (mouse, toque ou caneta) em célula (x, y) do grid.
 */
function getCellFromPointer(event) {
  const rect = elements.canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;

  const relX = (event.clientX - rect.left) / rect.width;
  const relY = (event.clientY - rect.top) / rect.height;

  const x = Math.floor(relX * state.gridSize);
  const y = Math.floor(relY * state.gridSize);

  return isInBounds(x, y) ? { x, y } : null;
}

/**
 * Algoritmo de linha de Bresenham para evitar falhas ao arrastar o cursor rápido.
 */
function getBresenhamLine(x0, y0, x1, y1) {
  const points = [];
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    points.push({ x: x0, y: y0 });
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }

  return points;
}

/**
 * Preenchimento por área (Flood Fill iterativo com BFS para evitar estouro de pilha).
 */
function floodFill(startX, startY, replacementColor) {
  const startIndex = getIndex(startX, startY);
  const targetColor = state.pixels[startIndex];
  const normalizedReplacement = replacementColor ? normalizeHex(replacementColor) : null;

  if (targetColor === normalizedReplacement) return false;

  const queue = [{ x: startX, y: startY }];
  const visited = new Uint8Array(state.gridSize * state.gridSize);
  visited[startIndex] = 1;

  while (queue.length > 0) {
    const { x, y } = queue.shift();
    const index = getIndex(x, y);
    state.pixels[index] = normalizedReplacement;

    const neighbors = [
      { x: x + 1, y },
      { x: x - 1, y },
      { x, y: y + 1 },
      { x, y: y - 1 },
    ];

    for (const next of neighbors) {
      if (!isInBounds(next.x, next.y)) continue;
      const nIndex = getIndex(next.x, next.y);
      if (visited[nIndex]) continue;
      if (state.pixels[nIndex] === targetColor) {
        visited[nIndex] = 1;
        queue.push(next);
      }
    }
  }

  return true;
}

/* ==========================================================================
   Histórico (Desfazer / Ctrl+Z)
   ========================================================================== */

function createSnapshot() {
  return {
    gridSize: state.gridSize,
    pixels: state.pixels.slice(),
  };
}

function pushHistory(snapshot) {
  state.history.push(snapshot);
  if (state.history.length > CONFIG.MAX_HISTORY) {
    state.history.shift();
  }
  updateHistoryUI();
}

function undo() {
  if (state.history.length === 0) return;

  const previous = state.history.pop();
  state.gridSize = previous.gridSize;
  state.pixels = previous.pixels.slice();

  updateGridSizeUI();
  updateHistoryUI();
  render();
  showToast('Ação desfeita');
}

function updateHistoryUI() {
  const count = state.history.length;
  elements.btnUndo.disabled = count === 0;
  elements.statusHistory.textContent = `Histórico: ${count}`;
}

/* ==========================================================================
   Ações de Desenho
   ========================================================================== */

function applyBrushAtCell(x, y) {
  if (!isInBounds(x, y)) return false;

  const index = getIndex(x, y);
  const nextColor = state.tool === 'eraser' ? null : normalizeHex(state.currentColor);

  if (state.pixels[index] === nextColor) return false;

  state.pixels[index] = nextColor;
  return true;
}

function handlePointerDown(event) {
  // Permite apenas botão principal do mouse (toque e caneta usam button 0 ou -1)
  if (event.pointerType === 'mouse' && event.button !== 0) return;

  const cell = getCellFromPointer(event);
  if (!cell) return;

  event.preventDefault();
  elements.canvas.setPointerCapture?.(event.pointerId);

  if (state.tool === 'bucket') {
    const snapshot = createSnapshot();
    const changed = floodFill(cell.x, cell.y, state.currentColor);
    if (changed) {
      pushHistory(snapshot);
      render();
    }
    return;
  }

  state.isDrawing = true;
  state.snapshotBeforeStroke = createSnapshot();
  state.strokeModified = applyBrushAtCell(cell.x, cell.y);
  state.lastCell = cell;
  state.hoverCell = cell;

  updateCoordsUI(cell);
  render();
}

function handlePointerMove(event) {
  const cell = getCellFromPointer(event);
  state.hoverCell = cell;
  updateCoordsUI(cell);

  if (state.isDrawing && cell) {
    const origin = state.lastCell || cell;
    const lineCells = getBresenhamLine(origin.x, origin.y, cell.x, cell.y);

    for (const point of lineCells) {
      if (applyBrushAtCell(point.x, point.y)) {
        state.strokeModified = true;
      }
    }

    state.lastCell = cell;
  }

  render();
}

function finishStroke() {
  if (!state.isDrawing) return;

  if (state.strokeModified && state.snapshotBeforeStroke) {
    pushHistory(state.snapshotBeforeStroke);
  }

  state.isDrawing = false;
  state.lastCell = null;
  state.snapshotBeforeStroke = null;
  state.strokeModified = false;
}

function handlePointerLeave() {
  state.hoverCell = null;
  updateCoordsUI(null);
  render();
}

/* ==========================================================================
   Renderização do Canvas e Exportação PNG
   ========================================================================== */

function render() {
  const ctx = elements.ctx;
  const size = CONFIG.DISPLAY_SIZE;
  const cellSize = size / state.gridSize;

  ctx.clearRect(0, 0, size, size);

  // 1. Fundo xadrez sutil (indica pixels vazios/transparentes) + pixels pintados
  for (let y = 0; y < state.gridSize; y++) {
    for (let x = 0; x < state.gridSize; x++) {
      const color = state.pixels[getIndex(x, y)];
      if (color) {
        ctx.fillStyle = color;
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? CONFIG.CHECKER_LIGHT : CONFIG.CHECKER_DARK;
      }
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }

  // 2. Linhas opcionais da grade
  if (state.showGrid) {
    ctx.strokeStyle = CONFIG.GRID_LINE_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let i = 1; i < state.gridSize; i++) {
      const pos = Math.floor(i * cellSize) + 0.5;
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
    }

    ctx.stroke();
  }

  // 3. Destaque da célula sob o cursor (apenas visualização)
  if (state.hoverCell) {
    const { x, y } = state.hoverCell;
    const px = x * cellSize;
    const py = y * cellSize;

    ctx.save();
    ctx.strokeStyle = state.tool === 'eraser' ? 'rgba(251, 113, 133, 0.9)' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
    ctx.restore();
  }
}

/**
 * Gera uma imagem PNG limpa (sem fundo xadrez, sem grade e sem cursor) em alta resolução.
 */
function exportPNG() {
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = CONFIG.EXPORT_SIZE;
  exportCanvas.height = CONFIG.EXPORT_SIZE;

  const exportCtx = exportCanvas.getContext('2d');
  exportCtx.imageSmoothingEnabled = false;

  const cellSize = CONFIG.EXPORT_SIZE / state.gridSize;

  for (let y = 0; y < state.gridSize; y++) {
    for (let x = 0; x < state.gridSize; x++) {
      const color = state.pixels[getIndex(x, y)];
      if (!color) continue;
      exportCtx.fillStyle = color;
      exportCtx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    }
  }

  const link = document.createElement('a');
  link.download = `pixel-art-${state.gridSize}x${state.gridSize}.png`;
  link.href = exportCanvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast(`PNG ${CONFIG.EXPORT_SIZE}×${CONFIG.EXPORT_SIZE} exportado!`);
}

/* ==========================================================================
   Controles de Ferramenta, Cor, Paleta e Grid
   ========================================================================== */

function setActiveTool(tool) {
  if (!TOOL_LABELS[tool]) return;
  state.tool = tool;

  elements.toolButtons.forEach((btn) => {
    btn.dataset.active = String(btn.dataset.tool === tool);
  });

  elements.statusTool.textContent = TOOL_LABELS[tool];
  render();
}

function setColor(hex) {
  const normalized = normalizeHex(hex);
  state.currentColor = normalized;
  elements.colorPicker.value = normalized;
  elements.colorHex.textContent = normalized.toUpperCase();

  // Ao selecionar uma cor enquanto usa a borracha, volta automaticamente para o lápis.
  if (state.tool === 'eraser') {
    setActiveTool('pencil');
  }

  updateActiveSwatch();
}

function setPalette(key) {
  if (!PALETTES[key]) return;
  state.currentPaletteKey = key;
  renderPaletteTabs();
  renderPaletteSwatches();
}

function cyclePalette() {
  const currentIndex = PALETTE_KEYS.indexOf(state.currentPaletteKey);
  const nextKey = PALETTE_KEYS[(currentIndex + 1) % PALETTE_KEYS.length];
  setPalette(nextKey);
  showToast(`Paleta: ${PALETTES[nextKey].label}`);
}

function renderPaletteTabs() {
  elements.paletteTabs.innerHTML = '';

  PALETTE_KEYS.forEach((key) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'tab';
    button.textContent = PALETTES[key].label;
    button.dataset.active = String(key === state.currentPaletteKey);
    button.setAttribute('aria-selected', String(key === state.currentPaletteKey));
    button.className =
      'seg-btn py-1.5 px-1 rounded-lg text-[10px] font-medium border border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-100 transition truncate';

    button.addEventListener('click', () => setPalette(key));
    elements.paletteTabs.appendChild(button);
  });
}

function renderPaletteSwatches() {
  elements.paletteGrid.innerHTML = '';
  const palette = PALETTES[state.currentPaletteKey];

  palette.colors.forEach((color) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.color = normalizeHex(color);
    btn.title = color.toUpperCase();
    btn.setAttribute('aria-label', `Selecionar cor ${color.toUpperCase()}`);
    btn.style.backgroundColor = color;
    btn.className =
      'swatch-btn aspect-square w-full rounded-lg border border-black/30 hover:scale-105 transition-transform focus:outline-none';

    btn.addEventListener('click', () => setColor(color));
    elements.paletteGrid.appendChild(btn);
  });

  updateActiveSwatch();
}

function updateActiveSwatch() {
  const swatches = elements.paletteGrid.querySelectorAll('[data-color]');
  swatches.forEach((swatch) => {
    swatch.dataset.active = String(swatch.dataset.color === state.currentColor);
  });
}

function requestGridSizeChange(newSize) {
  if (newSize === state.gridSize) return;

  const applySize = () => {
    if (hasDrawnPixels()) {
      pushHistory(createSnapshot());
    }
    state.gridSize = newSize;
    state.pixels = createEmptyGrid(newSize);
    state.hoverCell = null;
    updateGridSizeUI();
    updateCoordsUI(null);
    render();
    showToast(`Grid alterado para ${newSize}×${newSize}`);
  };

  if (hasDrawnPixels()) {
    openConfirmModal({
      title: `Mudar para ${newSize}×${newSize}?`,
      message: 'Alterar o tamanho do grid iniciará uma tela em branco. Você ainda poderá usar Desfazer (Ctrl+Z) para recuperar o desenho anterior.',
      confirmLabel: 'Alterar grid',
      onConfirm: applySize,
    });
  } else {
    applySize();
  }
}

function updateGridSizeUI() {
  elements.sizeButtons.forEach((btn) => {
    btn.dataset.active = String(Number(btn.dataset.size) === state.gridSize);
  });
  elements.statusSize.textContent = `${state.gridSize}×${state.gridSize}`;
}

function toggleGrid() {
  state.showGrid = !state.showGrid;
  elements.btnToggleGrid.setAttribute('aria-pressed', String(state.showGrid));
  elements.gridToggleLabel.textContent = state.showGrid ? 'Grade visível' : 'Grade oculta';
  elements.gridToggleDot.className = state.showGrid
    ? 'w-2 h-2 rounded-full bg-emerald-400'
    : 'w-2 h-2 rounded-full bg-zinc-600';
  render();
}

function requestClearCanvas() {
  if (!hasDrawnPixels()) {
    showToast('A tela já está vazia');
    return;
  }

  openConfirmModal({
    title: 'Limpar toda a tela?',
    message: 'Todos os pixels desenhados serão apagados. Se mudar de ideia, você poderá recuperar com Desfazer (Ctrl+Z).',
    confirmLabel: 'Limpar tudo',
    onConfirm: () => {
      pushHistory(createSnapshot());
      state.pixels = createEmptyGrid(state.gridSize);
      render();
      showToast('Tela limpa — use Ctrl+Z para desfazer');
    },
  });
}

function updateCoordsUI(cell) {
  if (!cell) {
    elements.statusCoords.textContent = 'x: --, y: --';
    return;
  }
  const x = String(cell.x + 1).padStart(2, '0');
  const y = String(cell.y + 1).padStart(2, '0');
  elements.statusCoords.textContent = `x: ${x}, y: ${y}`;
}

/* ==========================================================================
   Modal de Confirmação e Toast
   ========================================================================== */

function openConfirmModal({ title, message, confirmLabel, onConfirm }) {
  state.pendingConfirmAction = onConfirm;
  elements.modalTitle.textContent = title;
  elements.modalMessage.textContent = message;
  elements.modalConfirm.textContent = confirmLabel;

  elements.modal.classList.remove('hidden');
  elements.modal.classList.add('flex');
  elements.modalConfirm.focus();
}

function closeConfirmModal() {
  state.pendingConfirmAction = null;
  elements.modal.classList.add('hidden');
  elements.modal.classList.remove('flex');
}

function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.remove('opacity-0', 'translate-y-2');
  elements.toast.classList.add('opacity-100', 'translate-y-0');

  toastTimer = setTimeout(() => {
    elements.toast.classList.add('opacity-0', 'translate-y-2');
    elements.toast.classList.remove('opacity-100', 'translate-y-0');
  }, 2200);
}

/* ==========================================================================
   Atalhos de Teclado e Eventos
   ========================================================================== */

function handleKeyDown(event) {
  // Fecha modal com Escape
  if (event.key === 'Escape' && !elements.modal.classList.contains('hidden')) {
    closeConfirmModal();
    return;
  }

  // Desfazer com Ctrl+Z (Windows/Linux) ou Cmd+Z (macOS)
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
    return;
  }

  // Ignora atalhos de letra quando o usuário está focado em um campo de entrada
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  switch (event.key.toLowerCase()) {
    case 'p':
    case 'b':
      setActiveTool('pencil');
      break;
    case 'e':
      setActiveTool('eraser');
      break;
    case 'g':
      setActiveTool('bucket');
      break;
    case 'h':
      toggleGrid();
      break;
    default:
      break;
  }
}

function bindEvents() {
  // Eventos do Canvas (suporte unificado para mouse, toque e caneta via Pointer Events)
  elements.canvas.addEventListener('pointerdown', handlePointerDown);
  elements.canvas.addEventListener('pointermove', handlePointerMove);
  elements.canvas.addEventListener('pointerup', finishStroke);
  elements.canvas.addEventListener('pointercancel', finishStroke);
  elements.canvas.addEventListener('pointerleave', handlePointerLeave);
  window.addEventListener('pointerup', finishStroke);

  // Ferramentas
  elements.toolButtons.forEach((btn) => {
    btn.addEventListener('click', () => setActiveTool(btn.dataset.tool));
  });

  // Seletor de tamanho
  elements.sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => requestGridSizeChange(Number(btn.dataset.size)));
  });

  // Cores e paletas
  elements.colorPicker.addEventListener('input', (event) => setColor(event.target.value));
  elements.btnCyclePalette.addEventListener('click', cyclePalette);

  // Ações de tela e cabeçalho
  elements.btnToggleGrid.addEventListener('click', toggleGrid);
  elements.btnUndo.addEventListener('click', undo);
  elements.btnClear.addEventListener('click', requestClearCanvas);
  elements.btnExport.addEventListener('click', exportPNG);

  // Modal de confirmação
  elements.modalCancel.addEventListener('click', closeConfirmModal);
  elements.modalConfirm.addEventListener('click', () => {
    const action = state.pendingConfirmAction;
    closeConfirmModal();
    if (typeof action === 'function') action();
  });
  elements.modal.addEventListener('click', (event) => {
    if (event.target === elements.modal) closeConfirmModal();
  });

  // Teclado
  window.addEventListener('keydown', handleKeyDown);
}

/* ==========================================================================
   Inicialização
   ========================================================================== */

function init() {
  renderPaletteTabs();
  renderPaletteSwatches();
  setColor(state.currentColor);
  setActiveTool(state.tool);
  updateGridSizeUI();
  updateHistoryUI();
  bindEvents();
  render();
}

init();
