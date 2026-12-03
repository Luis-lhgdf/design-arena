# Design Arena

**Um briefing. Várias escolas de design. Uma votação às cegas.**

[![CI](https://github.com/Luis-lhgdf/design-arena/actions/workflows/ci.yml/badge.svg)](https://github.com/Luis-lhgdf/design-arena/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Luis-lhgdf/design-arena)](https://github.com/Luis-lhgdf/design-arena/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md)

![A arena ao vivo: uma versão pronta, as outras ainda desenhando](assets/arena-live.png)

O Design Arena é uma skill para agentes de IA (Claude Code, Cursor, Codex...) que coloca as skills
de design mais conhecidas para **disputar o mesmo pedido**. Cada uma desenha a página no seu
próprio subagente, ao mesmo tempo. Enquanto isso, uma **arena abre no navegador** e mostra cada
versão assim que ela fica pronta. No fim, você vota na mais bonita **sem saber qual skill fez
qual** e só então os nomes são revelados.

Por que existe: as skills de "variações" geram várias versões com **um** método. Aqui competem
**métodos diferentes**, escritos por pessoas diferentes, com ideias diferentes de bom design.
Os resultados mudam de verdade, e o histórico de votos mostra qual escola combina com você.

## Veja um exemplo real

Pedido: *"landing page da Coffee, cafeteria com torrefação própria, muito profissional, com efeitos
de café"*. As quatro skills receberam o mesmo brief e desenharam ao mesmo tempo:

| A | B |
|---|---|
| ![Versão A](assets/exemplo/a.jpg) | ![Versão B](assets/exemplo/b.jpg) |
| **C** | **D** |
| ![Versão C](assets/exemplo/c.jpg) | ![Versão D](assets/exemplo/d.jpg) |

**[Experimente na página do projeto →](https://luisfonseca.com.br/design-arena)** Lá você vê as
quatro páginas inteiras, no desktop e no celular, escolhe a sua favorita às cegas e só então
revela qual skill fez cada uma.

## O que acontece quando você roda `/design-arena`

```
 /design-arena  ──►  1. ABERTURA      logo, quem está na disputa, como funciona, seu histórico
                     │                (se você não disse o que quer, ele pergunta)
                     ▼
                 2. ARENA ABRE      página local no navegador, um cartão por letra (A, B, C, D)
                     │
                     ▼
                 3. BRIEF           o Claude escreve um brief com TODA a copy fixa
                     │              (as mesmas palavras para todas: o voto é só sobre design)
                     ▼
                 4. DISPUTA         um subagente por skill, em paralelo, às cegas
                     │              cada cartão mostra: carregando · tempo · o que está fazendo
                     │              e vira a prévia da página assim que aquela skill termina
                     ▼
                 5. VOTO            na própria arena (botão "Escolher") ou respondendo no chat
                     │
                     ▼
                 6. REVELAÇÃO       os nomes aparecem, a vencedora fica marcada, o voto é salvo
                                    → depois, diga ao seu agente o que finalizar na escolhida
```

Na arena dá para ver **lado a lado** ou **uma por vez** (setas ← →), em **desktop** ou
**celular**, abrir cada versão em tela cheia e espiar o rascunho de quem ainda está desenhando.

![Revelação depois do voto](assets/arena-reveal.png)

## Concorrentes

| id | Skill | Licença | Padrão |
|---|---|---|---|
| `frontend-design` | [Frontend Design](https://github.com/anthropics/skills/tree/main/skills/frontend-design), da Anthropic | Apache-2.0 | ✓ |
| `taste` | [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT | ✓ |
| `impeccable` | [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | ✓ |
| `ui-ux-pro-max` | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | ✓ |
| `interface-design` | [Interface Design](https://github.com/Dammyjay93/interface-design) | MIT | opcional |
| `baseline` | O modelo sem skill de design, como grupo de controle | n/a | opcional |

As concorrentes **não vêm junto** neste repositório: no primeiro uso, a arena baixa cada uma do
repositório original (só a pasta da skill), então você sempre usa a versão mais recente, com a
licença dos autores. Para adicionar uma concorrente, inclua uma entrada em
[`skills/design-arena/contenders.json`](skills/design-arena/contenders.json) (veja o
[CONTRIBUTING.md](CONTRIBUTING.md)).

Para fixar uma concorrente numa versão revisada, em vez da mais recente, inclua
`"ref": "<tag ou commit>"` na entrada dela. O `arena.mjs install` mostra o commit baixado. O
[SECURITY.md](SECURITY.md) explica em que a arena confia.

## Instalação

```bash
npx skills add Luis-lhgdf/design-arena
```

Funciona no Windows, macOS e Linux, com Claude Code, Cursor, Codex e os outros agentes suportados
pela CLI [`skills`](https://github.com/vercel-labs/skills). Use `-g` para instalar em todos os
projetos, e não só no atual.

Precisa de `git` e Node 18+. O Playwright é opcional (prints e verificação de páginas quebradas).

## Como usar

```
/design-arena                                         abre a apresentação e pergunta o que desenhar
/design-arena landing page para uma assinatura de cafés especiais
/design-arena --quick página de preços para um app de notas fiscais B2B
/design-arena --only taste,impeccable --baseline portfólio de um escritório de arquitetura
```

| Opção | O que faz |
|---|---|
| *(nenhuma)* | todas as concorrentes marcadas como padrão |
| `--quick` | só 2, para gastar menos: suas duas favoritas no histórico |
| `--only a,b` | exatamente essas |
| `--add x` | as padrão mais `x` |
| `--baseline` | inclui o modelo sem skill, para ver o que cada skill realmente acrescenta |

## Onde fica cada coisa

São três lugares, cada um com um papel:

```
design-arena/  (este repositório = a skill)
└── skills/design-arena/
    ├── SKILL.md              o roteiro que o agente segue (abertura → arena → brief → disputa → voto)
    ├── contenders.json       quem disputa (adicione ou desligue concorrentes aqui)
    ├── templates/brief.md    o formato do brief que todas recebem
    └── scripts/
        ├── arena.mjs         a ferramenta: hello · init · serve · event · wait · shoot · gallery · pick · stats · install · version
        └── arena-page.html   a página da arena (ao vivo e galeria salva usam a mesma)

~/.design-arena/  (na sua máquina, criada no primeiro uso)
├── contenders/<id>/          as skills concorrentes baixadas dos repositórios originais
└── history.jsonl             todos os seus votos (alimenta o stats e o --quick)

<seu projeto>/design-arena-runs/<data>-<nome>/  (uma pasta por disputa)
├── brief.md                  o brief que todas receberam
├── A/ B/ C/ D/               uma página por concorrente (index.html)
├── gallery.html              cópia offline da arena, com os nomes revelados
└── .arena/                   sorteio das letras, eventos de progresso, prints, servidor
```

## Comandos da ferramenta

O agente roda tudo sozinho; você só precisa disto se quiser mexer à mão.

| Comando | Para quê |
|---|---|
| `arena.mjs hello --lang pt` | a tela de abertura |
| `arena.mjs init <pasta>` | sorteia as letras e baixa as concorrentes que faltam |
| `arena.mjs serve <pasta>` | abre a arena ao vivo (só em 127.0.0.1, com chave aleatória) |
| `arena.mjs event <pasta> <letra> start\|progress\|done\|failed "texto"` | atualiza um cartão da arena |
| `arena.mjs wait <pasta>` | espera o voto feito na arena |
| `arena.mjs pick <pasta> <letra\|none> "nota"` | registra o voto pelo terminal |
| `arena.mjs gallery <pasta>` | gera o `gallery.html` offline |
| `arena.mjs stats` | taxa de vitória de cada skill |
| `arena.mjs install [--all]` | baixa ou atualiza as concorrentes antes da hora |
| `arena.mjs version` | a versão instalada do Design Arena |

## Custo

Cada concorrente faz um trabalho de design completo, então uma disputa custa mais ou menos a soma
de todas. Algumas skills são pesadas (a Taste Skill confere o resultado num navegador real). Use
`--quick` ou `--only` para economizar. A saída é só de páginas estáticas, sem lógica de aplicativo,
então os tokens vão para o design.

## Como contribuir

Novas concorrentes, relatos de bug e correções são bem-vindos: veja o
[CONTRIBUTING.md](CONTRIBUTING.md) (em inglês, mas issues e PRs em português também valem). O que
mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md). Problemas de segurança: veja o
[SECURITY.md](SECURITY.md).

## Licença

MIT para este repositório. Cada concorrente mantém a própria licença.
