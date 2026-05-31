// ── Estado ──────────────────────────────────────────────────────────────
let board = [];

const PRESET_COLORS = [
    '#6366f1','#3b82f6','#06b6d4','#10b981',
    '#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316',
];

// ── API helper ───────────────────────────────────────────────────────────
async function api(action, data = {}) {
    const form = new FormData();
    form.append('action', action);
    for (const [k, v] of Object.entries(data)) form.append(k, v);
    const res = await fetch('api.php', { method: 'POST', body: form });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Erro desconhecido');
    return json;
}

// ── Toast ────────────────────────────────────────────────────────────────
function toast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    document.getElementById('toast-container').appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

// ── Carregar quadro ──────────────────────────────────────────────────────
async function loadBoard() {
    try {
        const res = await api('get_board');
        board = res.data;
        renderBoard();
    } catch (e) {
        toast('Erro ao carregar: ' + e.message, 'error');
    }
}

// ── Renderizar ───────────────────────────────────────────────────────────
function renderBoard() {
    const el = document.getElementById('board');
    el.innerHTML = '';
    board.forEach(col => el.appendChild(buildColumn(col)));
    initSortables();
}

function buildColumn(col) {
    const div = document.createElement('div');
    div.className = 'column';
    div.id = `col-${col.id}`;
    div.dataset.colId = col.id;

    const lucroCol = col.cards.reduce((s, c) =>
        s + parseFloat(c.valor||0) - parseFloat(c.custo||0) - parseFloat(c.comissao||0), 0);
    const temFinCol = col.cards.some(c => c.valor || c.custo || c.comissao);

    div.innerHTML = `
        <div class="col-header">
            <div class="col-title-wrap">
                <div class="col-dot" style="background:${col.cor}"></div>
                <span class="col-name" title="${esc(col.nome)}">${esc(col.nome)}</span>
            </div>
            <div class="col-actions">
                <button class="btn-icon" title="Editar coluna" onclick="openEditColuna(${col.id})">✏️</button>
                <button class="btn-icon" title="Excluir coluna" onclick="confirmDeleteColuna(${col.id}, '${esc(col.nome)}')">🗑️</button>
            </div>
        </div>
        ${temFinCol ? `<div class="col-lucro ${lucroCol >= 0 ? 'positivo' : 'negativo'}">
            Lucro: <strong>${brl(lucroCol)}</strong>
        </div>` : ''}
        <div class="cards" id="cards-${col.id}" data-col-id="${col.id}"></div>
        <button class="btn-add-card" onclick="openAddCard(${col.id})">+ Adicionar card</button>
    `;

    const cardsEl = div.querySelector('.cards');
    col.cards.forEach(c => cardsEl.appendChild(buildCard(c)));
    updateEmptyState(cardsEl);

    return div;
}

function buildCard(c) {
    const div = document.createElement('div');
    div.className = 'card';
    div.id = `card-${c.id}`;
    div.dataset.cardId = c.id;

    const valor         = parseFloat(c.valor          || 0);
    const valorCobrado  = parseFloat(c.valor_cobrado  || 0);
    const custo         = parseFloat(c.custo          || 0);
    const valorComissao = parseFloat(c.valor_comissao || 0);
    const comissao      = parseFloat(c.comissao       || 0);
    const lucro         = valor - custo - comissao;
    const temFinanceiro = valor || valorCobrado || custo || valorComissao || comissao;
    const restando      = valorCobrado - valor;
    const restComissao  = valorComissao - comissao;

    div.innerHTML = `
        <div class="card-header">
            <div class="card-title">${esc(c.titulo)}</div>
            <button class="btn-icon card-menu-btn" title="Editar" onclick="openEditCard(${c.id})">✏️</button>
        </div>
        ${c.descricao ? `<div class="card-desc">${esc(c.descricao)}</div>` : ''}
        ${temFinanceiro ? `
        <div class="card-financeiro">
            <span class="fin-lucro ${lucro >= 0 ? 'positivo' : 'negativo'}">
                ${lucro >= 0 ? '▲' : '▼'} ${brl(Math.abs(lucro))}
            </span>
        </div>` : ''}
    `;

    return div;
}

function buildAddColumnBtn() {
    const btn = document.createElement('button');
    btn.className = 'btn-add-column';
    btn.innerHTML = '＋ Nova coluna';
    btn.onclick = openAddColuna;
    return btn;
}

// ── SortableJS ───────────────────────────────────────────────────────────
function initSortables() {
    // ── Arrastar colunas no board ────────────────────────────────────
    new Sortable(document.getElementById('board'), {
        animation: 250,
        handle: '.col-header',        // segura pelo cabeçalho pra arrastar
        draggable: '.column',         // só colunas são arrastáveis (não o botão +)
        ghostClass: 'col-ghost',
        chosenClass: 'col-chosen',
        dragClass: 'col-drag',

        onEnd: async (evt) => {
            const cols   = [...document.querySelectorAll('.column')];
            const ordens = cols.map((c, i) => ({ id: c.dataset.colId, ordem: i }));
            try {
                await api('reorder_colunas', { ordens: JSON.stringify(ordens) });
                // Atualiza o board em memória sem recarregar tudo
                board = board.sort((a, b) => {
                    const ia = ordens.findIndex(o => o.id == a.id);
                    const ib = ordens.findIndex(o => o.id == b.id);
                    return ia - ib;
                });
            } catch (err) {
                toast('Erro ao reordenar: ' + err.message, 'error');
                await loadBoard();
            }
        },
    });

    // ── Arrastar cards entre colunas ─────────────────────────────────
    document.querySelectorAll('.cards').forEach(cardsEl => {
        new Sortable(cardsEl, {
            group: 'kanban',
            animation: 250,
            ghostClass: 'card-ghost',
            chosenClass: 'card-chosen',
            dragClass: 'card-drag',
            emptyInsertThreshold: 50,

            onStart: () => {
                document.querySelectorAll('.cards-empty').forEach(e => e.style.display = 'none');
            },

            onEnd: async (evt) => {
                const newColId = evt.to.dataset.colId;
                const oldColId = evt.from.dataset.colId;

                const destOrdens = [...evt.to.querySelectorAll('.card')].map((c, i) => ({
                    id: c.dataset.cardId, coluna_id: newColId, ordem: i,
                }));

                try {
                    await api('reorder_cards', { ordens: JSON.stringify(destOrdens) });

                    if (oldColId !== newColId) {
                        const srcOrdens = [...evt.from.querySelectorAll('.card')].map((c, i) => ({
                            id: c.dataset.cardId, coluna_id: oldColId, ordem: i,
                        }));
                        if (srcOrdens.length > 0) {
                            await api('reorder_cards', { ordens: JSON.stringify(srcOrdens) });
                        }
                    }
                } catch (err) {
                    toast('Erro ao mover: ' + err.message, 'error');
                    await loadBoard();
                    return;
                }

                updateEmptyState(evt.to);
                updateEmptyState(evt.from);
                updateColCount(evt.to.closest('.column'));
                updateColCount(evt.from.closest('.column'));
            },
        });
    });
}

function updateEmptyState(cardsEl) {
    const hasCards = cardsEl.querySelectorAll('.card').length > 0;
    let empty = cardsEl.querySelector('.cards-empty');
    if (hasCards) {
        empty?.remove();
    } else if (!empty) {
        empty = document.createElement('div');
        empty.className = 'cards-empty';
        empty.textContent = 'Nenhum card aqui';
        cardsEl.appendChild(empty);
    } else {
        empty.style.display = '';
    }
}

function updateColCount(colEl) {
    if (!colEl) return;
    const count = colEl.querySelectorAll('.card').length;
    const span = colEl.querySelector('.col-count');
    if (span) span.textContent = count;
}

// ── Modal base ───────────────────────────────────────────────────────────
function openModal(html) {
    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modal-overlay';
    overlay.innerHTML = `<div class="modal">${html}</div>`;
    let mousedownTarget = null;
    overlay.addEventListener('mousedown', e => { mousedownTarget = e.target; });
    overlay.addEventListener('mouseup',   e => {
        if (e.target === overlay && mousedownTarget === overlay) closeModal();
        mousedownTarget = null;
    });
    document.body.appendChild(overlay);
    setTimeout(() => overlay.querySelector('input, textarea')?.focus(), 50);
}

function closeModal() {
    document.getElementById('modal-overlay')?.remove();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ── Modal: Colunas ───────────────────────────────────────────────────────
function openAddColuna() {
    openModal(`
        <div class="modal-header">
            <h2>Nova Coluna</h2>
            <button class="btn-icon" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>Nome</label>
                <input type="text" id="col-nome" placeholder="Ex: Em Revisão" maxlength="100"
                       onkeydown="if(event.key==='Enter') salvarColuna()">
            </div>
            <div class="form-group">
                <label>Cor</label>
                <div class="form-color-row">
                    <input type="color" id="col-cor" value="#6366f1">
                    <div class="color-presets">${buildColorPresets('#6366f1', 'col-cor')}</div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="salvarColuna()">Criar</button>
        </div>
    `);
}

function openEditColuna(colId) {
    const col = board.find(c => c.id == colId);
    if (!col) return;
    openModal(`
        <div class="modal-header">
            <h2>Editar Coluna</h2>
            <button class="btn-icon" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>Nome</label>
                <input type="text" id="col-nome" value="${esc(col.nome)}" maxlength="100"
                       onkeydown="if(event.key==='Enter') salvarColuna(${col.id})">
            </div>
            <div class="form-group">
                <label>Cor</label>
                <div class="form-color-row">
                    <input type="color" id="col-cor" value="${col.cor}">
                    <div class="color-presets">${buildColorPresets(col.cor, 'col-cor')}</div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="salvarColuna(${col.id})">Salvar</button>
        </div>
    `);
}

function buildColorPresets(current, inputId) {
    return PRESET_COLORS.map(c => `
        <div class="color-preset ${c === current ? 'active' : ''}"
             style="background:${c}" title="${c}"
             onclick="document.getElementById('${inputId}').value='${c}';
                      document.querySelectorAll('.color-preset').forEach(p=>p.classList.remove('active'));
                      this.classList.add('active')">
        </div>
    `).join('');
}

async function salvarColuna(id = null) {
    const nome = document.getElementById('col-nome').value.trim();
    const cor  = document.getElementById('col-cor').value;
    if (!nome) { toast('Informe o nome da coluna', 'error'); return; }
    try {
        await api(id ? 'update_coluna' : 'add_coluna', { id, nome, cor });
        toast(id ? 'Coluna atualizada!' : 'Coluna criada!');
        closeModal();
        await loadBoard();
    } catch (e) {
        toast(e.message, 'error');
    }
}

function confirmDeleteColuna(id, nome) {
    const col = board.find(c => c.id == id);
    const qtd = col?.cards?.length ?? 0;
    openModal(`
        <div class="modal-header">
            <h2>Excluir Coluna</h2>
            <button class="btn-icon" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
            <p>Quer excluir <strong>${esc(nome)}</strong>?</p>
            ${qtd > 0 ? `<p style="color:#ef4444;margin-top:8px;font-size:.85rem">⚠️ ${qtd} card${qtd > 1 ? 's' : ''} será${qtd > 1 ? 'ão' : ''} apagado${qtd > 1 ? 's' : ''} junto.</p>` : ''}
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-danger" onclick="deleteColuna(${id})">Excluir</button>
        </div>
    `);
}

async function deleteColuna(id) {
    try {
        await api('delete_coluna', { id });
        toast('Coluna excluída');
        closeModal();
        await loadBoard();
    } catch (e) {
        toast(e.message, 'error');
    }
}

// ── Modal: Cards ─────────────────────────────────────────────────────────
function camposFinanceiros(c = {}) {
    return `
        <div class="form-divider">Financeiro <span>(opcional)</span></div>
        <div class="form-row2">
            <div class="form-group">
                <label>Valor cobrado (R$)</label>
                <input type="number" id="c-valor-cobrado" value="${c.valor_cobrado || ''}" placeholder="0,00" min="0" step="0.01">
            </div>
            <div class="form-group">
                <label>Pagou (R$)</label>
                <input type="number" id="c-valor" value="${c.valor || ''}" placeholder="0,00" min="0" step="0.01">
            </div>
            <div class="form-group">
                <label>Custo (R$)</label>
                <input type="number" id="c-custo" value="${c.custo || ''}" placeholder="0,00" min="0" step="0.01">
            </div>
            <div class="form-group">
                <label>Valor comissão (R$)</label>
                <input type="number" id="c-valor-comissao" value="${c.valor_comissao || ''}" placeholder="0,00" min="0" step="0.01">
            </div>
            <div class="form-group">
                <label>Valor pago comissão (R$)</label>
                <input type="number" id="c-comissao" value="${c.comissao || ''}" placeholder="0,00" min="0" step="0.01">
            </div>
        </div>
        <div class="lucro-preview">
            Lucro: <strong id="lucro-calc">${brl(calcLucro(c))}</strong>
        </div>
    `;
}

function calcLucro(c) {
    return (parseFloat(c.valor||0)) - (parseFloat(c.custo||0)) - (parseFloat(c.comissao||0));
}

function attachLucroListeners() {
    ['c-valor','c-valor-cobrado','c-custo','c-comissao'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', () => {
            const v  = parseFloat(document.getElementById('c-valor')?.value || 0);
            const cu = parseFloat(document.getElementById('c-custo')?.value || 0);
            const co = parseFloat(document.getElementById('c-comissao')?.value || 0);
            const el = document.getElementById('lucro-calc');
            if (el) {
                const lucro = v - cu - co;
                el.textContent = brl(lucro);
                el.style.color = lucro >= 0 ? '#16a34a' : '#ef4444';
            }
        });
    });
}

function openAddCard(colId) {
    openModal(`
        <div class="modal-header">
            <h2>Novo Card</h2>
            <button class="btn-icon" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>Título * <span style="font-weight:400;opacity:.6">— Shift+Enter pra nova linha</span></label>
                <textarea id="c-titulo" placeholder="Nome do card" rows="2"
                          onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();salvarCard(null,${colId})}"></textarea>
            </div>
            <div class="form-group">
                <label>Descrição <span style="font-weight:400;opacity:.6">(opcional)</span></label>
                <textarea id="c-desc" placeholder="Detalhes, anotações…" rows="2"></textarea>
            </div>
            ${camposFinanceiros()}
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="salvarCard(null, ${colId})">Criar</button>
        </div>
    `);
    attachLucroListeners();
}

function openEditCard(cardId) {
    let card = null;
    for (const col of board) {
        card = col.cards.find(c => c.id == cardId);
        if (card) break;
    }
    if (!card) return;

    openModal(`
        <div class="modal-header">
            <h2>Editar Card</h2>
            <button class="btn-icon" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>Título * <span style="font-weight:400;opacity:.6">— Shift+Enter pra nova linha</span></label>
                <textarea id="c-titulo" rows="2">${esc(card.titulo)}</textarea>
            </div>
            <div class="form-group">
                <label>Descrição <span style="font-weight:400;opacity:.6">(opcional)</span></label>
                <textarea id="c-desc" rows="2">${esc(card.descricao || '')}</textarea>
            </div>
            ${camposFinanceiros(card)}
        </div>
        <div class="modal-footer">
            <button class="btn btn-danger" style="margin-right:auto" onclick="confirmDeleteCard(${cardId})">Excluir</button>
            <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="salvarCard(${cardId}, null)">Salvar</button>
        </div>
    `);
    attachLucroListeners();
}

async function salvarCard(id, colId) {
    const titulo = document.getElementById('c-titulo').value.trim();
    if (!titulo) { toast('Informe o título do card', 'error'); return; }
    const descricao = document.getElementById('c-desc').value.trim();
    const valor         = document.getElementById('c-valor')?.value         || '0';
    const valor_cobrado  = document.getElementById('c-valor-cobrado')?.value  || '0';
    const custo          = document.getElementById('c-custo')?.value          || '0';
    const valor_comissao = document.getElementById('c-valor-comissao')?.value || '0';
    const comissao       = document.getElementById('c-comissao')?.value       || '0';
    try {
        await api(id ? 'update_card' : 'add_card', { id, coluna_id: colId, titulo, descricao, valor, valor_cobrado, custo, valor_comissao, comissao });
        toast(id ? 'Card atualizado!' : 'Card criado!');
        closeModal();
        await loadBoard();
    } catch (e) {
        toast(e.message, 'error');
    }
}

function confirmDeleteCard(id) {
    openModal(`
        <div class="modal-header">
            <h2>Excluir Card</h2>
            <button class="btn-icon" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
            <p>Tem certeza que quer excluir este card?</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-danger" onclick="deleteCard(${id})">Excluir</button>
        </div>
    `);
}

async function deleteCard(id) {
    try {
        await api('delete_card', { id });
        toast('Card excluído');
        closeModal();
        await loadBoard();
    } catch (e) {
        toast(e.message, 'error');
    }
}

// ── Helpers ──────────────────────────────────────────────────────────────
function brl(v) {
    return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function esc(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ── Init ─────────────────────────────────────────────────────────────────
loadBoard();
