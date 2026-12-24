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

  function vialTemplate({ id, name, liquid }) {
    return `
      <label class="vial">
        <input type="checkbox" id="v-${id}">
        <svg viewBox="0 0 90 260" aria-hidden="true">
          <defs>
            <clipPath id="c-${id}">
              <path d="M20 66h50v172a14 14 0 0 1-14 14H34a14 14 0 0 1-14-14z"/>
            </clipPath>
          </defs>
          <path d="M14 60h62v180a18 18 0 0 1-18 18H32a18 18 0 0 1-18-18z" fill="#fff" fill-opacity=".1" stroke="#aeb4b3" stroke-width="2"/>
          <g clip-path="url(#c-${id})">
            <path class="liq" d="M0 82q22-9 45 0t45 0v190H0z" fill="${liquid}"/>
          </g>
          <path d="M24 74v150" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>
          <rect x="22" y="4" width="46" height="56" rx="3" fill="#8b9192"/>
          <path d="M30 10v44" stroke="#fff" stroke-width="3" opacity=".45"/>
        </svg>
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
    const count = perfumes.length;
    if (!count) return `No samples yet. Each 2 ml vial is ${formatPrice(SAMPLE_PRICE)}.`;

    const names = perfumes.map((perfume) => perfume.name).join(', ');
    const unit = count > 1 ? 'samples' : 'sample';
    return `${names}. ${formatPrice(count * SAMPLE_PRICE)} for ${count} ${unit}.`;
  }

  /** Brings the order summary and every add/remove button in line with the vials. */
  function syncSelection() {
    const selected = selectedPerfumes();
    byId('sum').textContent = orderSummary(selected);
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
  vials.addEventListener('change', () => {
    message.textContent = '';
    syncSelection();
  });
  byId('order').addEventListener('submit', submitOrder);
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (button) toggleSample(findPerfume(button.dataset.add));
  });

  Object.assign(Halvard, { syncSelection, bottlePrice: formatPrice(BOTTLE_PRICE) });
})();
