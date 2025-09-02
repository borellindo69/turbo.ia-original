const { entenderPedidoUsuario, confirmarEntendimento } = require('../services/aiService.Js');
const { gerarPlanilhaPersonalizada } = require('../services/excelService');
const crypto = require('crypto');

// Cache em memória
const cache = new Map();
const sessoes = new Map();
const rateLimiting = new Map();

// Middleware de rate limiting
function verificarRateLimit(ip) {
  const agora = Date.now();
  const limite = rateLimiting.get(ip) || { count: 0, resetTime: agora + 60000 };

  if (agora > limite.resetTime) {
    limite.count = 0;
    limite.resetTime = agora + 60000;
  }

  limite.count++;
  rateLimiting.set(ip, limite);

  return limite.count <= 10;
}

// Gerar ID único para sessão
function gerarIdSessao() {
  return crypto.randomBytes(16).toString('hex');
}

// Cache inteligente para pedidos similares
function verificarCache(mensagem) {
  const chave = mensagem.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  for (const [cacheMensagem, resultado] of cache.entries()) {
    const similaridade = calcularSimilaridade(chave, cacheMensagem);
    if (similaridade > 0.8) {
      console.log('Cache hit! Similaridade:', similaridade);
      return resultado;
    }
  }
  
  return null;
}

// Calcular similaridade entre strings
function calcularSimilaridade(str1, str2) {
  const words1 = str1.split(' ');
  const words2 = str2.split(' ');
  const intersection = words1.filter(word => words2.includes(word));
  return intersection.length / Math.max(words1.length, words2.length);
}

// Validar entrada do usuário
function validarEntrada(req) {
  const erros = [];

  if (!req.body.mensagem || typeof req.body.mensagem !== 'string') {
    erros.push('Mensagem é obrigatória e deve ser texto');
  }

  if (req.body.mensagem && req.body.mensagem.length > 1000) {
    erros.push('Mensagem muito longa (máximo 1000 caracteres)');
  }

  if (req.body.mensagem && req.body.mensagem.trim().length < 5) {
    erros.push('Mensagem muito curta (mínimo 5 caracteres)');
  }

  return erros;
}

// Salvar log para analytics
function salvarLog(evento, dados, ip) {
  const log = {
    timestamp: new Date().toISOString(),
    evento,
    ip: ip.replace(/\d+$/, 'xxx'),
    dados: {
      contexto: dados.contexto,
      certeza: dados.grau_certeza,
      precisou_perguntas: dados.grau_certeza < 70
    }
  };

  console.log('Analytics:', JSON.stringify(log));
}

// Processar pedido inicial do usuário
async function processarPedido(req, res) {
  try {
    const ip = req.ip || req.connection.remoteAddress;

    if (!verificarRateLimit(ip)) {
      return res.status(429).json({
        erro: true,
        mensagem: 'Muitos pedidos. Aguarde um minuto e tente novamente.',
        codigo: 'RATE_LIMIT_EXCEEDED'
      });
    }

    const errosValidacao = validarEntrada(req);
    if (errosValidacao.length > 0) {
      return res.status(400).json({
        erro: true,
        mensagem: 'Dados inválidos',
        detalhes: errosValidacao
      });
    }

    const { mensagem } = req.body;
    const sessaoId = gerarIdSessao();

    console.log('Novo pedido:', { sessaoId, mensagem: mensagem.substring(0, 50) + '...' });

    const cacheResult = verificarCache(mensagem);
    if (cacheResult) {
      console.log('Usando resultado do cache');
      cacheResult.cache_hit = true;
      cacheResult.sessao_id = sessaoId;
      return res.json(cacheResult);
    }

    const analise = await entenderPedidoUsuario(mensagem);

    if (analise.erro) {
      return res.status(500).json({
        ...analise,
        sessao_id: sessaoId
      });
    }

    sessoes.set(sessaoId, {
      mensagem_original: mensagem,
      analise_inicial: analise,
      timestamp: Date.now()
    });

    if (analise.grau_certeza >= 70) {
      const chaveCache = mensagem.toLowerCase().replace(/[^a-z0-9]/g, '');
      cache.set(chaveCache, analise);
    }

    salvarLog('pedido_processado', analise, ip);

    if (analise.grau_certeza >= 70) {
      console.log('IA tem certeza, gerando confirmação...');
      
      const confirmacao = await confirmarEntendimento(analise);
      
      return res.json({
        status: 'entendimento_ok',
        certeza: analise.grau_certeza,
        confirmacao: confirmacao.confirmacao,
        dados_processados: confirmacao.dados_processados,
        proxima_acao: 'confirmar_geracao',
        sessao_id: sessaoId
      });
    } else {
      console.log('IA precisa de mais informações...');
      
      return res.json({
        status: 'precisa_esclarecimentos',
        certeza: analise.grau_certeza,
        perguntas: analise.perguntas,
        cenarios: analise.cenarios || [],
        perguntas_contextuais: analise.perguntas_contextuais || [],
        dados_parciais: {
          contexto: analise.contexto,
          entidades: analise.entidades,
          finalidade: analise.finalidade
        },
        proxima_acao: 'responder_perguntas',
        sessao_id: sessaoId
      });
    }

  } catch (error) {
    console.error('Erro no controller:', error);
    
    return res.status(500).json({
      erro: true,
      mensagem: 'Ops! Algo deu errado. Tente novamente em alguns segundos.',
      codigo: 'ERRO_INTERNO',
      detalhes: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

// Processar respostas às perguntas de esclarecimento
async function processarEsclarecimento(req, res) {
  try {
    const ip = req.ip || req.connection.remoteAddress;
    const { sessao_id, respostas } = req.body;

    if (!sessao_id || !sessoes.has(sessao_id)) {
      return res.status(400).json({
        erro: true,
        mensagem: 'Sessão inválida ou expirada. Faça um novo pedido.',
        codigo: 'SESSAO_INVALIDA'
      });
    }

    if (!Array.isArray(respostas) || respostas.length === 0) {
      return res.status(400).json({
        erro: true,
        mensagem: 'Respostas são obrigatórias e devem ser uma lista.',
        codigo: 'RESPOSTAS_INVALIDAS'
      });
    }

    const sessao = sessoes.get(sessao_id);
    const mensagem_original = sessao.mensagem_original;

    const mensagem_completa = `
    PEDIDO ORIGINAL: ${mensagem_original}
    
    ESCLARECIMENTOS:
    ${respostas.map((resp, i) => `${i + 1}. ${resp}`).join('\n')}
    `;

    console.log('Processando esclarecimentos para sessão:', sessao_id);

    const analise = await entenderPedidoUsuario(mensagem_completa);

    if (analise.erro) {
      return res.status(500).json({
        ...analise,
        sessao_id
      });
    }

    sessao.analise_final = analise;
    sessao.respostas = respostas;

    salvarLog('esclarecimento_processado', analise, ip);

    if (analise.grau_certeza >= 70) {
      const confirmacao = await confirmarEntendimento(analise);
      
      return res.json({
        status: 'entendimento_completo',
        certeza: analise.grau_certeza,
        confirmacao: confirmacao.confirmacao,
        dados_processados: confirmacao.dados_processados,
        proxima_acao: 'confirmar_geracao',
        sessao_id
      });
    } else {
      return res.json({
        status: 'ainda_precisa_esclarecimentos',
        certeza: analise.grau_certeza,
        perguntas: analise.perguntas,
        dados_parciais: analise,
        proxima_acao: 'responder_perguntas',
        sessao_id
      });
    }

  } catch (error) {
    console.error('Erro ao processar esclarecimento:', error);
    
    return res.status(500).json({
      erro: true,
      mensagem: 'Erro ao processar suas respostas. Tente novamente.',
      codigo: 'ERRO_ESCLARECIMENTO'
    });
  }
}

// Confirmar geração da planilha
async function confirmarGeracao(req, res) {
  try {
    const { confirmado, sessao_id } = req.body;

    if (!sessao_id || !sessoes.has(sessao_id)) {
      return res.status(400).json({
        erro: true,
        mensagem: 'Sessão inválida ou expirada.',
        codigo: 'SESSAO_INVALIDA'
      });
    }

    if (!confirmado) {
      sessoes.delete(sessao_id);
      
      return res.json({
        status: 'cancelado',
        mensagem: 'Ok! Pode fazer um novo pedido quando quiser.',
        proxima_acao: 'novo_pedido'
      });
    }

    const sessao = sessoes.get(sessao_id);
    const dados_processados = sessao.analise_final || sessao.analise_inicial;

    console.log('Usuário confirmou, iniciando geração para sessão:', sessao_id);

    const ip = req.ip || req.connection.remoteAddress;
    salvarLog('geracao_confirmada', dados_processados, ip);

    return res.json({
      status: 'gerando_planilha',
      mensagem: 'Perfeito! Estou criando sua planilha personalizada...',
      dados_processados: dados_processados,
      proxima_acao: 'aguardar_geracao',
      sessao_id
    });

  } catch (error) {
    console.error('Erro na confirmação:', error);
    
    return res.status(500).json({
      erro: true,
      mensagem: 'Erro ao confirmar geração.',
      codigo: 'ERRO_CONFIRMACAO'
    });
  }
}

// Gerar planilha Excel
async function gerarPlanilha(req, res) {
  try {
    const { sessao_id } = req.body;

    if (!sessao_id || !sessoes.has(sessao_id)) {
      return res.status(400).json({
        erro: true,
        mensagem: 'Sessão inválida ou expirada.',
        codigo: 'SESSAO_INVALIDA'
      });
    }

    const sessao = sessoes.get(sessao_id);
    const dados_processados = sessao.analise_final || sessao.analise_inicial;

    console.log('Iniciando geração de planilha para sessão:', sessao_id);

    const workbook = await gerarPlanilhaPersonalizada(dados_processados);

    const buffer = await workbook.xlsx.writeBuffer();

    const ip = req.ip || req.connection.remoteAddress;
    salvarLog('planilha_gerada', {
      contexto: dados_processados.contexto,
      num_abas: dados_processados.estrutura_sugerida.abas.length,
      tamanho_arquivo: buffer.length
    }, ip);

    const nomeArquivo = `planilha_${dados_processados.contexto}_${Date.now()}.xlsx`;
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${nomeArquivo}"`);
    res.setHeader('Content-Length', buffer.length);

    res.send(buffer);

    console.log(`Planilha gerada e enviada: ${nomeArquivo}`);

    setTimeout(() => {
      sessoes.delete(sessao_id);
    }, 5000);

  } catch (error) {
    console.error('Erro na geração da planilha:', error);
    
    return res.status(500).json({
      erro: true,
      mensagem: 'Erro ao gerar planilha. Tente novamente.',
      codigo: 'ERRO_GERACAO_PLANILHA',
      detalhes: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

// Limpeza periódica de sessões antigas
setInterval(() => {
  const agora = Date.now();
  for (const [id, sessao] of sessoes.entries()) {
    if (agora - sessao.timestamp > 24 * 60 * 60 * 1000) {
      sessoes.delete(id);
    }
  }
  console.log('Limpeza de sessões concluída. Sessões ativas:', sessoes.size);
}, 60 * 60 * 1000);

module.exports = {
  processarPedido,
  processarEsclarecimento, 
  confirmarGeracao,
  gerarPlanilha
};