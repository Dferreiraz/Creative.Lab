# Pixel Art Editor

Editor de Pixel Art interativo executado diretamente no navegador, desenvolvido com **HTML5**, **JavaScript puro (Vanilla JS)**, **Canvas API** e **Tailwind CSS**.

O projeto combina uma interface minimalista em tema escuro com renderização precisa de pixels e exportação limpa em PNG de alta resolução — sem etapas de build ou dependências locais.

## Demonstração

![Imagem do Pixel Art Editor](assets/pixel-art-editor.png)
![Demonstração do Pixel Art Editor](assets/pixel-art-editor.gif)

<!-- Substitua o arquivo acima por um GIF ou captura de tela em assets/demo.gif quando publicar o repositório. -->

## Funcionalidades principais

- **Ferramentas de desenho**
  - **Lápis (`P` ou `B`):** pinta ao clicar ou arrastar continuamente (com interpolação de linha de Bresenham para evitar falhas em movimentos rápidos).
  - **Borracha (`E`):** apaga pixels individuais ao clicar ou arrastar.
  - **Balde de tinta (`G`):** preenchimento por área (Flood Fill iterativo com BFS).
- **Cores e paletas prontas**
  - Seletor de cor livre (`input type="color"`) com exibição do código hexadecimal.
  - Três paletas pré-definidas (**Retrô**, **Cyberpunk** e **Pastel**) com 16 cores cada e troca rápida via abas ou botão de alternância.
- **Controles do canvas**
  - Seleção de resolução do grid: **16×16**, **24×24** e **32×32**.
  - Alternância para mostrar/ocultar as linhas da grade (**`H`**).
  - Botão **Limpar** com modal de confirmação e preservação no histórico.
  - **Desfazer** via botão ou atalho **`Ctrl+Z`** (`Cmd+Z` no macOS), com suporte a até 50 estados (incluindo mudanças de tamanho e limpeza).
- **Exportação PNG**
  - Gera e baixa automaticamente a arte com fundo transparente, **sem as linhas da grade** e sem o destaque do cursor, em **768×768px** (escala inteira exata para 16×16, 24×24 e 32×32).

## Tecnologias utilizadas

- **HTML5** (estrutura semântica e elemento `<canvas>`)
- **JavaScript puro (ES6+)** (manipulação do Canvas, histórico, eventos de ponteiro unificados para mouse/toque e exportação)
- **Tailwind CSS (via CDN)** (estilização utilitária e layout responsivo em tema escuro)

## Estrutura de arquivos

```text
pixel-art-editor/
├── index.html   # Interface, layout em dark mode e conexão com CDN/script
├── script.js    # Estado, lógica de desenho, paletas, histórico e exportação PNG
└── README.md    # Documentação do projeto
```

## Como executar localmente

Não é necessário instalar pacotes ou rodar servidores de desenvolvimento.

1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` diretamente em qualquer navegador moderno (Chrome, Edge, Firefox ou Safari).
3. Comece a desenhar!

> **Observação:** o Tailwind CSS é carregado via CDN, portanto é necessária conexão com a internet para que o estilo seja aplicado corretamente.

## Transparência sobre o desenvolvimento

Este projeto foi desenvolvido com uso consciente de inteligência artificial como ferramenta de apoio técnico, mantendo direção humana sobre produto e qualidade:

- **Meu papel:** idealização do projeto, definição de escopo, requisitos funcionais, decisões de UX/UI, revisão, testes e validação.
- **Papel do Antigravity (IA):** assistência na implementação técnica do código, lógica de manipulação do Canvas/exportação e organização dos arquivos sob minha direção.

## Melhorias futuras

- Modo espelho/simetria (horizontal e vertical).
- Gerador automático de paletas harmônicas (análogas, complementares e monocromáticas).
- Padrões e sprites iniciais prontos para edição rápida.
- Ferramenta de conta-gotas (capturar cor diretamente do grid).
- Opção de exportar com fundo sólido ou escolher o fator de escala (`1x`, `16x`, `32x`).
- Persistência automática do rascunho no `localStorage`.
