# Instrumentos

Cada instrumento é um arquivo JSON versionado, independente da interface. Os arquivos `*.json` desta pasta (exceto os que contenham `TEMPLATE` no nome) são carregados na migration `0002_instrumentos.sql`.

| Arquivo | Conteúdo |
|---|---|
| `disc-v1.json` | Inventário DISC, 40 itens bipolares, escala 1, 2, 3, 5, 6, 7, limite 4,0. |
| `sabotadores-v1.json` | Mapa de Sabotadores, 8 padrões, 40 afirmações, escala 1 a 5, limite 3,5. Instrumento próprio da Gestão de Talentos. |

## Para adicionar ou alterar um instrumento

1. Copie um arquivo existente para `<codigo>-v<versao>.json`. Alterar itens ou chave de um instrumento em uso exige nova versão, para preservar os resultados já gravados.
2. Preencha:
   - `code`, `version`, `name`, `shortName`, `status` (`"active"` ou `"retired"`) e `source.description`.
   - `itemKind`: `"bipolar"` (dois polos) ou `"statement"` (afirmação).
   - `scale`: `values`, `min`, `max`, `labels` (rótulos exibidos) e `note`.
   - `factors`: um por dimensão ou padrão (`code`, `name`, `letter`). Use códigos que não colidam com os de outros instrumentos.
   - `items`: `{ "code": "...", "factor": "<code do fator>", "prompt": "<texto>" }`.
   - `scoring`: `method` (`mean`), `decimals`, `threshold`, `intensityLabels` e `note`.
   - `content`: textos por fator (`general`, `summary`, `high`, `low`) e `contentLabels` para os rótulos dos blocos.
3. Rode `npm run gen:questionnaire` para gerar a migration de carga e aplique com `npm run db:migrate:local` (ou `:remote`).
4. Para novas cores nos gráficos, os fatores não DISC usam o vermelho da marca por padrão.
5. Rode `npm test`. O teste de contrato valida a consistência do arquivo (fatores, itens, escala).
