// Formulário de edição do projeto — PUT via fetch
const projectForm = document.getElementById('form-project');
if (projectForm) {
  projectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = projectForm.dataset.id;
    const data = Object.fromEntries(new FormData(projectForm));

    try {
      const res = await fetch(`/admin/projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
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

// Botões de delete de card — DELETE via fetch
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
