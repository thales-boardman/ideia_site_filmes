const STORAGE_KEYS = {
  filmes: 'minerva_filmes',
  listas: 'minerva_listas',
  perfil: 'minerva_perfil',
};

const app = {
  dados: { filmes: [], listas: [], perfil: {} },

  init() {
    this.carregar();
    this.renderRapido();
    this.renderColecao();
    this.renderDiario();
    this.renderListas();
    this.renderEstatisticas();
    this.renderPerfil();
    this.preencherListasSelect();
    window.addEventListener('storage', () => this.init());
  },

  carregar() {
    const f = localStorage.getItem(STORAGE_KEYS.filmes);
    const l = localStorage.getItem(STORAGE_KEYS.listas);
    const p = localStorage.getItem(STORAGE_KEYS.perfil);
    this.dados.filmes = f ? JSON.parse(f) : [];
    this.dados.listas = l ? JSON.parse(l) : [
      { id: 'lista-1', nome: 'Quero Assistir', cor: '#c9a227' },
      { id: 'lista-2', nome: 'Favoritos', cor: '#5a1a2b' },
      { id: 'lista-3', nome: 'Clássicos', cor: '#8e3a4e' },
    ];
    this.dados.perfil = p ? JSON.parse(p) : { nome: 'Cineasta', bio: 'Apaixonado pelo sétimo arte.' };
  },
  salvar() {
    localStorage.setItem(STORAGE_KEYS.filmes, JSON.stringify(this.dados.filmes));
    localStorage.setItem(STORAGE_KEYS.listas, JSON.stringify(this.dados.listas));
    localStorage.setItem(STORAGE_KEYS.perfil, JSON.stringify(this.dados.perfil));
  },

  mudarSecao(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('ativo'));
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('ativo'));
    const secao = document.getElementById('secao-' + id);
    if (secao) secao.classList.add('ativo');
    const link = Array.from(document.querySelectorAll('.nav-links a')).find(a => a.textContent.trim().toLowerCase() === id);
    if (link) link.classList.add('ativo');
    document.getElementById('navLinks').classList.remove('aberto');
    if (id === 'colecao') this.renderColecao();
    if (id === 'diario') this.renderDiario();
    if (id === 'listas') this.renderListas();
    if (id === 'estatisticas') this.renderEstatisticas();
    if (id === 'inicio') this.renderRapido();
  },
  toggleMenu() {
    document.getElementById('navLinks').classList.toggle('aberto');
  },
  abrirPesquisa() {
    document.getElementById('overlayBusca').classList.add('aberto');
    document.getElementById('inpBusca').value = '';
    document.getElementById('resultadosBusca').innerHTML = '';
    document.getElementById('inpBusca').focus();
  },
  fecharBusca() {
    document.getElementById('overlayBusca').classList.remove('aberto');
  },
  filtrarBusca() {
    const q = document.getElementById('inpBusca').value.toLowerCase().trim();
    const container = document.getElementById('resultadosBusca');
    if (!q) { container.innerHTML = ''; return; }
    const resultado = this.dados.filmes.filter(f =>
      f.titulo.toLowerCase().includes(q) ||
      (f.diretor || '').toLowerCase().includes(q) ||
      (f.genero || '').toLowerCase().includes(q)
    );
    if (resultado.length === 0) {
      container.innerHTML = '<div class="empty"><h3>Nenhum filme encontrado</h3></div>';
      return;
    }
    container.innerHTML = resultado.map(f => `
      <div class="resultado-item">
        <img class="resultado-poster" src="${this.poster(f)}" alt="${this.escape(f.titulo)}" onerror="this.style.display='none'">
        <div style="width:86px;height:130px;background:#141414;border-radius:12px;display:grid;place-items:center;color:#666;font-size:2.5rem;display:${f.poster ? 'none':'grid'}">🎬</div>
        <div class="resultado-info">
          <div class="resultado-titulo">${this.escape(f.titulo)}</div>
          <div class="resultado-meta">${f.ano || ''} ${f.diretor ? '| ' + this.escape(f.diretor) : ''}</div>
          <div style="margin-top:8px">${this.estrelaHTML(f.nota || 0)}</div>
        </div>
        <div class="resultado-acoes">
          <button class="btn-ic" title="Abrir" onclick="event.stopPropagation();app.abrirDetalhe('${f.id}')">👁️</button>
          <button class="btn-ic" title="Editar" onclick="event.stopPropagation();app.abrirForm('${f.id}')">✎</button>
        </div>
      </div>
    `).join('');
  },

  renderRapido() {
    const total = this.dados.filmes.length;
    const assistidos = this.dados.filmes.filter(f => f.assistido).length;
    const favoritos = this.dados.filmes.filter(f => f.favorito).length;
    const el = document.getElementById('rapido');
    el.innerHTML = `
      <div class="item"><div class="valor">${total}</div><div class="rotulo">filmes na coleção</div></div>
      <div class="item"><div class="valor">${assistidos}</div><div class="rotulo">assistidos</div></div>
      <div class="item"><div class="valor">${favoritos}</div><div class="rotulo">favoritos</div></div>
    `;
  },

  renderColecao() {
    const grid = document.getElementById('gridColecao');
    const filtros = document.getElementById('filtrosColecao');
    const todos = this.dados.filmes.slice().sort((a, b) => b.ano - a.ano || b.titulo.localeCompare(a.titulo));
    filtros.innerHTML = `
      <button class="filtro-pill ativo" onclick="app.filtrarColecao('todos', this)">Todos</button>
      <button class="filtro-pill" onclick="app.filtrarColecao('assistidos', this)">Assistidos</button>
      <button class="filtro-pill" onclick="app.filtrarColecao('favoritos', this)">Favoritos</button>
      <button class="filtro-pill" onclick="app.filtrarColecao('desejo', this)">Quero assistir</button>
    `;
    this.renderGrid(todos, grid);
  },
  filtrarColecao(tipo, btn) {
    document.querySelectorAll('#filtrosColecao .filtro-pill').forEach(b => b.classList.remove('ativo'));
    btn.classList.add('ativo');
    let lista = this.dados.filmes;
    if (tipo === 'assistidos') lista = lista.filter(f => f.assistido);
    if (tipo === 'favoritos') lista = lista.filter(f => f.favorito);
    if (tipo === 'desejo') lista = lista.filter(f => f.desejo);
    lista = lista.slice().sort((a, b) => b.ano - a.ano);
    this.renderGrid(lista, document.getElementById('gridColecao'));
  },
  renderGrid(lista, container) {
    if (!lista.length) {
      container.innerHTML = '<div class="empty"><h3>Nenhum filme por aqui</h3><p style="color:#888">Comece adicionando o primeiro.</p></div>';
      return;
    }
    container.innerHTML = lista.map(f => `
      <div class="card">
        <div class="card-poster">
          <img src="${this.poster(f)}" alt="${this.escape(f.titulo)}" onerror="this.style.display='none';this.parentElement.querySelector('.fallback').style.display='grid'">
          <div class="fallback" style="display:none;width:100%;height:100%;background:#141414;display:grid;place-items:center;color:#666;font-size:2.5rem">🎬</div>
          <div class="tag">${f.ano || ''}</div>
          <button class="btn-abrir" onclick="app.abrirDetalhe('${f.id}')">abrir</button>
        </div>
        <div class="card-info">
          <div class="card-titulo">${this.escape(f.titulo)}</div>
          <div class="card-meta">
            <span>${f.diretor || '—'}</span>
            <span>${f.genero || '—'}</span>
          </div>
          <div class="notas" style="margin-top:3px">${this.estrelaHTML(f.nota || 0)}</div>
        </div>
        <div class="card-acoes">
          <button class="btn-icon btn-favorito ${f.favorito ? 'ativo' : ''}" title="Favorito" onclick="event.stopPropagation();app.toggleProp('${f.id}','favorito')">♥️</button>
          <button class="btn-icon btn-assistido ${f.assistido ? 'ativo' : ''}" title="Assistido" onclick="event.stopPropagation();app.toggleProp('${f.id}','assistido')">✓</button>
          <button class="btn-icon btn-desejo ${f.desejo ? 'ativo' : ''}" title="Quero assistir" onclick="event.stopPropagation();app.toggleProp('${f.id}','desejo')">⌚</button>
          <button class="btn-icon" title="Avaliar" onclick="event.stopPropagation();app.abrirForm('${f.id}')">★</button>
          <button class="btn-icon" title="Editar" onclick="event.stopPropagation();app.abrirForm('${f.id}')">✎</button>
          <button class="btn-icon" title="Excluir" style="color:#e84343" onclick="event.stopPropagation();app.excluirFilme('${f.id}')">🗑️</button>
        </div>
      </div>
    `).join('');
  },

  renderDiario() {
    const grid = document.getElementById('gridDiario');
    const lista = this.dados.filmes.filter(f => f.assistido).sort((a, b) => b.ano - a.ano);
    if (!lista.length) {
      grid.innerHTML = '<div class="empty"><h3>Nenhum filme assistido ainda</h3><p style="color:#888">Marque filmes como assistido para eles aparecerem aqui.</p></div>';
      return;
    }
    this.renderGrid(lista, grid);
  },

  renderListas() {
    const grid = document.getElementById('gridListas');
    if (!this.dados.listas.length) {
      grid.innerHTML = '<div class="empty"><h3>Sem listas ainda</h3><p style="color:#888">Crie sua primeira lista.</p></div>';
      return;
    }
    grid.innerHTML = this.dados.listas.map(lista => {
      const filmes = this.dados.filmes.filter(f => (f.listas || []).includes(lista.id));
      return `
        <div class="card">
          <div class="card-poster" style="height:340px;background:linear-gradient(135deg,${lista.cor || '#5a1a2b'}22,${lista.cor || '#5a1a2b'}44);display:flex;align-items:center;justify-content:center;font-size:3.5rem;color:${lista.cor || '#c9a227'}">📋</div>
          <div class="card-info">
            <div class="card-titulo">${this.escape(lista.nome)}</div>
            <div class="notas">${filmes.length} filme${filmes.length !== 1 ? 's' : ''}</div>
          </div>
          <div class="card-acoes">
            <button class="btn-icon" onclick="app.verLista('${lista.id}')">abrir</button>
            <button class="btn-icon" onclick="app.editarLista('${lista.id}')">✎</button>
            <button class="btn-icon" style="color:#e84343" onclick="app.excluirLista('${lista.id}')">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  },
  novaLista() {
    const nome = prompt('Nome da nova lista:');
    if (!nome) return;
    const lista = { id: 'lista-' + Date.now(), nome, cor: '#c9a227' };
    this.dados.listas.push(lista);
    this.salvar();
    this.renderListas();
    this.preencherListasSelect();
    this.toast('Lista criada');
  },
  editarLista(id) {
    const lista = this.dados.listas.find(l => l.id === id);
    if (!lista) return;
    const novo = prompt('Novo nome:', lista.nome);
    if (novo) {
      lista.nome = novo;
      this.salvar();
      this.renderListas();
      this.preencherListasSelect();
      this.toast('Lista atualizada');
    }
  },
  excluirLista(id) {
    if (!confirm('Excluir esta lista? Os filmes continuam na coleção.')) return;
    this.dados.listas = this.dados.listas.filter(l => l.id !== id);
    this.dados.filmes.forEach(f => { if (f.listas) f.listas = f.listas.filter(lid => lid !== id); });
    this.salvar();
    this.renderListas();
    this.renderColecao();
    this.preencherListasSelect();
    this.toast('Lista excluída');
  },
  verLista(id) {
    const lista = this.dados.listas.find(l => l.id === id);
    const filmes = this.dados.filmes.filter(f => (f.listas || []).includes(id));
    const grid = document.getElementById('gridListas');
    grid.innerHTML = `
      <div style="grid-column:1/-1;display:flex;align-items:center;gap:12px;margin-bottom:16px">
        <button class="btn-icon" onclick="app.renderListas()">↩</button>
        <h2 style="font-size:1.6rem">${this.escape(lista.nome)}</h2>
      </div>
      <div id="gridListaInterna"></div>
    `;
    this.renderGrid(filmes, document.getElementById('gridListaInterna'));
  },

  renderEstatisticas() {
    const filmes = this.dados.filmes;
    const total = filmes.length;
    const assistidos = filmes.filter(f => f.assistido).length;
    const favoritos = filmes.filter(f => f.favorito).length;
    const desejo = filmes.filter(f => f.desejo).length;
    const comNota = filmes.filter(f => f.nota);
    const media = comNota.length ? (comNota.reduce((s, f) => s + f.nota, 0) / comNota.length).toFixed(1) : '—';
    const porGenero = {};
    filmes.forEach(f => { const g = f.genero || 'Não definido'; porGenero[g] = (porGenero[g] || 0) + 1; });
    document.getElementById('statsGrid').innerHTML = `
      <div class="stat-card"><div class="numero">${total}</div><div class="rotulo">filmes na coleção</div></div>
      <div class="stat-card"><div class="numero">${assistidos}</div><div class="rotulo">assistidos</div></div>
      <div class="stat-card"><div class="numero">${favoritos}</div><div class="rotulo">favoritos</div></div>
      <div class="stat-card"><div class="numero">${desejo}</div><div class="rotulo">quero assistir</div></div>
      <div class="stat-card"><div class="numero">${media}</div><div class="rotulo">média de estrelas</div></div>
    `;
    const barras = Object.entries(porGenero).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const max = Math.max(...barras.map(([, v]) => v), 1);
    document.getElementById('graficoAvaliacoes').innerHTML = barras.map(([nome, qtd]) => `
      <div class="barra">
        <div class="nome">${this.escape(nome)}</div>
        <div class="barra-track"><div class="barra-fill" style="width:${(qtd / max) * 100}%"></div></div>
        <div class="valor">${qtd}</div>
      </div>
    `).join('');
  },

  renderPerfil() {
    const p = this.dados.perfil;
    document.getElementById('nomePerfil').textContent = p.nome || 'Cineasta';
    document.getElementById('bioPerfil').textContent = p.bio || '';
    document.getElementById('inputNomePerfil').value = p.nome || '';
    document.getElementById('inputBioPerfil').value = p.bio || '';
  },
  salvarPerfil() {
    this.dados.perfil.nome = document.getElementById('inputNomePerfil').value.trim() || 'Cineasta';
    this.dados.perfil.bio = document.getElementById('inputBioPerfil').value.trim() || '';
    this.salvar();
    this.renderPerfil();
    this.toast('Perfil salvo');
  },
  toggleTema(el) {
    el.classList.toggle('ativo');
  },

  abrirForm(id) {
    const form = document.getElementById('formFilme');
    form.reset();
    document.getElementById('idFilme').value = '';
    document.getElementById('tituloForm').textContent = 'Adicionar filme';
    document.getElementById('btnSalvarFilme').textContent = 'Salvar filme';
    document.getElementById('btnExcluirFilme').style.display = 'none';
    document.getElementById('notaEstrela').textContent = 'Sem avaliação';
    document.getElementById('avaliacaoForm').querySelectorAll('.star').forEach(s => s.classList.remove('ativo'));
    this.preencherListasSelect();
    document.getElementById('overlayForm').classList.add('aberto');
    if (!id) return;
    const f = this.dados.filmes.find(x => x.id === id);
    if (!f) return;
    document.getElementById('idFilme').value = f.id;
    document.getElementById('tituloForm').textContent = 'Editar filme';
    document.getElementById('btnSalvarFilme').textContent = 'Salvar alterações';
    document.getElementById('btnExcluirFilme').style.display = 'inline-block';
    document.getElementById('inpTitulo').value = f.titulo || '';
    document.getElementById('inpDiretor').value = f.diretor || '';
    document.getElementById('inpAno').value = f.ano || '';
    document.getElementById('inpGenero').value = f.genero || '';
    document.getElementById('inpPoster').value = f.poster || '';
    document.getElementById('inpSinopse').value = f.sinopse || '';
    document.getElementById('inpResenha').value = f.resenha || '';
    document.getElementById('chkFavorito').checked = !!f.favorito;
    document.getElementById('chkAssistido').checked = !!f.assistido;
    document.getElementById('chkDesejo').checked = !!f.desejo;
    const nota = f.nota || 0;
    document.getElementById('notaEstrela').textContent = nota ? nota + ' estrelas' : 'Sem avaliação';
    document.getElementById('avaliacaoForm').querySelectorAll('.star').forEach(s => {
      if (parseInt(s.dataset.valor) <= nota) s.classList.add('ativo');
    });
    const select = document.getElementById('inpLista');
    Array.from(select.options).forEach(o => o.selected = (f.listas || []).includes(o.value));
  },
  fecharForm() {
    document.getElementById('overlayForm').classList.remove('aberto');
  },
  setEstrela(el, valor) {
    const container = document.getElementById('avaliacaoForm');
    container.querySelectorAll('.star').forEach(s => {
      s.classList.toggle('ativo', parseInt(s.dataset.valor) <= valor);
    });
    document.getElementById('notaEstrela').textContent = valor + ' estrelas';
    container.dataset.nota = valor;
  },
  salvarFilme(e) {
    e.preventDefault();
    const id = document.getElementById('idFilme').value;
    const notaEl = document.getElementById('avaliacaoForm');
    const nota = parseInt(notaEl.dataset.nota || 0) || undefined;
    const select = document.getElementById('inpLista');
    const listas = Array.from(select.selectedOptions).map(o => o.value);
    const filme = {
      id: id || 'filme-' + Date.now(),
      titulo: document.getElementById('inpTitulo').value.trim(),
      diretor: document.getElementById('inpDiretor').value.trim(),
      ano: document.getElementById('inpAno').value.trim() ? parseInt(document.getElementById('inpAno').value) : undefined,
      genero: document.getElementById('inpGenero').value.trim(),
      poster: document.getElementById('inpPoster').value.trim(),
      sinopse: document.getElementById('inpSinopse').value.trim(),
      nota,
      favorito: document.getElementById('chkFavorito').checked,
      assistido: document.getElementById('chkAssistido').checked,
      desejo: document.getElementById('chkDesejo').checked,
      resenha: document.getElementById('inpResenha').value.trim(),
      listas,
    };
    if (!filme.titulo) { this.toast('Título é obrigatório'); return; }
    const idx = this.dados.filmes.findIndex(f => f.id === filme.id);
    if (idx >= 0) this.dados.filmes[idx] = filme;
    else this.dados.filmes.unshift(filme);
    this.salvar();
    this.fecharForm();
    this.renderRapido();
    this.renderColecao();
    this.renderDiario();
    this.renderEstatisticas();
    this.toast(id ? 'Filme atualizado' : 'Filme adicionado');
  },
  excluirFilme(id) {
    const filme = this.dados.filmes.find(f => f.id === id);
    if (!filme) return;
    if (!confirm(`Excluir "${filme.titulo}"? Esta ação não pode ser desfeita.`)) return;
    this.dados.filmes = this.dados.filmes.filter(f => f.id !== id);
    this.salvar();
    this.renderRapido();
    this.renderColecao();
    this.renderDiario();
    this.renderListas();
    this.renderEstatisticas();
    this.toast('Filme excluído');
  },
  toggleProp(id, prop) {
    const f = this.dados.filmes.find(x => x.id === id);
    if (!f) return;
    f[prop] = !f[prop];
    this.salvar();
    this.renderColecao();
    this.renderDiario();
    this.renderEstatisticas();
    this.renderRapido();
  },

  abrirDetalhe(id) {
    const f = this.dados.filmes.find(x => x.id === id);
    if (!f) return;
    const listasSelecionadas = (f.listas || []).map(lid => {
      const l = this.dados.listas.find(x => x.id === lid);
      return l ? l.nome : lid;
    }).join(', ');
    const estrelas = this.estrelaHTML(f.nota || 0);
    document.getElementById('modalDetalhe').innerHTML = `
      <div class="detalhe-grid">
        <div class="detalhe-poster">
          <img src="${this.poster(f)}" alt="${this.escape(f.titulo)}" onerror="this.style.display='none';this.parentElement.querySelector('.fallback').style.display='grid'">
          <div class="fallback" style="display:none;width:100%;height:100%;background:#141414;display:grid;place-items:center;color:#666;font-size:3.5rem">🎬</div>
          <div class="tag" style="bottom:20px;left:20px">${f.ano || ''}</div>
        </div>
        <div class="detalhe-info">
          <div class="detalhe-header">
            <div class="detalhe-titulo">${this.escape(f.titulo)}</div>
            <div class="nota-big">${estrelas}</div>
          </div>
          <div class="detalhe-meta">
            ${f.diretor ? `<span>🎬 ${this.escape(f.diretor)}</span>` : ''}
            ${f.ano ? `<span>📅 ${f.ano}</span>` : ''}
            ${f.genero ? `<span>🏷️ ${this.escape(f.genero)}</span>` : ''}
          </div>
          <div class="linha-acao">
            <button class="btn-modal primario ${f.assistido ? 'secondario' : ''}" onclick="app.toggleProp('${f.id}','assistido')">
              ${f.assistido ? 'Desmarcar como assistido' : 'Marcar como assistido ✓'}
            </button>
            <button class="btn-modal primario ${f.favorito ? 'secondario' : ''}" onclick="app.toggleProp('${f.id}','favorito')">
              ${f.favorito ? 'Remover dos favoritos ♥️' : 'Favoritar ♥️'}
            </button>
            <button class="btn-modal primario ${f.desejo ? 'secondario' : ''}" onclick="app.toggleProp('${f.id}','desejo')">
              ${f.desejo ? 'Remover da lista de desejos ⌚' : 'Quero assistir ⌚'}
            </button>
            <button class="btn-modal secundario" onclick="app.abrirForm('${f.id}')">Editar informações ✎</button>
          </div>
          <div class="detalhe-lista">
            <div class="titulo-lista">Listas</div>
            <div class="chips">${listasSelecionadas ? listasSelecionadas.split(',').map(n => `<div class="chip">${this.escape(n.trim())}</div>`).join('') : '<span style="color:#666;font-size:0.85rem">Nenhuma lista</span>'}</div>
          </div>
          ${f.sinopse ? `<div class="detalhe-sinopse">${this.escape(f.sinopse)}</div>` : ''}
          ${f.resenha ? `<div style="margin-top:22px"><div class="titulo-lista" style="margin-bottom:12px">Minha resenha</div><div class="detalhe-sinopse" style="background:#141414;padding:20px;border-radius:16px;border:1px solid var(--borda)">${this.escape(f.resenha)}</div></div>` : ''}
        </div>
      </div>
    `;
    document.getElementById('overlayDetalhe').classList.add('aberto');
  },
  fecharDetalhe() {
    document.getElementById('overlayDetalhe').classList.remove('aberto');
  },

  preencherListasSelect() {
    const select = document.getElementById('inpLista');
    select.innerHTML = this.dados.listas.map(l => `<option value="${l.id}">${this.escape(l.nome)}</option>`).join('');
  },
  poster(f) {
    return f.poster || 'https://via.placeholder.com/300x450/141414/5a1a2b?text=Sem+p%C3%B4ster';
  },
  estrelaHTML(nota) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += `<span class="star ${i <= nota ? 'ativo' : ''}">☆</span>`;
    }
    return `<div class="avaliacao" style="pointer-events:none">${html}</div>`;
  },
  escape(t) {
    return String(t || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  toast(msg) {
    const t = document.getElementById('toast');
    document.getElementById('toastMsg').textContent = msg;
    t.classList.add('mostrar');
    setTimeout(() => t.classList.remove('mostrar'), 2400);
  },
};

window.addEventListener('DOMContentLoaded', () => app.init());

document.getElementById('overlayForm').addEventListener('click', e => { if (e.target.id === 'overlayForm') app.fecharForm(); });
document.getElementById('overlayDetalhe').addEventListener('click', e => { if (e.target.id === 'overlayDetalhe') app.fecharDetalhe(); });
document.getElementById('overlayBusca').addEventListener('click', e => { if (e.target.id === 'overlayBusca') app.fecharBusca(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    app.fecharForm();
    app.fecharDetalhe();
    app.fecharBusca();
  }
});
