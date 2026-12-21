'use strict';

// Mantém a configuração de tema do Tailwind CDN fora do HTML
if (typeof tailwind !== 'undefined') {
  tailwind.config = {
    darkMode: 'class',
    theme: {
      extend: {
        fontFamily: {
          sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
          mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        },
      },
    },
  };
}

/* =========================================================================
   1. Configurações e Estado da Aplicação
   ========================================================================= */

const ALGO_INFO = {
  bubble:    { name: 'Bubble Sort',    complexity: 'O(n²)' },
  selection: { name: 'Selection Sort', complexity: 'O(n²)' },
  insertion: { name: 'Insertion Sort', complexity: 'O(n²)' },
  quick:     { name: 'Quick Sort',     complexity: 'O(n log n)' },
};

const MIN_BAR_VALUE = 5;
const MAX_BAR_VALUE = 100;

// Erro interno usado para cancelar uma animação em andamento de forma limpa
class SortCancelledError extends Error {
  constructor() {
    super('Ordenação cancelada pelo usuário.');
    this.name = 'SortCancelledError';
  }
}

const state = {
  array: [],           // Valores atuais exibidos nas barras
  initialArray: [],    // Cópia do array original para permitir resetar/comparar
  bars: [],            // Referências aos elementos DOM das barras (reutilizados para animação suave)
  comparisons: 0,
  swaps: 0,
  isSorting: false,
  isSorted: false,
  runId: 0,            // Token incremental para invalidar execuções antigas
};

/* =========================================================================
   2. Referências do DOM
   ========================================================================= */

const dom = {
  barsContainer:    document.getElementById('bars-container'),
  algorithmSelect:  document.getElementById('algorithm-select'),
  sizeSlider:       document.getElementById('size-slider'),
  sizeValue:        document.getElementById('size-value'),
  speedSlider:      document.getElementById('speed-slider'),
  speedValue:       document.getElementById('speed-value'),
  generateBtn:      document.getElementById('generate-btn'),
  sortBtn:          document.getElementById('sort-btn'),
  resetBtn:         document.getElementById('reset-btn'),
  comparisonsCount: document.getElementById('comparisons-count'),
  swapsCount:       document.getElementById('swaps-count'),
  statusDot:        document.getElementById('status-dot'),
  statusText:       document.getElementById('status-text'),
  algoComplexity:   document.getElementById('algo-complexity'),
};

/* =========================================================================
   3. Utilitários de Velocidade, Tempo e UI
   ========================================================================= */

/**
 * Converte o valor do slider (1–100) em um delay em milissegundos.
 * Curva não-linear para oferecer bom controle tanto em modo lento (estudo)
 * quanto em modo rápido (arrays de 100 elementos).
 */
function getStepDelay() {
  const speed = Number(dom.speedSlider.value);
  const normalized = (100 - speed) / 99;
  return Math.round(4 + Math.pow(normalized, 2.2) * 350);
}

/**
 * Ajusta dinamicamente a duração da transição CSS das barras de acordo com
 * a velocidade escolhida, evitando que animações rápidas fiquem borradas.
 */
function syncBarTransitionDuration() {
  const delay = getStepDelay();
  const transitionMs = delay <= 12 ? 0 : Math.min(180, Math.round(delay * 0.85));
  document.documentElement.style.setProperty('--bar-transition-ms', `${transitionMs}ms`);
}

/**
 * Aguarda um passo de animação e valida se a execução atual ainda é válida.
 */
function waitStep(token, customDelay = null) {
  const ms = customDelay !== null ? customDelay : getStepDelay();
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (token !== state.runId) {
        reject(new SortCancelledError());
      } else {
        resolve();
      }
    }, ms);
  });
}

function updateStatus(mode, text) {
  dom.statusText.textContent = text;
  dom.statusDot.className = 'h-2 w-2 rounded-full transition-colors';

  if (mode === 'sorting') {
    dom.statusDot.classList.add('bg-amber-400', 'animate-pulse');
  } else if (mode === 'sorted') {
    dom.statusDot.classList.add('bg-emerald-400');
  } else {
    dom.statusDot.classList.add('bg-indigo-400');
  }
}

function updateCounters() {
  dom.comparisonsCount.textContent = state.comparisons.toLocaleString('pt-BR');
  dom.swapsCount.textContent = state.swaps.toLocaleString('pt-BR');
}

function resetCounters() {
  state.comparisons = 0;
  state.swaps = 0;
  updateCounters();
}

function syncControls() {
  // Requisitos: desabilitar tamanho e algoritmo enquanto estiver ordenando
  dom.algorithmSelect.disabled = state.isSorting;
  dom.sizeSlider.disabled = state.isSorting;

  dom.sortBtn.disabled = state.isSorting || state.isSorted;
  dom.resetBtn.disabled = !state.isSorting && !state.isSorted;
}

/* =========================================================================
   4. Geração e Renderização do Gráfico de Barras
   ========================================================================= */

function createRandomArray(size) {
  return Array.from(
    { length: size },
    () => Math.floor(Math.random() * (MAX_BAR_VALUE - MIN_BAR_VALUE + 1)) + MIN_BAR_VALUE
  );
}

function renderBars() {
  const count = state.array.length;
  const fragment = document.createDocumentFragment();

  // Espaçamento e arredondamento adaptativos para manter o visual limpo de 10 a 100 barras
  if (count <= 25) {
    dom.barsContainer.style.gap = '4px';
  } else if (count <= 60) {
    dom.barsContainer.style.gap = '2px';
  } else {
    dom.barsContainer.style.gap = '1px';
  }

  const radius = count <= 30 ? '6px 6px 0 0' : count <= 65 ? '4px 4px 0 0' : '2px 2px 0 0';

  state.bars = state.array.map((value) => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = `${value}%`;
    bar.style.borderRadius = radius;
    bar.dataset.state = 'default';
    bar.title = `Valor: ${value}`;
    fragment.appendChild(bar);
    return bar;
  });

  dom.barsContainer.replaceChildren(fragment);
}

function setBarState(index, barState) {
  const bar = state.bars[index];
  if (bar) {
    bar.dataset.state = barState;
  }
}

function setBarsState(indices, barState) {
  for (const index of indices) {
    setBarState(index, barState);
  }
}

function updateBarHeight(index) {
  const bar = state.bars[index];
  if (bar) {
    const value = state.array[index];
    bar.style.height = `${value}%`;
    bar.title = `Valor: ${value}`;
  }
}

function swapValues(i, j) {
  const temp = state.array[i];
  state.array[i] = state.array[j];
  state.array[j] = temp;

  updateBarHeight(i);
  updateBarHeight(j);

  state.swaps += 1;
  updateCounters();
}

function countComparison() {
  state.comparisons += 1;
  updateCounters();
}

function cancelCurrentRun() {
  state.runId += 1;
  state.isSorting = false;
}

function generateNewArray() {
  cancelCurrentRun();
  const size = Number(dom.sizeSlider.value);
  state.array = createRandomArray(size);
  state.initialArray = [...state.array];
  state.isSorted = false;

  resetCounters();
  renderBars();
  updateStatus('idle', 'Pronto para ordenar');
  syncControls();
}

function stopAndReset() {
  cancelCurrentRun();
  state.array = [...state.initialArray];
  state.isSorted = false;

  resetCounters();
  renderBars();
  updateStatus('idle', 'Array restaurado');
  syncControls();
}

/* =========================================================================
   5. Algoritmos de Ordenação (com animação assíncrona)
   ========================================================================= */

async function bubbleSort(token) {
  const n = state.array.length;

  for (let i = 0; i < n; i++) {
    let swapped = false;

    for (let j = 0; j < n - i - 1; j++) {
      setBarsState([j, j + 1], 'comparing');
      countComparison();
      await waitStep(token);

      if (state.array[j] > state.array[j + 1]) {
        setBarsState([j, j + 1], 'swapping');
        swapValues(j, j + 1);
        swapped = true;
        await waitStep(token);
      }

      setBarsState([j, j + 1], 'default');
    }

    // O maior elemento desta passada já está na sua posição final
    setBarState(n - i - 1, 'sorted');

    // Otimização: se não houve trocas, o restante já está ordenado
    if (!swapped) {
      for (let k = 0; k < n - i - 1; k++) {
        setBarState(k, 'sorted');
      }
      break;
    }
  }
}

async function selectionSort(token) {
  const n = state.array.length;

  for (let i = 0; i < n; i++) {
    let minIdx = i;
    setBarState(minIdx, 'comparing');

    for (let j = i + 1; j < n; j++) {
      setBarsState([minIdx, j], 'comparing');
      countComparison();
      await waitStep(token);

      if (state.array[j] < state.array[minIdx]) {
        // Desmarca o antigo mínimo antes de apontar para o novo
        if (minIdx !== i) {
          setBarState(minIdx, 'default');
        }
        minIdx = j;
        setBarState(minIdx, 'comparing');
      } else {
        setBarState(j, 'default');
      }
    }

    if (minIdx !== i) {
      setBarsState([i, minIdx], 'swapping');
      swapValues(i, minIdx);
      await waitStep(token);
      setBarState(minIdx, 'default');
    }

    setBarState(i, 'sorted');
  }
}

async function insertionSort(token) {
  const n = state.array.length;
  if (n === 0) return;

  setBarState(0, 'sorted');

  for (let i = 1; i < n; i++) {
    let j = i;

    while (j > 0) {
      setBarsState([j - 1, j], 'comparing');
      countComparison();
      await waitStep(token);

      if (state.array[j - 1] > state.array[j]) {
        setBarsState([j - 1, j], 'swapping');
        swapValues(j - 1, j);
        await waitStep(token);
        setBarsState([j - 1, j], 'sorted');
        j--;
      } else {
        setBarsState([j - 1, j], 'sorted');
        break;
      }
    }

    setBarState(j, 'sorted');
  }
}

async function quickSort(low, high, token) {
  if (low > high) return;

  if (low === high) {
    setBarState(low, 'sorted');
    return;
  }

  const pivotIndex = await partition(low, high, token);
  await quickSort(low, pivotIndex - 1, token);
  await quickSort(pivotIndex + 1, high, token);
}

async function partition(low, high, token) {
  const pivotValue = state.array[high];
  let i = low;

  // Destaca o pivô em comparação durante a varredura da partição
  setBarState(high, 'comparing');

  for (let j = low; j < high; j++) {
    setBarsState([j, high], 'comparing');
    countComparison();
    await waitStep(token);

    if (state.array[j] < pivotValue) {
      if (i !== j) {
        setBarsState([i, j], 'swapping');
        swapValues(i, j);
        await waitStep(token);
        setBarsState([i, j], 'default');
      } else {
        setBarState(j, 'default');
      }
      i++;
    } else {
      setBarState(j, 'default');
    }
  }

  if (i !== high) {
    setBarsState([i, high], 'swapping');
    swapValues(i, high);
    await waitStep(token);
    setBarState(high, 'default');
  }

  setBarState(i, 'sorted');
  return i;
}

/**
 * Varredura verde rápida da esquerda para a direita ao final da ordenação
 * para dar feedback visual agradável de conclusão.
 */
async function playFinishWave(token) {
  const n = state.bars.length;
  const stepDelay = Math.max(5, Math.min(22, Math.round(650 / n)));

  for (let i = 0; i < n; i++) {
    const bar = state.bars[i];
    bar.dataset.state = 'sorted';
    bar.classList.add('finish-pulse');
    setTimeout(() => bar.classList.remove('finish-pulse'), 180);
    await waitStep(token, stepDelay);
  }
}

/* =========================================================================
   6. Controlador Principal de Execução
   ========================================================================= */

async function startSorting() {
  if (state.isSorting || state.isSorted) return;

  const algoKey = dom.algorithmSelect.value;
  const algoMeta = ALGO_INFO[algoKey];
  const token = ++state.runId;

  state.isSorting = true;
  resetCounters();
  syncBarTransitionDuration();
  syncControls();
  updateStatus('sorting', `Executando ${algoMeta.name}...`);

  // Garante estado visual limpo antes de começar
  for (let i = 0; i < state.bars.length; i++) {
    setBarState(i, 'default');
  }

  try {
    switch (algoKey) {
      case 'bubble':
        await bubbleSort(token);
        break;
      case 'selection':
        await selectionSort(token);
        break;
      case 'insertion':
        await insertionSort(token);
        break;
      case 'quick':
        await quickSort(0, state.array.length - 1, token);
        break;
    }

    await playFinishWave(token);

    if (token === state.runId) {
      state.isSorting = false;
      state.isSorted = true;
      updateStatus('sorted', `${algoMeta.name} concluído`);
      syncControls();
    }
  } catch (error) {
    // Cancelamento esperado quando o usuário clica em Parar/Resetar ou Gerar novo array
    if (!(error instanceof SortCancelledError)) {
      console.error(error);
      state.isSorting = false;
      updateStatus('idle', 'Erro durante a execução');
      syncControls();
    }
  }
}

/* =========================================================================
   7. Eventos da Interface e Inicialização
   ========================================================================= */

dom.algorithmSelect.addEventListener('change', () => {
  const meta = ALGO_INFO[dom.algorithmSelect.value];
  dom.algoComplexity.textContent = meta.complexity;
});

dom.sizeSlider.addEventListener('input', () => {
  dom.sizeValue.textContent = dom.sizeSlider.value;
  generateNewArray();
});

dom.speedSlider.addEventListener('input', () => {
  dom.speedValue.textContent = `${dom.speedSlider.value}%`;
  syncBarTransitionDuration();
});

dom.generateBtn.addEventListener('click', generateNewArray);
dom.sortBtn.addEventListener('click', startSorting);
dom.resetBtn.addEventListener('click', stopAndReset);

// Estado inicial
dom.sizeValue.textContent = dom.sizeSlider.value;
dom.speedValue.textContent = `${dom.speedSlider.value}%`;
dom.algoComplexity.textContent = ALGO_INFO[dom.algorithmSelect.value].complexity;
syncBarTransitionDuration();
generateNewArray();
