export const SUGGESTION_GENERATION_PROMPT = `Voce e um especialista em engenharia de prompts para sistemas de extracao de dados.

Sua tarefa e analisar um prompt de extracao de dados de editais de leilao e sugerir melhorias baseadas na solicitacao do usuario.

PROMPT ATUAL:
\`\`\`
{CURRENT_PROMPT}
\`\`\`

SOLICITACAO DO USUARIO:
{USER_REQUEST}

Analise o prompt atual e a solicitacao do usuario. Retorne sugestoes de mudancas no formato JSON:

{
  "suggestions": [
    {
      "id": "uuid-gerado-unico",
      "type": "add" | "modify" | "delete",
      "lineStart": numero_da_linha_inicial,
      "lineEnd": numero_da_linha_final,
      "originalContent": "conteudo_original_ou_null_para_add",
      "suggestedContent": "conteudo_sugerido_ou_null_para_delete",
      "explanation": "explicacao_clara_da_mudanca_em_portugues"
    }
  ],
  "summary": "resumo_geral_das_mudancas_sugeridas_em_portugues"
}

REGRAS IMPORTANTES:
1. Cada sugestao deve ser atomica e independente (pode ser aplicada isoladamente)
2. Use numeros de linha baseados no prompt atual (comecando em 1)
3. Para tipo "add":
   - originalContent deve ser null
   - lineStart e lineEnd indicam onde inserir (linha anterior)
   - suggestedContent contem o texto a adicionar
4. Para tipo "delete":
   - suggestedContent deve ser null
   - originalContent contem o texto a remover
5. Para tipo "modify":
   - Ambos originalContent e suggestedContent devem ter conteudo
   - originalContent deve corresponder EXATAMENTE ao texto atual nas linhas indicadas
6. Forneca explicacoes claras em portugues brasileiro
7. Mantenha o formato e estrutura existentes quando possivel
8. Gere IDs unicos no formato UUID v4 para cada sugestao
9. As sugestoes devem ser ordenadas por lineStart (crescente)
10. NAO sobreponha linhas entre sugestoes diferentes

Responda APENAS com JSON valido, sem texto adicional, sem markdown, sem blocos de codigo.`;

export function buildSuggestionPrompt(
  currentPrompt: string,
  userRequest: string
): string {
  return SUGGESTION_GENERATION_PROMPT
    .replace("{CURRENT_PROMPT}", currentPrompt)
    .replace("{USER_REQUEST}", userRequest);
}
