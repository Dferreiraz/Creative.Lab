# Visualizador de Algoritmos de Ordenação

Aplicação web interativa para visualizar, passo a passo, como diferentes algoritmos de ordenação comparam, trocam e posicionam elementos em um array. Desenvolvida com **HTML**, **JavaScript puro (vanilla JS)** e **Tailwind CSS**, com foco em clareza didática, responsividade e fluidez visual.

---

## Demonstração

![Imagem do Visualizador de Algoritmos de Ordenação](assets/demo.png)
![Demonstração do Visualizador de Algoritmos de Ordenação](assets/demo.gif)

> **Dica:** adicione um arquivo `demo.gif` (ou `.png`) na pasta `assets/` e atualize o caminho acima para exibir a prévia diretamente no repositório.

---

## Funcionalidades

- **4 algoritmos implementados e animados:**
  - **Bubble Sort** (com encerramento antecipado quando não há trocas em uma passada)
  - **Selection Sort**
  - **Insertion Sort**
  - **Quick Sort** (particionamento de Lomuto)
- **Gráfico de barras dinâmico e responsivo:** exibe de **10 a 100 barras** com transições suaves, espaçamento adaptativo e tooltip nativo mostrando o valor de cada elemento.
- **Controles em tempo real:**
  - Seletor de algoritmo com exibição da complexidade média no rodapé.
  - Slider de **tamanho do array** (`10` a `100`).
  - Slider de **velocidade** (`1%` a `100%`) com curva não-linear e ajuste automático da transição CSS para manter a fluidez em qualquer ritmo.
  - Botões **Gerar novo array**, **Ordenar** e **Parar/Resetar** (cancela a execução em andamento ou restaura o array original após o término, permitindo comparar algoritmos no mesmo conjunto de dados).
- **Destaque visual das etapas:**
  - **Padrão:** cinza azulado (ardósia)
  - **Em comparação:** âmbar
  - **Trocando de posição:** rosa/vermelho
  - **Já ordenada:** esmeralda (com varredura final de conclusão)
- **Métricas e proteção de estado:**
  - Contadores ao vivo de **comparações** e **trocas** realizadas.
  - Bloqueio automático do seletor de algoritmo, do slider de tamanho e do botão **Ordenar** enquanto a ordenação está em andamento.

---

## Tecnologias Utilizadas

- **HTML5** — estrutura semântica da interface.
- **JavaScript (ES6+ / Vanilla JS)** — lógica dos algoritmos, controle assíncrono das animações, cancelamento seguro e manipulação do DOM.
- **Tailwind CSS (via CDN)** — estilização responsiva em tema escuro (dark mode).
- **CSS3** — gradientes das barras, estados visuais e transições suaves.

---

## Estrutura de Arquivos

```text
Visualizador de Algoritmos de Ordenacao/
├── index.html   # Estrutura da interface, estilos customizados e conexão com Tailwind CDN / script.js
├── script.js    # Estado da aplicação, renderização, eventos e algoritmos animados
└── README.md    # Documentação do projeto
```

---

## Como Executar Localmente

O projeto não exige instalação de dependências, build ou servidor local:

1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` diretamente em qualquer navegador moderno.

> **Observação:** como o Tailwind CSS é carregado via CDN, é necessário estar conectado à internet para que os estilos utilitários sejam aplicados.

---

## Transparência sobre o Desenvolvimento

Este projeto foi desenvolvido com uso consciente de inteligência artificial como ferramenta de apoio à engenharia:

- **Meu papel:** idealização do projeto, definição de escopo, requisitos funcionais, decisões de UX/UI, revisão do código, testes e validação final.
- **Papel do Antigravity (IA):** assistência na implementação técnica do código, estruturação da lógica das animações assíncronas e organização dos arquivos sob minha direção.

---

## Melhorias Futuras

- [ ] Adicionar novos algoritmos: **Merge Sort**, **Heap Sort** e **Shell Sort**.
- [ ] Incluir uma **tabela comparativa de complexidade Big O** (melhor, médio e pior caso, além de complexidade espacial e estabilidade).
- [ ] Modo passo a passo (avançar/pausar manualmente uma operação por vez) para estudo detalhado.
- [ ] Opção para gerar arrays em cenários específicos (quase ordenado, invertido ou com poucos valores únicos).
- [ ] Efeito sonoro opcional baseado na altura da barra comparada.
- [ ] Modo de comparação lado a lado executando dois algoritmos simultaneamente no mesmo array.
