document.addEventListener('DOMContentLoaded', async () => {
  const box = document.getElementById('rental-equipment');
  const choices = document.getElementById('rental-choices');
  const status = document.getElementById('rental-live-status');
  const form = document.getElementById('rental-form');
  const startDate = document.getElementById('rental-start');
  const endDate = document.getElementById('rental-end');
  let equipment = [];
  let refreshing = false;

  const readSelections = () => {
    const selections = new Map();
    choices.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
      const quantity = choices.querySelector(`[data-qty="${checkbox.value}"]`);
      selections.set(checkbox.value, {
        checked: checkbox.checked,
        quantity: quantity ? quantity.value : '1'
      });
    });
    return selections;
  };

  const renderEquipment = previousSelections => {
    box.innerHTML = equipment.length
      ? equipment.map(item => `<article class="panel">
          <h3>${SM.escape(item.name)}</h3>
          <p>${SM.escape(item.description || 'Contact us for equipment details.')}</p>
          <p><strong>${SM.money(item.daily_rate_ugx)}</strong> / day</p>
          <p class="form-note">${Number(item.quantity_available) > 0 ? `Listed quantity: ${Number(item.quantity_available)}` : 'Currently unavailable'}</p>
        </article>`).join('')
      : '<div class="empty-state">No active rental equipment is available right now. Please check back soon or contact our team.</div>';

    choices.innerHTML = equipment.length
      ? equipment.map(item => {
          const id = String(item.id);
          const available = Math.max(0, Number(item.quantity_available) || 0);
          const previous = previousSelections.get(id);
          const previousQuantity = Math.max(1, Number(previous && previous.quantity) || 1);
          const quantity = Math.min(previousQuantity, Math.max(1, available));
          const disabled = available === 0;
          return `<label style="display:flex;gap:10px;align-items:center;padding:8px 0">
            <input type="checkbox" name="equipment_${SM.escape(id)}" value="${SM.escape(id)}" ${previous && previous.checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
            <span>${SM.escape(item.name)} <small class="muted">(listed: ${available})</small></span>
            <input style="width:80px;margin-left:auto" aria-label="Quantity for ${SM.escape(item.name)}" type="number" min="1" max="${Math.max(1, available)}" value="${quantity}" data-qty="${SM.escape(id)}" ${disabled ? 'disabled' : ''}>
          </label>`;
        }).join('')
      : 'No active rental equipment is available to select.';
  };

  const loadEquipment = async (initialLoad = false, resetSelections = false) => {
    if (refreshing) return;
    refreshing = true;
    const previousSelections = resetSelections ? new Map() : readSelections();

    try {
      equipment = await SM.request('/rentals/equipment');
      renderEquipment(previousSelections);
      const activeIds = new Set(equipment.map(item => String(item.id)));
      const removedSelection = [...previousSelections].some(([id, selection]) => selection.checked && !activeIds.has(id));
      status.className = removedSelection ? 'notice error' : 'form-note';
      status.textContent = removedSelection
        ? 'Rental inventory updated. An item you selected is no longer active; please review your selection.'
        : 'Only active rental equipment is shown. Inventory refreshes every 30 seconds while this page is open.';
    } catch (error) {
      status.className = 'notice error';
      status.textContent = initialLoad
        ? `Could not load live rental inventory: ${error.message}`
        : `Could not refresh inventory. Showing the last loaded equipment. ${error.message}`;
      if (initialLoad) {
        box.innerHTML = '<div class="empty-state">Rental inventory is temporarily unavailable. Please try again shortly.</div>';
        choices.textContent = 'Available rental equipment could not be loaded.';
      }
    } finally {
      refreshing = false;
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  startDate.min = today;
  endDate.min = today;
  startDate.addEventListener('change', event => { endDate.min = event.target.value; });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const selected = [...choices.querySelectorAll('input[type="checkbox"]:checked')].map(checkbox => ({
      equipment_id: Number(checkbox.value),
      quantity: Number(choices.querySelector(`[data-qty="${checkbox.value}"]`).value)
    }));
    const data = Object.fromEntries(new FormData(form).entries());
    data.items = selected;
    const notice = form.querySelector('.form-message');
    const button = form.querySelector('button[type="submit"]');

    try {
      if (!selected.length) throw new Error('Select at least one active rental item.');
      button.disabled = true;
      button.textContent = 'Submitting…';
      const result = await SM.request('/rentals', { method: 'POST', body: JSON.stringify(data) });
      notice.className = 'notice form-message';
      notice.textContent = result.message;
      form.reset();
      choices.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = false;
        checkbox.defaultChecked = false;
      });
      choices.querySelectorAll('[data-qty]').forEach(input => {
        input.value = '1';
        input.defaultValue = '1';
      });
      await loadEquipment(false, true);
    } catch (error) {
      notice.className = 'notice error form-message';
      notice.textContent = error.message;
    } finally {
      button.disabled = false;
      button.textContent = button.dataset.label;
    }
  });

  await loadEquipment(true, true);
  window.setInterval(() => {
    if (document.visibilityState === 'visible') loadEquipment();
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') loadEquipment();
  });
});
