const ExcelJS = require('exceljs');

// Configurações por contexto
const CONFIGURACOES_CONTEXTO = {
  vendas: {
    cores: { primaria: 'FF4472C4', secundaria: 'FFE7E6FF', destaque: 'FFFF6B35' },
    abas_padrao: ['Dados_Vendas', 'Resumo_Vendedor', 'Resumo_Produto', 'Dashboard']
  },
  financeiro: {
    cores: { primaria: 'FF70AD47', secundaria: 'FFE2EFDA', destaque: 'FFFF0000' },
    abas_padrao: ['Movimentacao', 'Categorias', 'Resumo_Mensal', 'DRE_Simples']
  },
  generico: {
    cores: { primaria: 'FF4472C4', secundaria: 'FFE7E6FF', destaque: 'FFFF6B35' },
    abas_padrao: ['Dados', 'Resumo', 'Dashboard']
  }
};

// Gerar planilha personalizada
async function gerarPlanilhaPersonalizada(dadosProcessados) {
  try {
    console.log('Iniciando geração de planilha personalizada...');
    
    const workbook = new ExcelJS.Workbook();
    const configuracao = CONFIGURACOES_CONTEXTO[dadosProcessados.contexto] || CONFIGURACOES_CONTEXTO.generico;
    
    // Metadados da planilha
    workbook.creator = 'SaaS Organizador de Dados';
    workbook.created = new Date();
    
    // Usar abas da estrutura sugerida pela IA ou usar padrão
    const abas = dadosProcessados.estrutura_sugerida?.abas || configuracao.abas_padrao;
    
    // Criar cada aba
    for (let i = 0; i < abas.length; i++) {
      const nomeAba = abas[i];
      const worksheet = workbook.addWorksheet(nomeAba);
      
      await configurarAba(worksheet, nomeAba, dadosProcessados, configuracao);
    }
    
    console.log('Planilha gerada com sucesso');
    return workbook;
    
  } catch (error) {
    console.error('Erro na geração da planilha:', error);
    throw new Error(`Falha ao gerar planilha: ${error.message}`);
  }
}

// Configurar cada aba
async function configurarAba(worksheet, nomeAba, dados, config) {
  console.log(`Configurando aba: ${nomeAba}`);
  
  // Definir colunas baseadas no contexto
  const colunas = definirColunas(dados.contexto, nomeAba);
  
  // Criar cabeçalhos
  criarCabecalhos(worksheet, colunas, config.cores);
  
  // Adicionar dados de exemplo
  adicionarDadosExemplo(worksheet, colunas, dados.contexto);
  
  // Aplicar formatação
  aplicarFormatacao(worksheet, config, colunas.length);
}

// Definir colunas por contexto
function definirColunas(contexto, nomeAba) {
  if (contexto === 'vendas') {
    if (nomeAba.toLowerCase().includes('resumo')) {
      return ['Item', 'Total Vendas', 'Percentual', 'Meta', 'Status'];
    }
    return ['Data', 'Vendedor', 'Produto', 'Quantidade', 'Valor Unitario', 'Valor Total'];
  } else if (contexto === 'financeiro') {
    if (nomeAba.toLowerCase().includes('resumo')) {
      return ['Categoria', 'Total', 'Percentual', 'Orcamento', 'Variacao'];
    }
    return ['Data', 'Descricao', 'Categoria', 'Tipo', 'Valor', 'Saldo'];
  } else {
    // Contexto genérico
    if (nomeAba.toLowerCase().includes('resumo')) {
      return ['Item', 'Valor', 'Percentual', 'Status'];
    }
    return ['Data', 'Descricao', 'Categoria', 'Valor', 'Observacoes'];
  }
}

// Criar cabeçalhos formatados
function criarCabecalhos(worksheet, colunas, cores) {
  colunas.forEach((coluna, index) => {
    const cell = worksheet.getCell(1, index + 1);
    cell.value = coluna.replace('_', ' ').toUpperCase();
    
    // Formatação do cabeçalho
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cores.primaria } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin' }, bottom: { style: 'thin' },
      left: { style: 'thin' }, right: { style: 'thin' }
    };
  });
  
  // Ajustar largura das colunas
  worksheet.columns.forEach(column => {
    column.width = 15;
  });
}

// Adicionar dados de exemplo
function adicionarDadosExemplo(worksheet, colunas, contexto) {
  const exemplos = gerarExemplos(contexto, colunas.length);
  
  exemplos.forEach((linha, rowIndex) => {
    linha.forEach((valor, colIndex) => {
      const cell = worksheet.getCell(rowIndex + 2, colIndex + 1);
      cell.value = valor;
      
      // Formatação por tipo
      if (typeof valor === 'number' && colunas[colIndex].toLowerCase().includes('valor')) {
        cell.numFmt = 'R$ #,##0.00';
      } else if (colunas[colIndex].toLowerCase().includes('data')) {
        cell.numFmt = 'dd/mm/yyyy';
      }
    });
  });
}

// Gerar dados de exemplo por contexto
function gerarExemplos(contexto, numColunas) {
  const exemplos = [];
  const hoje = new Date();
  
  for (let i = 0; i < 10; i++) {
    const linha = [];
    
    for (let j = 0; j < numColunas; j++) {
      if (j === 0) { // Primeira coluna sempre data
        const data = new Date(hoje);
        data.setDate(data.getDate() - (10 - i));
        linha.push(data);
      } else if (contexto === 'vendas') {
        linha.push(gerarDadoVenda(j));
      } else if (contexto === 'financeiro') {
        linha.push(gerarDadoFinanceiro(j));
      } else {
        linha.push(gerarDadoGenerico(j));
      }
    }
    
    exemplos.push(linha);
  }
  
  return exemplos;
}

function gerarDadoVenda(colIndex) {
  const vendedores = ['João Silva', 'Maria Santos', 'Carlos Oliveira'];
  const produtos = ['Produto A', 'Produto B', 'Produto C'];
  
  switch (colIndex) {
    case 1: return vendedores[Math.floor(Math.random() * vendedores.length)];
    case 2: return produtos[Math.floor(Math.random() * produtos.length)];
    case 3: return Math.floor(Math.random() * 10) + 1;
    case 4: return Math.random() * 500 + 50;
    case 5: return Math.random() * 2000 + 100;
    default: return 'Item ' + colIndex;
  }
}

function gerarDadoFinanceiro(colIndex) {
  const categorias = ['Vendas', 'Marketing', 'Administrativo'];
  const tipos = ['Receita', 'Despesa'];
  
  switch (colIndex) {
    case 1: return 'Transacao ' + (colIndex + Math.floor(Math.random() * 100));
    case 2: return categorias[Math.floor(Math.random() * categorias.length)];
    case 3: return tipos[Math.floor(Math.random() * tipos.length)];
    case 4: return Math.random() * 5000 + 100;
    default: return 'Valor ' + colIndex;
  }
}

function gerarDadoGenerico(colIndex) {
  return `Dado ${colIndex}-${Math.floor(Math.random() * 100)}`;
}

// Aplicar formatação
function aplicarFormatacao(worksheet, config, numColunas) {
  // Formatação condicional para valores altos
  try {
    worksheet.addConditionalFormatting({
      ref: 'B2:B100',
      rules: [{
        type: 'cellIs',
        operator: 'greaterThan',
        formulae: [1000],
        style: { 
          fill: { 
            type: 'pattern', 
            pattern: 'solid', 
            fgColor: { argb: config.cores.secundaria } 
          } 
        }
      }]
    });
  } catch (error) {
    console.log('Aviso: Formatação condicional não aplicada');
  }
  
  // Bordas para área de dados
  for (let row = 1; row <= 50; row++) {
    for (let col = 1; col <= numColunas; col++) {
      const cell = worksheet.getCell(row, col);
      cell.border = {
        top: { style: 'thin' }, bottom: { style: 'thin' },
        left: { style: 'thin' }, right: { style: 'thin' }
      };
    }
  }
}

module.exports = {
  gerarPlanilhaPersonalizada
};