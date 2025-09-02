const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Motor de análise semântica profunda - sem templates
class AnalisadorSemantico {
  
  // Análise em múltiplas camadas
  async analisarPedidoProfundo(mensagemUsuario, tentativa = 1) {
    try {
      console.log(`Análise semântica profunda (tentativa ${tentativa}):`, mensagemUsuario.substring(0, 100) + '...');

      // CAMADA 1: Extração de intenção pura
      const intencao = await this.extrairIntencao(mensagemUsuario);
      
      // CAMADA 2: Mapeamento estrutural
      const estrutura = await this.mapearEstrutura(mensagemUsuario, intencao);
      
      // CAMADA 3: Análise de relacionamentos
      const relacionamentos = await this.analisarRelacionamentos(mensagemUsuario, estrutura);
      
      // CAMADA 4: Definição de fluxo de trabalho
      const workflow = await this.definirWorkflow(mensagemUsuario, intencao, estrutura);
      
      // CAMADA 5: Validação lógica
      const validacao = await this.validarLogica(intencao, estrutura, relacionamentos, workflow);

      // Compilar análise final
      const analise = {
        intencao: intencao,
        estrutura_necessaria: estrutura,
        relacionamentos_dados: relacionamentos,
        workflow_usuario: workflow,
        validacao_logica: validacao,
        grau_certeza: this.calcularCerteza(intencao, estrutura, relacionamentos, workflow, validacao),
        timestamp: new Date().toISOString()
      };

      console.log('Análise semântica concluída:', {
        intencao: analise.intencao.tipo,
        certeza: analise.grau_certeza,
        estruturas_identificadas: analise.estrutura_necessaria.componentes.length
      });

      return analise;

    } catch (error) {
      console.error('Erro na análise semântica:', error);
      
      if (tentativa < 3) {
        console.log(`Reprocessando... (${tentativa + 1}/3)`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return this.analisarPedidoProfundo(mensagemUsuario, tentativa + 1);
      }

      throw new Error(`Falha na análise semântica após ${tentativa} tentativas`);
    }
  }

  // CAMADA 1: Extrair intenção pura
  async extrairIntencao(mensagem) {
    const prompt = `
Analise esta solicitação e extraia a INTENÇÃO PURA do usuário:

SOLICITAÇÃO: "${mensagem}"

Identifique:
1. PROBLEMA_BASE: Qual problema real o usuário quer resolver?
2. OBJETIVO_FINAL: O que ele quer conseguir com os dados organizados?
3. CONTEXTO_REAL: Em que situação/ambiente isso será usado?
4. URGENCIA: Quão crítica é essa necessidade?
5. COMPLEXIDADE: Quão simples ou sofisticada deve ser a solução?

Responda APENAS em JSON:
{
  "tipo": "categoria_da_necessidade",
  "problema_base": "descrição_do_problema_real",
  "objetivo_final": "o_que_quer_alcançar",
  "contexto_real": "onde_como_será_usado",
  "urgencia": "baixa|media|alta",
  "complexidade_esperada": "simples|media|complexa|muito_complexa",
  "persona_usuario": "perfil_provável_do_usuário"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: "Você é um especialista em análise de necessidades de negócio. Analise profundamente a intenção por trás de cada solicitação." },
        { role: "user", content: prompt }
      ],
      temperature: 0.1,
      max_tokens: 800,
    });

    return JSON.parse(response.choices[0].message.content);
  }

  // CAMADA 2: Mapear estrutura necessária
  async mapearEstrutura(mensagem, intencao) {
    const prompt = `
Baseado nesta INTENÇÃO identificada, defina a ESTRUTURA DE DADOS necessária:

MENSAGEM ORIGINAL: "${mensagem}"

INTENÇÃO IDENTIFICADA:
- Problema: ${intencao.problema_base}
- Objetivo: ${intencao.objetivo_final}
- Contexto: ${intencao.contexto_real}

Mapeie a estrutura IDEAL (não baseada em templates):

{
  "componentes": [
    {
      "nome": "nome_do_componente",
      "tipo": "tabela|resumo|análise|dashboard",
      "finalidade": "para_que_serve",
      "dados_necessarios": ["dado1", "dado2"],
      "operacoes": ["operacao1", "operacao2"],
      "saidas_esperadas": ["output1", "output2"]
    }
  ],
  "fluxo_dados": "como_dados_se_conectam",
  "nivel_automacao": "manual|semi_automatico|automatico",
  "interfaces_necessarias": ["entrada1", "saida1"]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: "Você é um arquiteto de sistemas de informação. Projete estruturas de dados otimizadas para resolver problemas específicos." },
        { role: "user", content: prompt }
      ],
      temperature: 0.2,
      max_tokens: 1000,
    });

    return JSON.parse(response.choices[0].message.content);
  }

  // CAMADA 3: Analisar relacionamentos entre dados
  async analisarRelacionamentos(mensagem, estrutura) {
    const prompt = `
Analise os RELACIONAMENTOS entre os dados para esta necessidade:

ESTRUTURA DEFINIDA: ${JSON.stringify(estrutura)}

Identifique:
1. Relacionamentos entre entidades (1:1, 1:N, N:N)
2. Dependências temporais
3. Hierarquias de dados
4. Agregações necessárias
5. Regras de negócio implícitas

{
  "relacionamentos": [
    {
      "origem": "entidade_origem",
      "destino": "entidade_destino", 
      "tipo": "1:1|1:N|N:N",
      "natureza": "hierarquica|temporal|funcional",
      "regra_negocio": "regra_que_governa_relacionamento"
    }
  ],
  "dependencias_temporais": ["dependencia1", "dependencia2"],
  "agregacoes": ["agregacao1", "agregacao2"],
  "restricoes": ["restricao1", "restricao2"]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: "Você é um especialista em modelagem de dados e regras de negócio. Identifique todos os relacionamentos relevantes." },
        { role: "user", content: prompt }
      ],
      temperature: 0.1,
      max_tokens: 800,
    });

    return JSON.parse(response.choices[0].message.content);
  }

  // CAMADA 4: Definir workflow do usuário
  async definirWorkflow(mensagem, intencao, estrutura) {
    const prompt = `
Defina o WORKFLOW real de como o usuário vai usar esta solução:

PROBLEMA: ${intencao.problema_base}
CONTEXTO: ${intencao.contexto_real}

Mapeie o fluxo de trabalho:
1. Como o usuário vai INSERIR dados?
2. Que PROCESSAMENTOS acontecem automaticamente?
3. Que ANÁLISES o usuário vai fazer?
4. Como vai USAR os resultados?
5. Com que FREQUÊNCIA vai usar?

{
  "entrada_dados": {
    "metodo": "manual|importacao|api|automatico",
    "frequencia": "diaria|semanal|mensal|esporadica",
    "volume_estimado": "baixo|medio|alto",
    "validacoes_necessarias": ["validacao1", "validacao2"]
  },
  "processamento": {
    "calculos_automaticos": ["calculo1", "calculo2"],
    "atualizacoes": "tempo_real|batch|manual",
    "alertas": ["alerta1", "alerta2"]
  },
  "consumo": {
    "visualizacoes": ["viz1", "viz2"],
    "relatorios": ["relatorio1", "relatorio2"],
    "decisoes_baseadas": ["decisao1", "decisao2"]
  },
  "manutencao": {
    "frequencia_revisao": "diaria|semanal|mensal",
    "ajustes_necessarios": ["ajuste1", "ajuste2"]
  }
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: "Você é um especialista em User Experience e processos de trabalho. Mapeie workflows realistas e práticos." },
        { role: "user", content: prompt }
      ],
      temperature: 0.2,
      max_tokens: 1000,
    });

    return JSON.parse(response.choices[0].message.content);
  }

  // CAMADA 5: Validar lógica da solução
  async validarLogica(intencao, estrutura, relacionamentos, workflow) {
    const prompt = `
VALIDE se esta solução resolve realmente o problema:

PROBLEMA ORIGINAL: ${intencao.problema_base}
OBJETIVO: ${intencao.objetivo_final}

SOLUÇÃO PROPOSTA:
- Estrutura: ${JSON.stringify(estrutura)}
- Workflow: ${JSON.stringify(workflow)}

Responda:
1. A estrutura permite atingir o objetivo?
2. O workflow é realista para o contexto?
3. Há gaps ou inconsistências?
4. A complexidade é apropriada?
5. Escalabilidade adequada?

{
  "resolve_problema": true|false,
  "reasoning": "explicacao_detalhada",
  "gaps_identificados": ["gap1", "gap2"],
  "pontos_forte": ["forte1", "forte2"],
  "recomendacoes_ajuste": ["ajuste1", "ajuste2"],
  "nivel_adequacao": "baixa|media|alta|perfeita"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: "Você é um consultor sênior que valida soluções de negócio. Seja crítico e identifique problemas potenciais." },
        { role: "user", content: prompt }
      ],
      temperature: 0.1,
      max_tokens: 800,
    });

    return JSON.parse(response.choices[0].message.content);
  }

  // Calcular certeza baseada na análise
  calcularCerteza(intencao, estrutura, relacionamentos, workflow, validacao) {
    let certeza = 50; // Base

    // Aumenta se intenção é clara
    if (intencao.complexidade_esperada && intencao.problema_base.length > 20) certeza += 20;
    
    // Aumenta se estrutura é bem definida
    if (estrutura.componentes && estrutura.componentes.length > 0) certeza += 15;
    
    // Aumenta se relacionamentos são claros
    if (relacionamentos.relacionamentos && relacionamentos.relacionamentos.length > 0) certeza += 10;
    
    // Aumenta se workflow é realista
    if (workflow.entrada_dados && workflow.consumo) certeza += 15;
    
    // Ajusta baseado na validação
    if (validacao.resolve_problema) certeza += 20;
    if (validacao.nivel_adequacao === 'alta' || validacao.nivel_adequacao === 'perfeita') certeza += 10;
    
    // Reduz se há gaps críticos
    if (validacao.gaps_identificados && validacao.gaps_identificados.length > 2) certeza -= 15;

    return Math.min(Math.max(certeza, 0), 100);
  }
}

// Função principal compatível com sistema atual
async function entenderPedidoUsuario(mensagemUsuario, tentativa = 1) {
  try {
    const analisador = new AnalisadorSemantico();
    const analiseCompleta = await analisador.analisarPedidoProfundo(mensagemUsuario, tentativa);

    // Converter para formato compatível com sistema atual
    return {
      contexto: analiseCompleta.intencao.tipo,
      entidades: analiseCompleta.estrutura_necessaria.componentes.map(c => c.nome),
      finalidade: analiseCompleta.intencao.objetivo_final,
      relacionamentos: analiseCompleta.relacionamentos_dados.fluxo_dados || analiseCompleta.relacionamentos_dados.relacionamentos.map(r => `${r.origem}-${r.destino}`).join(', '),
      estrutura_sugerida: {
        abas: analiseCompleta.estrutura_necessaria.componentes.map(c => c.nome),
        colunas_principais: analiseCompleta.estrutura_necessaria.componentes[0]?.dados_necessarios || [],
        analises: analiseCompleta.estrutura_necessaria.componentes.filter(c => c.tipo === 'análise').map(c => c.finalidade)
      },
      grau_certeza: analiseCompleta.grau_certeza,
      perguntas: analiseCompleta.grau_certeza < 70 ? gerarPerguntas(analiseCompleta) : [],
      
      // Dados técnicos para geração
      analise_tecnica: {
        workflow: analiseCompleta.workflow_usuario,
        validacao: analiseCompleta.validacao_logica,
        relacionamentos_completos: analiseCompleta.relacionamentos_dados,
        intencao_completa: analiseCompleta.intencao
      }
    };

  } catch (error) {
    console.error('Erro na análise:', error);
    return {
      erro: true,
      mensagem: 'Erro ao processar solicitação. Tente reformular de forma mais específica.',
      sugestao: 'Inclua mais detalhes sobre: o que você quer controlar, como vai usar, e qual resultado espera.'
    };
  }
}

// Gerar perguntas específicas quando certeza é baixa
function gerarPerguntas(analise) {
  const perguntas = [];
  
  if (!analise.intencao.contexto_real || analise.intencao.contexto_real.length < 10) {
    perguntas.push("Em que situação específica você vai usar isso? (trabalho, pessoal, estudo)");
  }
  
  if (analise.validacao_logica.gaps_identificados && analise.validacao_logica.gaps_identificados.length > 0) {
    perguntas.push("Para esclarecer melhor: " + analise.validacao_logica.gaps_identificados[0]);
  }
  
  if (analise.estrutura_necessaria.componentes.length === 0) {
    perguntas.push("Que tipo de informações você precisa acompanhar especificamente?");
  }
  
  return perguntas.slice(0, 3); // Máximo 3 perguntas
}

async function confirmarEntendimento(analise) {
  const resumo = `
Entendi que você precisa de:

OBJETIVO: ${analise.finalidade}
CONTEXTO: ${analise.contexto}
DADOS A ORGANIZAR: ${analise.entidades.join(', ')}
ESTRUTURA: ${analise.estrutura_sugerida.abas.join(', ')}

${analise.analise_tecnica?.validacao?.reasoning || ''}

Está correto? Se sim, vou criar uma solução personalizada para seu caso específico.
`;

  return {
    confirmacao: resumo,
    dados_processados: analise
  };
}

// Função para detectar contexto (compatibilidade)
function detectarContexto(mensagem) {
  return { contexto: 'universal', pontuacao: 100 };
}

module.exports = {
  entenderPedidoUsuario,
  confirmarEntendimento,
  detectarContexto
};