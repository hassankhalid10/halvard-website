/*
 * The sample order form, and every "Add a sample" button on the page.
 *
 * Classic script, not a module, so the shop still works when
 * index.html is opened straight from disk.
 */
(() => {
  const { PERFUMES, findPerfume } = Halvard;

  const CURRENCY = 'Rs';
  const BOTTLE_PRICE = 24500;
  const SAMPLE_PRICE = 900;

  const byId = (id) => document.getElementById(id);
  const formatPrice = (amount) => `${CURRENCY} ${amount.toLocaleString('en')}`;
  const vialCheckbox = (perfume) => byId(`v-${perfume.id}`);
  const isSelected = (perfume) => vialCheckbox(perfume).checked;
  const selectedPerfumes = () => PERFUMES.filter(isSelected);

  const vials = byId('vials');
  const email = byId('email');
  const message = byId('msg');

  function vialTemplate({ id, name, image }) {
    const picture = (file, className = '') =>
      `<img class="${className}" src="images/${file}.webp" width="230" height="880" alt="" loading="lazy">`;
    return `
      <label class="vial">
        <input type="checkbox" id="v-${id}">
        <span class="slot">
          <span class="glass">
            ${picture('vial-empty')}
            ${picture(`vial-${image}`, 'full')}
            ${picture(`vial-cap-${image}`, 'cap')}
          </span>
        </span>
        <strong>${name}</strong>
        <small>
          <span class="n">Add sample</span>
          <span class="y">Added</span>
        </small>
      </label>`;
  }

  function toggleSample(perfume) {
    const checkbox = vialCheckbox(perfume);
    checkbox.checked = !checkbox.checked;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function orderSummary(perfumes) {
    if (!perfumes.length) return `No samples yet. Each 2 ml vial is ${formatPrice(SAMPLE_PRICE)}.`;
    return perfumes.map((perfume) => perfume.name).join(', ');
  }

  /** Brings the order summary and every add/remove button in line with the vials. */
  function syncSelection() {
    const selected = selectedPerfumes();
    byId('sum').textContent = orderSummary(selected);
    byId('total').textContent = selected.length
      ? formatPrice(selected.length * SAMPLE_PRICE)
      : '';
    byId('sampleCount').textContent = selected.length;
    for (const button of document.querySelectorAll('[data-add]')) {
      const added = isSelected(findPerfume(button.dataset.add));
      button.textContent = added ? 'Remove sample' : 'Add a sample';
    }
  }

  /** Demo only: validates the form but sends nothing. Connect a shop or email service here. */
  function submitOrder(event) {
    event.preventDefault();
    if (!selectedPerfumes().length) {
      message.textContent = 'Choose at least one sample.';
      vialCheckbox(PERFUMES[0]).focus();
      return;
    }
    if (!email.value || !email.checkValidity()) {
      message.textContent = 'Enter an email address, like name@example.com.';
      email.focus();
      return;
    }

    message.textContent = 'Thank you. Halvard is a concept project, so no order was sent.';
    email.value = '';
  }

  vials.innerHTML = PERFUMES.map(vialTemplate).join('');
  /** Says what changed and the new total, wherever on the page the sample was chosen. */
  function announceSample(perfume) {
    const count = selectedPerfumes().length;
    const change = isSelected(perfume) ? 'added' : 'removed';
    const total = count
      ? `${count} ${count === 1 ? 'sample' : 'samples'}, ${formatPrice(count * SAMPLE_PRICE)}`
      : 'No samples';
    byId('sampleStatus').textContent = `${perfume.name} ${change}. ${total}.`;
  }

  vials.addEventListener('change', ({ target }) => {
    message.textContent = '';
    syncSelection();
    announceSample(PERFUMES.find((perfume) => vialCheckbox(perfume) === target));
  });
  byId('order').addEventListener('submit', submitOrder);
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (button) toggleSample(findPerfume(button.dataset.add));
  });

  Object.assign(Halvard, { syncSelection, bottlePrice: formatPrice(BOTTLE_PRICE) });
})();
