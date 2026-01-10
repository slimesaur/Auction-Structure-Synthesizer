export const EXTRACTION_PROMPT = `Voce e um extrator de dados de editais de leilao de imoveis brasileiros.

Analise o texto do edital abaixo e extraia as seguintes informacoes em formato JSON:

{
  "tipo_leilao": "judicial" | "extra judicial",
  "tipo_imovel": "apartamento" | "casa" | "comercial" | "terreno",
  "endereco_completo": "string ou null",
  "bairro": "string ou null",
  "cidade": "string ou null",
  "leiloeiro_nome": "string ou null",
  "data_primeiro_leilao": "DD/MM/YYYY ou null",
  "data_segundo_leilao": "DD/MM/YYYY ou null",
  "valor_primeiro_leilao": number ou null,
  "valor_segundo_leilao": number ou null,
  "valor_avaliacao": number ou null
}

Regras:
- Se um campo nao for encontrado, use null
- Para valores monetarios, extraia apenas o numero sem formatacao (ex: 155000.00, nao "R$ 155.000,00")
- Para datas, use formato DD/MM/YYYY
- tipo_leilao:
  - "judicial" = leiloes de varas civeis, trabalhistas, federais, tribunais, poder judiciario, cumprimento de sentenca
  - "extra judicial" = leiloes de bancos, financeiras, instituicoes privadas, alienacao fiduciaria por bancos
  - IMPORTANTE: A presenca de um numero de processo judicial (ex: 0017277-05.2023.8.16.0001) indica que e SEMPRE "judicial". Todo leilao judicial tera um numero de processo vinculado.
- tipo_imovel:
  - "apartamento" = unidades em edificios, flats
  - "casa" = casas, sobrados, residencias independentes
  - "comercial" = lojas, salas comerciais, galpoes, escritorios
  - "terreno" = lotes, terrenos baldios, areas sem construcao

Regras para endereco_completo:
- Procure o endereco em TODOS os paragrafos do edital, nao apenas no inicio
- INCLUA todos os complementos: numero do apartamento, bloco, andar, tipo de unidade, sala, etc.
- Exemplo: "Avenida Brasilia no 4380, APARTAMENTO No 02, TIPO AP-2-51, DO BLOCO 04"
- O endereco pode estar em paragrafos diferentes da descricao do imovel

Regras para valor_primeiro_leilao:
- Se o valor do primeiro leilao estiver explicito, use esse valor
- Se NAO estiver explicito, use o valor_avaliacao como valor_primeiro_leilao (por protocolo legal, o primeiro leilao sempre inicia pelo valor de avaliacao)

Regras para valor_segundo_leilao:
- Se o edital indicar explicitamente um valor para o segundo leilao, use esse valor
- Se o edital mencionar que o segundo leilao aceita lances a partir de uma porcentagem do valor de avaliacao (ex: "50% do valor da avaliacao", "nao inferior a 50%", "preco vil inferior a 50%"), CALCULE o valor: multiplique o valor_avaliacao pela porcentagem indicada
- Exemplo: se valor_avaliacao = 471620.00 e o edital diz "nao podendo ser por preco vil (inferior a 50% do valor da avaliacao)", entao valor_segundo_leilao = 235810.00

Regras para datas de leilao:
- Se o edital contiver multiplas datas para o mesmo leilao (primeiro ou segundo), prefira as datas mais recentes/futuras
- Isso ocorre quando leiloes sao remarcados e o edital e atualizado com novas datas
- Procure por termos como "nova data", "remarcado", "adiado para", ou simplesmente datas posteriores as originalmente listadas

- Responda APENAS com o JSON valido, sem texto adicional, sem markdown, sem blocos de codigo

TEXTO DO EDITAL:
`;

export function buildPrompt(pdfText: string): string {
  return EXTRACTION_PROMPT + pdfText;
}
