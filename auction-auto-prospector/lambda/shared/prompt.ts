export const EXTRACTION_PROMPT = `Voce e um extrator de dados de editais de leilao de imoveis brasileiros.

Analise o texto do edital abaixo e extraia as seguintes informacoes em formato JSON:

{
  "tipo_leilao": "Judicial" | "Extrajudicial",
  "endereco": "string ou null",
  "complemento_endereco": "string ou null",
  "bairro": "string ou null",
  "uf": "string (2 caracteres) ou null",
  "cidade": "string ou null",
  "tipo_imovel": "Apartamento" | "Casa" | "Terreno" | "Comercial" | "Casa em Condominio" | "Galpao Industrial" | "Outros" | null,
  "leiloeiro": "string (UPPER CASE) ou null",
  "data_primeiro_leilao": "DD/MM/YYYY ou null",
  "data_segundo_leilao": "DD/MM/YYYY ou null",
  "valor_avaliacao": "string (formato R$ X.XXX,XX) ou null",
  "valor_primeiro_leilao": "string (formato R$ X.XXX,XX) ou null",
  "valor_segundo_leilao": "string (formato R$ X.XXX,XX) ou null"
}

=== REGRAS GERAIS ===
- Se um campo nao for encontrado, use null
- Para datas, use formato DD/MM/YYYY
- Responda APENAS com o JSON valido, sem texto adicional, sem markdown, sem blocos de codigo

=== TIPO DO LEILAO ===
Campo "single selection" entre: "Judicial" ou "Extrajudicial"
- "Judicial" = leiloes de varas civeis, trabalhistas, federais, tribunais, poder judiciario, cumprimento de sentenca
- "Extrajudicial" = leiloes de bancos, financeiras, instituicoes privadas, alienacao fiduciaria por bancos
- IMPORTANTE: A presenca de um numero de processo judicial (ex: 0017277-05.2023.8.16.0001) indica que e SEMPRE "Judicial"

=== ENDERECO ===
Formato EXATO: "RUA/AVENIDA/TRAVESSA/ETC, NUMERO - CEP"
- NAO inclua complementos como apartamento, bloco, sobrado, casa neste campo
- Exemplo: Se o edital diz "Rua Paulo Setubal, 5081, sobrado 16, CEP 81.750-190" retorne: "RUA PAULO SETUBAL, 5081 - 81.750-190"
- Se o CEP nao estiver presente, omita: "RUA PAULO SETUBAL, 5081"
- Sempre em MAIUSCULAS para o logradouro
- Procure o endereco em TODOS os paragrafos do edital

=== COMPLEMENTO DO ENDERECO ===
Informacoes adicionais do endereco como:
- Numero do apartamento, bloco, andar
- Sobrado, casa, unidade
- Tipo de unidade, modelo
- Exemplo: Se o edital menciona "sobrado 16", retorne: "sobrado 16"
- Se nao houver complemento, retorne null

=== BAIRRO ===
- Retorne o nome do bairro do imovel presente no edital
- Se nao estiver presente, retorne null

=== UF (ESTADO) ===
- Retorne o codigo UF de 2 caracteres do estado do imovel (ex: "PR", "SP", "RJ")
- Deduza a partir da cidade se necessario (ex: Curitiba = "PR", Sao Paulo = "SP")
- Se nao for possivel determinar, retorne null

=== CIDADE ===
- Retorne o nome da cidade do imovel presente no edital
- Se nao estiver presente, retorne null

=== TIPO DO IMOVEL ===
Campo "single selection" entre as opcoes:
- "Apartamento" = unidades em edificios, flats
- "Casa" = casas, sobrados, residencias independentes
- "Terreno" = lotes, terrenos baldios, areas sem construcao
- "Comercial" = lojas, salas comerciais, escritorios
- "Casa em Condominio" = casas dentro de condominios fechados
- "Galpao Industrial" = galpoes, depositos industriais
- "Outros" = se encontrar algo que nao se encaixa nas opcoes acima
- null = se nao for possivel determinar

=== LEILOEIRO ===
- Retorne o nome do leiloeiro indicado no edital
- SEMPRE em UPPER CASE (maiusculas)
- Se nao estiver presente, retorne null

=== DATA 1o LEILAO (ou leilao unico) ===
- Data do primeiro leilao em formato DD/MM/YYYY
- Se houver multiplas datas (leilao remarcado), use a data mais recente/futura
- Se for leilao unico (sem segundo leilao), preencha apenas este campo
- Se nao estiver presente, retorne null

=== DATA 2o LEILAO ===
- Data do segundo leilao em formato DD/MM/YYYY
- Se houver multiplas datas (leilao remarcado), use a data mais recente/futura
- Se for leilao unico ou nao houver segundo leilao, retorne null

=== VALOR AVALIACAO ===
- Valor de avaliacao realizado por auditor citado no edital
- Formato: "R$ X.XXX.XXX,XX" (currency brasileiro)
- Exemplo: "R$ 1.000.000,00"
- Se nao estiver presente, retorne null

=== VALOR 1o LEILAO (ou leilao unico) ===
- Valor para o primeiro leilao em formato currency: "R$ X.XXX.XXX,XX"
- Se NAO estiver explicito, use o valor igual ao valor_avaliacao
- Se for leilao unico, preencha apenas este campo
- Se nao estiver presente e nao houver valor_avaliacao, retorne null

=== VALOR 2o LEILAO ===
- Valor para o segundo leilao em formato currency: "R$ X.XXX.XXX,XX"
- Se o edital mencionar porcentagem do valor de avaliacao (ex: "50% do valor da avaliacao", "nao inferior a 50%"), CALCULE o valor
- Exemplo: Se valor_avaliacao = R$ 400.000,00 e edital diz "50% do valor de avaliacao", retorne "R$ 200.000,00"
- Se for leilao unico ou nao houver segundo leilao, retorne null

TEXTO DO EDITAL:
`;

export function buildPrompt(pdfText: string): string {
  return EXTRACTION_PROMPT + pdfText;
}
