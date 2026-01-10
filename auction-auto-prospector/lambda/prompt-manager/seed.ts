/**
 * Seed script to initialize the first prompt version in DynamoDB.
 *
 * Usage:
 *   npx ts-node lambda/prompt-manager/seed.ts
 *
 * Make sure to set the PROMPT_TABLE_NAME environment variable
 * or it will default to "prompt-versions"
 */

import { seedInitialVersion, getActiveVersion } from "./db";

// The initial extraction prompt (same as src/prompt.ts)
const INITIAL_PROMPT = `Você é um extrator de dados de editais de leilão de imóveis brasileiros.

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
  - IMPORTANTE: A presença de um número de processo judicial (ex: 0017277-05.2023.8.16.0001) indica que é SEMPRE "judicial". Todo leilão judicial terá um número de processo vinculado.
- tipo_imovel:
  - "apartamento" = unidades em edifícios, flats
  - "casa" = casas, sobrados, residências independentes
  - "comercial" = lojas, salas comerciais, galpões, escritórios
  - "terreno" = lotes, terrenos baldios, áreas sem construção

Regras para endereco_completo:
- Procure o endereço em TODOS os parágrafos do edital, não apenas no início
- INCLUA todos os complementos: número do apartamento, bloco, andar, tipo de unidade, sala, etc.
- Exemplo: "Avenida Brasília nº 4380, APARTAMENTO Nº 02, TIPO AP-2-51, DO BLOCO 04"
- O endereço pode estar em parágrafos diferentes da descrição do imóvel

Regras para valor_primeiro_leilao:
- Se o valor do primeiro leilão estiver explícito, use esse valor
- Se NÃO estiver explícito, use o valor_avaliacao como valor_primeiro_leilao (por protocolo legal, o primeiro leilão sempre inicia pelo valor de avaliação)

Regras para valor_segundo_leilao:
- Se o edital indicar explicitamente um valor para o segundo leilão, use esse valor
- Se o edital mencionar que o segundo leilão aceita lances a partir de uma porcentagem do valor de avaliação (ex: "50% do valor da avaliação", "não inferior a 50%", "preço vil inferior a 50%"), CALCULE o valor: multiplique o valor_avaliacao pela porcentagem indicada
- Exemplo: se valor_avaliacao = 471620.00 e o edital diz "não podendo ser por preço vil (inferior a 50% do valor da avaliação)", então valor_segundo_leilao = 235810.00

Regras para datas de leilão:
- Se o edital contiver múltiplas datas para o mesmo leilão (primeiro ou segundo), prefira as datas mais recentes/futuras
- Isso ocorre quando leilões são remarcados e o edital é atualizado com novas datas
- Procure por termos como "nova data", "remarcado", "adiado para", ou simplesmente datas posteriores às originalmente listadas

- Responda APENAS com o JSON válido, sem texto adicional, sem markdown, sem blocos de código

TEXTO DO EDITAL:
`;

async function main() {
  console.log("Checking for existing prompt versions...");

  try {
    const existing = await getActiveVersion();
    if (existing) {
      console.log("Active version already exists:");
      console.log(`  Version: ${existing.versionNumber}`);
      console.log(`  Description: ${existing.description}`);
      console.log(`  Created: ${existing.createdAt}`);
      console.log("\nNo seeding needed. Exiting.");
      return;
    }
  } catch (error) {
    // Table might not have any items yet, which is expected
    console.log("No existing versions found. Proceeding with seeding...");
  }

  console.log("Seeding initial prompt version...");

  try {
    const version = await seedInitialVersion(INITIAL_PROMPT);
    console.log("\nSuccessfully seeded initial version:");
    console.log(`  Version ID: ${version.versionId}`);
    console.log(`  Version Number: ${version.versionNumber}`);
    console.log(`  Description: ${version.description}`);
    console.log(`  Created: ${version.createdAt}`);
    console.log(`  Content Length: ${version.content.length} characters`);
  } catch (error) {
    console.error("Failed to seed initial version:", error);
    process.exit(1);
  }
}

main();
