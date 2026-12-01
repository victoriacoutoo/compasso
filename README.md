# Compasso · Seu mês em 30 segundos

Hacklab Glina 2026 · Desafio 3, "Extrato que qualquer um entende".

**Todos os dados são FICTÍCIOS.** Não é recomendação de investimento.

## O que faz
Para 3 investidores fictícios e 12 meses (dez/2025 a nov/2026), mostra quanto a pessoa tem, o que mudou e por quê, separando valor da cota, dólar, aportes, resgates, taxas e custos. No modo Detalhado, cada mudança mostra a conta e leva às linhas do extrato que a originaram. Há um relatório do mês e do ano para salvar em PDF ou copiar. Os dados são fixos no projeto: não há envio de extrato nem conexão com instituições.

A aba "Aprender" explica cada termo com um exemplo tirado do mês escolhido.

Há modo de leitura Simples e Detalhado, perguntas prontas sobre o ano com a origem de cada resposta e leitura em voz alta pela voz do aparelho (depende do navegador). Há um único fundo fictício, o Fundo Global Exemplo.

É possível aumentar a letra.

O modo Detalhado traz o "Cabo de guerra do mês". A aba Extrato descreve como os dados chegariam numa versão real (proposta, não implementada).

A página `sobre.html` apresenta o projeto em linguagem simples.

## Como reproduzir
- Abrir `index.html` no navegador (sem instalação nem login).
- `node gerar-dados.js > dados.js` recria os dados.
- `node teste.js` confere os cálculos.

## Regras de cálculo
- IOF fictício de 1,1% e spread de 1,5% em aportes e resgates; taxa de administração de 0,1% ao mês, cobrada em cotas.
- Todas as movimentações são liquidadas pelo valor da cota e pelo câmbio de fechamento do mês.
- Efeito da cota = cotas iniciais × variação da cota × câmbio inicial.
- Efeito do câmbio = cotas iniciais × cota final × variação do câmbio.
- Cotas com 4 casas decimais; no aporte, arredondadas para baixo, e a sobra entra em "custos".
- Valores em reais calculados em centavos; a diferença de arredondamento aparece em linha própria.

## Testes realizados
- Automatizados: fechamento da soma, continuidade de saldo entre meses e conferência de cotas nos 36 extratos.
- Com pessoas: **pendente** (3 pessoas de fora do time).

## Limitações
Sem movimentações no meio do mês; sem imposto de renda; sem visão de assessor; perguntas apenas prontas (sem texto livre); um único fundo. O teste de compreensão não salva resultados.

## Dependências e licenças
Nenhuma biblioteca externa.

## Uso de IA
O assistente Claude (Anthropic) gerou a primeira versão do código, dos dados fictícios e deste README, a partir do catálogo de desafios e do edital. **Completar** com a revisão e as decisões da participante e outras ferramentas usadas. O texto da "Lina" é montado por regras no código, sem IA durante o uso.
