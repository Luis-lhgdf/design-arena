# Design Arena

**Um briefing. Várias escolas de design. Uma votação às cegas.**

[English](README.md)

O Design Arena é uma skill para agentes de IA que roda o mesmo pedido de design em várias das
skills de design mais populares ao mesmo tempo, cada uma num subagente isolado, e mostra os
resultados lado a lado sem dizer qual skill fez qual. Você escolhe o mais bonito e só então os
nomes são revelados.

As skills de "variações" que já existem geram várias versões com um único método. O Design Arena
coloca métodos diferentes para competir: cada skill foi escrita por pessoas diferentes, com uma
ideia diferente de bom design, então os resultados mudam de verdade.

## Concorrentes

| id | Skill | Licença | Padrão |
|---|---|---|---|
| `frontend-design` | [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design), da Anthropic | Apache-2.0 | ✓ |
| `taste` | [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT | ✓ |
| `impeccable` | [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | ✓ |
| `ui-ux-pro-max` | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | ✓ |
| `interface-design` | [Interface Design](https://github.com/Dammyjay93/interface-design) | MIT | opcional |
| `baseline` | O modelo sem skill de design, como grupo de controle | n/a | opcional |

As concorrentes **não vêm junto** neste repositório: no primeiro uso, a arena baixa cada uma do repositório
original (só a pasta da skill), então você sempre usa a versão mais recente, com a licença dos
autores. Para adicionar uma concorrente, inclua uma entrada em
[`skills/design-arena/contenders.json`](skills/design-arena/contenders.json).

## Instalação

```bash
npx skills add Luis-lhgdf/design-arena
```

Funciona no Windows, macOS e Linux, com Claude Code, Cursor, Codex e os outros agentes suportados
pela CLI [`skills`](https://github.com/vercel-labs/skills). Use `-g` para instalar em todos os
projetos, e não só no atual.

Precisa de `git` e Node 18+. O Playwright é opcional (prints e verificação de páginas quebradas).
As skills concorrentes são baixadas sozinhas na primeira disputa; para baixar ou atualizar antes,
rode `node <pasta da skill>/scripts/arena.mjs install` (`--all` inclui as opcionais).

## Como usar

No Claude Code:

```
/design-arena landing page para uma assinatura de cafés especiais
/design-arena --quick página de preços para um app de notas fiscais B2B
/design-arena --only taste,impeccable --baseline portfólio de um escritório de arquitetura
```

1. O Claude escreve um briefing único com **todo o texto já definido**, para que todas as
   concorrentes diagramem as mesmas palavras e a votação seja só sobre o design.
2. As concorrentes rodam em paralelo, cada uma carregando apenas a própria skill.
3. Você recebe o `gallery.html` com as versões A, B, C e D lado a lado, no desktop e no celular,
   ou uma de cada vez.
4. Você vota. Os nomes são revelados e o resultado fica registrado.
5. Opcional: refinar a vencedora, misturar ("a tipografia da B com as cores da D") ou seguir
   construindo com a skill vencedora.

`node <pasta da skill>/scripts/arena.mjs stats` mostra a taxa de vitória de cada
skill nas suas disputas; o `--quick` usa esse histórico para escalar as suas duas favoritas.

## Custo

Cada concorrente faz um trabalho de design completo, então uma disputa custa mais ou menos a soma
de todas. Algumas skills são pesadas (a Taste Skill confere o resultado num navegador real). Use
`--quick` ou `--only` para economizar. A saída é só de páginas estáticas, sem lógica de aplicativo,
então os tokens vão para o design.

## Licença

MIT para este repositório. Cada concorrente mantém a própria licença.
