# Campos do CSV - Airtable Compatible

## 1. ID
- Campo preenchido automaticamente pelo Airtable
- CSV: deixar vazio

## 2. Status
- Campo "single selection"
- Opcoes: Leads, Analise de Matricula e Edital, Analise Mercadologica, Viabilidade Financeira, Analise Judicial, Trabalho de campo, Aprovado, Portfolio, Perdido, Declinado, Proposta Condicional
- **Padrao: "Leads"**

## 3. Link Primario
- Link do leilao
- Campo preenchido automaticamente pelo Airtable
- CSV: deixar vazio

## 4. Documentos Edital
- Nome do arquivo PDF de origem

## 5. Tipo do leilao
- Campo "single selection"
- Opcoes: **Judicial** ou **Extrajudicial**
- Judicial = leiloes de varas civeis, trabalhistas, federais, tribunais, poder judiciario
- Extrajudicial = leiloes de bancos, financeiras, alienacao fiduciaria

## 6. Endereco
- Formato: `RUA/AVENIDA/ETC, NUMERO - CEP`
- Exemplo: `RUA PAULO SETUBAL, 5081 - 81.750-190`
- Se nao houver CEP: `RUA PAULO SETUBAL, 5081`
- NAO incluir complementos (apartamento, bloco, etc.)

## 7. Complemento do Endereco
- Informacoes adicionais: apartamento, bloco, andar, sobrado, etc.
- Exemplo: `sobrado 16`, `Apartamento 101, Bloco A`

## 8. Bairro
- Nome do bairro do imovel
- Null se nao encontrado

## 9. UF
- Codigo do estado (2 caracteres)
- Exemplos: PR, SP, RJ, MG
- Null se nao encontrado

## 10. Cidade
- Nome da cidade do imovel
- Null se nao encontrado

## 11. Tipo do Imovel
- Campo "single selection"
- Opcoes:
  - **Apartamento** = unidades em edificios, flats
  - **Casa** = casas, sobrados, residencias independentes
  - **Terreno** = lotes, terrenos baldios
  - **Comercial** = lojas, salas comerciais, escritorios
  - **Casa em Condominio** = casas em condominios fechados
  - **Galpao Industrial** = galpoes, depositos industriais
  - **Outros** = tipos nao listados
  - **null** = nao identificado

## 12. Leiloeiro
- Nome do leiloeiro indicado no edital
- SEMPRE em UPPER CASE
- Null se nao encontrado

## 13. Data 1o Leilao (ou leilao unico)
- Formato: DD/MM/YYYY
- Se houver multiplas datas, usar a mais recente
- Se for leilao unico, preencher apenas este campo

## 14. Data 2o Leilao
- Formato: DD/MM/YYYY
- Se houver multiplas datas, usar a mais recente
- Null se for leilao unico

## 15. Avaliacao do Leilao
- Valor de avaliacao do auditor
- Formato: `R$ X.XXX.XXX,XX`
- Exemplo: `R$ 500.000,00`

## 16. Valor 1o Leilao (ou leilao unico)
- Valor para o primeiro leilao
- Formato: `R$ X.XXX.XXX,XX`
- Se nao explicito, usar valor igual ao valor de avaliacao

## 17. Valor 2o Leilao
- Valor para o segundo leilao
- Formato: `R$ X.XXX.XXX,XX`
- Se mencionar porcentagem (ex: "50% do valor de avaliacao"), calcular o valor
- Null se for leilao unico
