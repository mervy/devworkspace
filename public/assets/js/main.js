/* ============================================================
   DevWorkspace — main.js
   ============================================================ */

// ── Modal de detalhes ──────────────────────────────────────
const DEVICON_MAP = {
  'php':        'devicon-php-plain',
  'javascript': 'devicon-javascript-plain',
  'python':     'devicon-python-plain',
  'rust':       'devicon-rust-plain',
  'go':         'devicon-go-plain',
  'node':       'devicon-nodejs-plain',
  'react':      'devicon-react-original',
  'static':     null,
  'typescript': 'devicon-typescript-plain',
  'vue':        'devicon-vuejs-original',
  'laravel':    'devicon-laravel-plain',
  'angular':    'devicon-angularjs-plain',
};

function openModal(data) {
  const overlay = document.getElementById('projectModal');
  if (!overlay) return;

  // Ícone
  const iconEl = document.getElementById('modal-icon');
  const deviconClass = DEVICON_MAP[data.catSlug];
  if (deviconClass) {
    iconEl.innerHTML = `<i class="${deviconClass} colored" style="font-size:2rem;"></i>`;
  } else {
    iconEl.innerHTML = `<i class="fa-regular fa-folder-open" style="font-size:2rem;color:var(--amber);"></i>`;
  }

  // Nome e path
  document.getElementById('modal-name').textContent = data.name;
  document.getElementById('modal-path').textContent = data.path || '';

  // Resumo
  const summaryEl = document.getElementById('modal-summary');
  if (data.summary) {
    summaryEl.textContent = data.summary;
    summaryEl.style.display = '';
  } else {
    summaryEl.style.display = 'none';
  }

  // Meta
  const metaEl = document.getElementById('modal-meta');
  const metaItems = [];

  if (data.userStatus) {
    const statusLabels = { 'ativo': 'Ativo', 'pausado': 'Pausado', 'concluído': 'Concluído', 'arquivado': 'Arquivado' };
    metaItems.push({ label: 'Status', value: statusLabels[data.userStatus] || data.userStatus });
  }
  if (data.branch) {
    metaItems.push({ label: 'Branch', value: data.branch, color: 'var(--green)' });
  }
  if (data.lastCommitDate) {
    metaItems.push({ label: 'Último commit', value: data.lastCommitDate });
  }
  if (data.lastCommitAuthor) {
    metaItems.push({ label: 'Autor', value: data.lastCommitAuthor });
  }
  if (data.lastCommitMessage) {
    metaItems.push({ label: 'Mensagem', value: data.lastCommitMessage });
  }

  metaEl.innerHTML = metaItems.map(item => `
    <div class="modal-meta-item">
      <div class="modal-meta-label">${item.label}</div>
      <div class="modal-meta-value" style="${item.color ? `color:${item.color};` : ''}">${item.value}</div>
    </div>
  `).join('');

  // Ações
  const actionsEl = document.getElementById('modal-actions');
  actionsEl.innerHTML = `
    <a href="${data.detailUrl}" class="btn btn-primary">
      <i class="fa-solid fa-arrow-right"></i> Ver detalhes
    </a>
    <a href="vscode://file/${data.fullPath}" class="btn btn-vscode">
      <i class="fa-solid fa-arrow-up-right-from-square"></i> Abrir no VSCode
    </a>
  `;

  overlay.classList.add('active');
}

function closeModal() {
  const overlay = document.getElementById('projectModal');
  if (overlay) overlay.classList.remove('active');
}

// Fecha modal clicando no overlay
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) closeModal();
});

// Fecha modal com ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// ── Filtros e busca (category page) ───────────────────────
const filterBtns  = document.querySelectorAll('[data-filter]');
const sortBtns    = document.querySelectorAll('[data-sort]');
const searchInput = document.querySelector('[data-search]');
const cards       = document.querySelectorAll('[data-project-card]');
const groupSections = document.querySelectorAll('[data-group-section]');
const noResults   = document.getElementById('no-results');

if (filterBtns.length || searchInput) {
  let activeFilter = 'all';
  let activeSort   = 'commit';
  let searchQuery  = '';

  function applyFilters() {
    let visibleCount = 0;

    cards.forEach(card => {
      const status = card.dataset.status || '';
      const name   = card.dataset.name  || '';
      const matchFilter = activeFilter === 'all' || status === activeFilter;
      const matchSearch = !searchQuery || name.includes(searchQuery);
      const show = matchFilter && matchSearch;
      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });

    // Oculta grupos cujos cards estão todos escondidos
    groupSections.forEach(section => {
      const sectionCards = section.querySelectorAll('[data-project-card]');
      const hasVisible   = [...sectionCards].some(c => c.style.display !== 'none');
      section.style.display = hasVisible ? '' : 'none';
    });

    if (noResults) noResults.style.display = visibleCount === 0 ? '' : 'none';
  }

  filterBtns.forEach(btn => {
    if (!btn.dataset.filter) return;
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => { if (b.dataset.filter) b.classList.remove('active'); });
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value.toLowerCase().trim();
      applyFilters();
    });
  }
}

// ── Formulário de edição do projeto (project.njk) ─────────
const projectForm = document.getElementById('form-project');
if (projectForm) {
  projectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id   = projectForm.dataset.id;
    const data = Object.fromEntries(new FormData(projectForm));

    try {
      const res = await fetch(`/admin/projects/${id}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      });
      if (res.ok) {
        const feedback = document.getElementById('save-feedback');
        if (feedback) {
          feedback.style.display = 'inline';
          setTimeout(() => { feedback.style.display = 'none'; }, 2500);
        }
      }
    } catch (err) {
      console.error('[main] Erro ao salvar projeto:', err);
    }
  });
}

// ── Delete de card (admin/cards.njk) ──────────────────────
document.querySelectorAll('[data-delete-card]').forEach(btn => {
  btn.addEventListener('click', async () => {
    if (!confirm('Remover este card permanentemente?')) return;
    const id = btn.dataset.deleteCard;
    try {
      const res = await fetch(`/admin/cards/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const row = btn.closest('[data-card-row]');
        if (row) row.remove();
      }
    } catch (err) {
      console.error('[main] Erro ao remover card:', err);
    }
  });
});
