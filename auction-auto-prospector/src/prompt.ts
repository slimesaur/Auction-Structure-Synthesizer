export const EXTRACTION_PROMPT = `Você é um extrator de dados de editais de leilão de imóveis brasileiros.

Analise o texto do edital abaixo e extraia as seguintes informações em formato JSON:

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
- Se um campo não for encontrado, use null
- Para valores monetários, extraia apenas o número sem formatação (ex: 155000.00, não "R$ 155.000,00")
- Para datas, use formato DD/MM/YYYY
- tipo_leilao:
  - "judicial" = leilões de varas cíveis, trabalhistas, federais, tribunais, poder judiciário, cumprimento de sentença
  - "extra judicial" = leilões de bancos, financeiras, instituições privadas, alienação fiduciária por bancos
- tipo_imovel:
  - "apartamento" = unidades em edifícios, flats
  - "casa" = casas, sobrados, residências independentes
  - "comercial" = lojas, salas comerciais, galpões, escritórios
  - "terreno" = lotes, terrenos baldios, áreas sem construção
- Responda APENAS com o JSON válido, sem texto adicional, sem markdown, sem blocos de código

TEXTO DO EDITAL:
`;

export function buildPrompt(pdfText: string): string {
  return EXTRACTION_PROMPT + pdfText;
}
