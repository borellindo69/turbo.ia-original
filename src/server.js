const express = require('express');
require('dotenv').config();
const { 
  processarPedido, 
  processarEsclarecimento, 
  confirmarGeracao,
  gerarPlanilha
} = require('./controllers/planilhaController');

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/teste.html', (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
<title>SaaS Organizador de Dados - Interface Completa</title>
<style>
body { 
  font-family: 'Segoe UI', Arial, sans-serif; 
  padding: 30px; 
  max-width: 800px; 
  margin: 0 auto;
  background: #f8f9fa;
}
.container { 
  background: white; 
  padding: 30px; 
  border-radius: 10px; 
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}
h1 { 
  color: #2c3e50; 
  text-align: center; 
  margin-bottom: 30px;
}
.input-section {
  margin-bottom: 25px;
}
label { 
  display: block; 
  margin-bottom: 8px; 
  font-weight: bold; 
  color: #34495e;
}
textarea { 
  width: 100%; 
  height: 120px; 
  padding: 12px; 
  border: 2px solid #e9ecef; 
  border-radius: 8px; 
  font-size: 16px;
  font-family: inherit;
  resize: vertical;
}
textarea:focus {
  border-color: #4472C4;
  outline: none;
  box-shadow: 0 0 0 3px rgba(68,114,196,0.1);
}
button { 
  padding: 12px 24px; 
  font-size: 16px; 
  margin: 10px 5px; 
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s;
}
.btn-primary { 
  background: #4472C4; 
  color: white; 
}
.btn-primary:hover { 
  background: #365a9e; 
}
.btn-success { 
  background: #28a745; 
  color: white; 
}
.btn-success:hover { 
  background: #218838; 
}
.btn-secondary { 
  background: #6c757d; 
  color: white; 
}
button:disabled { 
  background: #dee2e6; 
  color: #6c757d; 
  cursor: not-allowed; 
}
#resultado { 
  margin-top: 25px; 
  padding: 20px; 
  border: 1px solid #dee2e6; 
  border-radius: 8px;
  background: #f8f9fa;
}
.success { 
  background: #d4edda; 
  border-color: #c3e6cb; 
  color: #155724;
}
.warning { 
  background: #fff3cd; 
  border-color: #ffeaa7; 
  color: #856404;
}
.error { 
  background: #f8d7da; 
  border-color: #f5c6cb; 
  color: #721c24;
}
.loading { 
  display: inline-block; 
  margin-left: 10px;
}
.examples {
  background: #e9ecef;
  padding: 15px;
  border-radius: 6px;
  margin-top: 10px;
}
.examples h4 {
  margin: 0 0 10px 0;
  color: #495057;
}
.examples ul {
  margin: 0;
  padding-left: 20px;
}
.examples li {
  margin-bottom: 5px;
  color: #6c757d;
  cursor: pointer;
}
.examples li:hover {
  color: #4472C4;
  text-decoration: underline;
}
</style>
</head>
<body>
<div class="container">
  <h1>SaaS Organizador de Dados</h1>
  <p style="text-align: center; color: #6c757d; margin-bottom: 30px;">
    Descreva que tipo de planilha você precisa e nossa IA criará uma solução personalizada
  </p>
  
  <div class="input-section">
    <label for="pedidoUsuario">Descreva sua necessidade:</label>
    <textarea id="pedidoUsuario" 
              placeholder="Exemplo: Quero controlar vendas da minha loja com 5 vendedores e acompanhar comissões mensais..."></textarea>
    
    <div class="examples">
      <h4>Exemplos de pedidos:</h4>
      <ul>
        <li onclick="preencherExemplo(this)">Controlar gastos pessoais por categoria mensal</li>
        <li onclick="preencherExemplo(this)">Gerenciar estoque de farmácia com alertas de reposição</li>
        <li onclick="preencherExemplo(this)">Análise financeira da empresa para apresentar ao sócio</li>
        <li onclick="preencherExemplo(this)">Controle de vendas com equipe de 10 vendedores</li>
        <li onclick="preencherExemplo(this)">Planejamento de casamento com orçamento e fornecedores</li>
      </ul>
    </div>
  </div>
  
  <div style="text-align: center;">
    <button onclick="analisarPedido()" class="btn-primary" id="btnAnalisar">
      Analisar com IA
    </button>
    <button onclick="gerarExcel()" class="btn-success" id="btnGerar" disabled>
      Gerar Planilha Excel
    </button>
    <button onclick="limparTudo()" class="btn-secondary">
      Limpar
    </button>
  </div>
  
  <div id="resultado"></div>
</div>

<script>
let sessaoAtual = null;
let dadosProcessados = null;

function preencherExemplo(elemento) {
    document.getElementById('pedidoUsuario').value = elemento.textContent;
}

function limparTudo() {
    document.getElementById('pedidoUsuario').value = '';
    document.getElementById('resultado').innerHTML = '';
    document.getElementById('btnGerar').disabled = true;
    sessaoAtual = null;
    dadosProcessados = null;
}

async function analisarPedido() {
    const pedido = document.getElementById('pedidoUsuario').value.trim();
    
    if (!pedido) {
        document.getElementById('resultado').innerHTML = 
            '<div class="error"><strong>Erro:</strong> Por favor, descreva que tipo de planilha você precisa.</div>';
        return;
    }
    
    if (pedido.length < 10) {
        document.getElementById('resultado').innerHTML = 
            '<div class="warning"><strong>Aviso:</strong> Tente ser mais específico sobre sua necessidade.</div>';
        return;
    }
    
    document.getElementById('btnAnalisar').innerHTML = 'Analisando... <span class="loading">⟳</span>';
    document.getElementById('btnAnalisar').disabled = true;
    document.getElementById('resultado').innerHTML = 
        '<div style="text-align: center; padding: 20px;"><strong>🤖 IA analisando seu pedido...</strong><br>Isso pode levar alguns segundos.</div>';
    
    try {
        const response = await fetch('/api/analisar', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ mensagem: pedido })
        });
        
        const resultado = await response.json();
        
        if (resultado.status === 'entendimento_ok') {
            sessaoAtual = resultado.sessao_id;
            dadosProcessados = resultado.dados_processados;
            
            document.getElementById('resultado').innerHTML = 
                '<div class="success">' +
                '<h3>✅ IA analisou com sucesso!</h3>' +
                '<div style="margin: 15px 0;">' +
                '<strong>Contexto identificado:</strong> ' + resultado.dados_processados.contexto + '<br>' +
                '<strong>Nível de certeza:</strong> ' + resultado.certeza + '%<br>' +
                '<strong>Estrutura da planilha:</strong> ' + resultado.dados_processados.estrutura_sugerida.abas.join(', ') + '<br>' +
                '<strong>Análises incluídas:</strong> ' + resultado.dados_processados.estrutura_sugerida.analises.join(', ') +
                '</div>' +
                '<p><strong>Confirmação da IA:</strong></p>' +
                '<div style="background: white; padding: 10px; border-radius: 4px; font-family: monospace; white-space: pre-line;">' +
                resultado.confirmacao +
                '</div>' +
                '</div>';
                
            document.getElementById('btnGerar').disabled = false;
            
        } else if (resultado.status === 'precisa_esclarecimentos') {
            document.getElementById('resultado').innerHTML = 
                '<div class="warning">' +
                '<h3>❓ IA precisa de mais informações</h3>' +
                '<p><strong>Nível de certeza atual:</strong> ' + resultado.certeza + '%</p>' +
                '<p><strong>A IA quer esclarecer:</strong></p>' +
                '<ul>' + resultado.perguntas.map(p => '<li>' + p + '</li>').join('') + '</ul>' +
                '<p><em>Tente reformular seu pedido com mais detalhes específicos.</em></p>' +
                '</div>';
        } else {
            throw new Error(resultado.mensagem || 'Erro desconhecido');
        }
        
    } catch (error) {
        document.getElementById('resultado').innerHTML = 
            '<div class="error"><strong>Erro na análise:</strong> ' + error.message + '</div>';
    } finally {
        document.getElementById('btnAnalisar').innerHTML = 'Analisar com IA';
        document.getElementById('btnAnalisar').disabled = false;
    }
}

async function gerarExcel() {
    if (!sessaoAtual) {
        alert('Faça a análise com IA primeiro!');
        return;
    }
    
    document.getElementById('btnGerar').innerHTML = 'Gerando Excel... <span class="loading">⟳</span>';
    document.getElementById('btnGerar').disabled = true;
    
    document.getElementById('resultado').innerHTML += 
        '<div style="margin-top: 15px; padding: 15px; background: #cce5ff; border-radius: 4px;">' +
        '<strong>📊 Gerando sua planilha Excel personalizada...</strong></div>';
    
    try {
        const response = await fetch('/api/gerar', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ sessao_id: sessaoAtual })
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'planilha_personalizada_' + Date.now() + '.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
            document.getElementById('resultado').innerHTML += 
                '<div class="success" style="margin-top: 15px;">' +
                '<strong>🎉 Sucesso! Planilha Excel baixada automaticamente!</strong><br>' +
                '<small>Verifique sua pasta de Downloads</small>' +
                '</div>';
        } else {
            const erro = await response.json();
            throw new Error(erro.mensagem);
        }
        
    } catch (error) {
        document.getElementById('resultado').innerHTML += 
            '<div class="error" style="margin-top: 15px;"><strong>Erro ao gerar Excel:</strong> ' + error.message + '</div>';
    } finally {
        document.getElementById('btnGerar').innerHTML = 'Gerar Planilha Excel';
        document.getElementById('btnGerar').disabled = false;
    }
}
</script>
</body>
</html>`);
});

app.get('/', (req, res) => {
  res.json({ message: 'Servidor funcionando!' });
});

app.post('/api/analisar', processarPedido);
app.post('/api/esclarecer', processarEsclarecimento);
app.post('/api/confirmar', confirmarGeracao);
app.post('/api/gerar', gerarPlanilha);

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Acesse: http://localhost:3000/teste.html`);
});