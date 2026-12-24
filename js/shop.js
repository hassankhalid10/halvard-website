/*
 * Perfume list, "find your hour" slider and sample order form.
 *
 * Classic script, not a module, so the shop still works when
 * index.html is opened straight from disk.
 */
(() => {
  /* ---------- Content: edit names, notes and prices here ---------- */

  const CURRENCY = 'Rs';
  const BOTTLE_PRICE = 24500;
  const SAMPLE_PRICE = 900;

  const PERFUMES = [
    {
      id: 'vetiver',
      name: 'Cold Iron',
      peak: 'Strongest at 6 pm',
      background: '#17352c',
      foreground: '#e4ddd0',
      liquid: '#8f9a3c',
      line: 'Cold air and a clean shirt.',
      story: 'You step in from the cold as the room fills up. Juniper and mint come first, bright and sharp, then settle into dry, quiet woods.',
      facts: { scent: 'Fresh and woody', strength: 'Light', wear: 'Work drinks and early dinners' },
      notes: ['Bergamot, juniper, mint', 'Geranium, black pepper', 'Vetiver, pale cedar'],
      reason: 'Fresh at the start of the evening, then soft and woody.',
    },
    {
      id: 'leather',
      name: 'Saddle & Smoke',
      peak: 'Strongest at 9 pm',
      background: '#6e3318',
      foreground: '#f3e4cf',
      liquid: '#c4661f',
      line: 'Warm leather, good company.',
      story: 'Dinner is over and nobody wants to leave. Soft leather and tobacco leaf, with a thin trail of smoke behind them.',
      facts: { scent: 'Warm and smoky', strength: 'Medium', wear: 'Dinners and dates' },
      notes: ['Bitter orange, cardamom', 'Leather, tobacco leaf', 'Birch smoke, tonka bean'],
      reason: 'Warm leather and tobacco, at their best around dinner.',
    },
    {
      id: 'oud',
      name: 'Black Meridian',
      peak: 'Strongest at 1 am',
      background: '#09090a',
      foreground: '#d9c08a',
      liquid: '#a8571a',
      line: 'For the last one to leave.',
      story: 'The streets are empty and the night is still on your coat. Oud, incense and black pepper, dark and slow.',
      facts: { scent: 'Dark and rich', strength: 'Strong', wear: 'Late nights and cold weather' },
      notes: ['Black pepper, clove', 'Incense, black tea', 'Oud, amber resin'],
      reason: 'Starts quietly and grows deeper as the night goes on.',
    },
  ];

  /* ---------- Helpers ---------- */

  const byId = (id) => document.getElementById(id);
  const formatPrice = (amount) => `${CURRENCY} ${amount.toLocaleString('en')}`;
  const findPerfume = (id) => PERFUMES.find((perfume) => perfume.id === id);
  const vialCheckbox = (perfume) => byId(`v-${perfume.id}`);
  const isSelected = (perfume) => vialCheckbox(perfume).checked;
  const selectedPerfumes = () => PERFUMES.filter(isSelected);

  /* ---------- Perfume list (accordion) ---------- */

  const perfumeList = byId('perfumeList');

  function perfumeTemplate(perfume, index) {
    const isOpen = index === 0;
    const [sixPm, ninePm, oneAm] = perfume.notes;
    return `
      <article data-perfume="${perfume.id}" class="row${isOpen ? ' open' : ''}" style="--bg:${perfume.background};--fg:${perfume.foreground}">
        <h3>
          <button class="name" type="button" aria-expanded="${isOpen}" aria-controls="f${index}">
            <span>${perfume.name}</span>
            <span class="hr">${perfume.peak}</span>
          </button>
        </h3>
        <div class="fold" id="f${index}">
          <div>
            <div class="in">
              <div class="about">
                <p class="line">${perfume.line}</p>
                <p class="story">${perfume.story}</p>
                <dl>
                  <dt>Scent</dt><dd>${perfume.facts.scent}</dd>
                  <dt>Strength</dt><dd>${perfume.facts.strength}</dd>
                  <dt>Good for</dt><dd>${perfume.facts.wear}</dd>
                </dl>
              </div>
              <div>
                <dl>
                  <dt>First, 6 pm</dt><dd>${sixPm}</dd>
                  <dt>Heart, 9 pm</dt><dd>${ninePm}</dd>
                  <dt>Base, 1 am</dt><dd>${oneAm}</dd>
                </dl>
                <div class="buy">
                  <button class="btn" type="button" data-add="${perfume.id}"></button>
                  <span>50 ml bottle, ${formatPrice(BOTTLE_PRICE)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>`;
  }

  /** Opens the clicked row and closes the others; clicking an open row closes it. */
  function togglePerfumeRow(clickedRow) {
    const shouldOpen = !clickedRow.classList.contains('open');
    for (const row of perfumeList.querySelectorAll('.row')) {
      const isOpen = row === clickedRow && shouldOpen;
      row.classList.toggle('open', isOpen);
      row.querySelector('.name').setAttribute('aria-expanded', isOpen);
    }
  }

  perfumeList.innerHTML = PERFUMES.map(perfumeTemplate).join('');
  perfumeList.addEventListener('click', (event) => {
    const nameButton = event.target.closest('.name');
    if (nameButton) togglePerfumeRow(nameButton.closest('.row'));

    const addButton = event.target.closest('[data-add]');
    if (addButton) toggleSample(findPerfume(addButton.dataset.add));
  });

  // Links in the story open the perfume they name.
  for (const link of document.querySelectorAll('[data-open]')) {
    link.addEventListener('click', () => {
      const row = perfumeList.querySelector(`[data-perfume="${link.dataset.open}"]`);
      if (!row.classList.contains('open')) togglePerfumeRow(row);
    });
  }

  /* ---------- Sample order form ---------- */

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
    const buttonLabel = (perfume) => (isSelected(perfume) ? 'Remove sample' : 'Add a sample');

    const selected = selectedPerfumes();
    byId('sum').textContent = orderSummary(selected);
    byId('sampleCount').textContent = selected.length;
    for (const button of document.querySelectorAll('[data-add]')) {
      button.textContent = buttonLabel(findPerfume(button.dataset.add));
    }
    finderButton.textContent = buttonLabel(suggestedPerfume);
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

  /* ---------- "Find your hour" slider and chart ---------- */

  // Hours run past midnight: 18 is 6 pm, 26 is 2 am. Matches the slider's min and max.
  const FIRST_HOUR = 18;
  const LAST_HOUR = 26;
  const CURVE_STEPS = 90;
  const CHART_TEXT_COLOR = '#e4ddd0';
  const CHART_BASE_COLOR = '#09090a';

  const bellCurve = (hour, peak, width) => Math.exp(-(((hour - peak) / width) ** 2));

  // Evaporation curves, one per perfume. An illustration, not lab data.
  const CURVES = [
    {
      strength: (hour) => bellCurve(hour, 18.2, 1.5),
      label: { text: 'Citrus and pepper', hour: 18, height: 0.34, offset: 0, anchor: 'start' },
      shortLabel: { text: 'Citrus', hour: 18, height: 0.3, offset: -14, anchor: 'start' },
    },
    {
      strength: (hour) => 0.92 * bellCurve(hour, 21.2, 1.75),
      label: { text: 'Leather and tobacco', hour: 21.2, height: 0.4, offset: 0, anchor: 'middle' },
      shortLabel: { text: 'Leather', hour: 21.2, height: 0.4, offset: 0, anchor: 'middle' },
    },
    {
      strength: (hour) => 0.8 / (1 + Math.exp(-(hour - 23.4) * 1.35)),
      label: { text: 'Oud and resin', hour: 26, height: 0.4, offset: 0, anchor: 'end' },
      shortLabel: { text: 'Oud', hour: 26, height: 0.4, offset: 0, anchor: 'end' },
    },
  ];

  const chart = byId('curves');
  const hourSlider = byId('hour');
  const hourOutput = byId('hourOut');
  const finderButton = byId('aAdd');
  let suggestedPerfume = PERFUMES[1];

  function perfumeForHour(hour) {
    if (hour < 19.75) return PERFUMES[0];
    if (hour < 23.25) return PERFUMES[1];
    return PERFUMES[2];
  }

  /** 18 -> "6 pm", 21.5 -> "9:30 pm", 24 -> "Midnight" */
  function formatHour(hour) {
    const minutes = hour % 1 ? ':30' : '';
    const hour24 = Math.floor(hour) % 24;
    if (hour24 === 0) return minutes ? '12:30 am' : 'Midnight';

    const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
    return `${hour12}${minutes} ${hour24 >= 12 ? 'pm' : 'am'}`;
  }

  function drawChart() {
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    if (!width) return;

    // Line the hours up with the centre of the slider's 36px thumb.
    const dialPadding = parseFloat(getComputedStyle(document.querySelector('.dial')).paddingLeft);
    const inset = dialPadding + 18;
    const hourSpan = LAST_HOUR - FIRST_HOUR;
    const plotWidth = width - 2 * inset;
    const baseline = height - 104;

    const hourToX = (hour) => inset + ((hour - FIRST_HOUR) / hourSpan) * plotWidth;
    const xToHour = (x) => FIRST_HOUR + ((x - inset) / plotWidth) * hourSpan;
    const strengthToY = (strength) => baseline - strength * (baseline - 34);

    const areas = CURVES.map(({ strength }, index) => {
      let path = `M-2 ${height}`;
      for (let step = 0; step <= CURVE_STEPS; step++) {
        const x = (step / CURVE_STEPS) * (width + 4) - 2;
        path += `L${x.toFixed(1)} ${strengthToY(strength(xToHour(x))).toFixed(1)}`;
      }
      return `<path d="${path}L${width + 2} ${height}z" fill="${PERFUMES[index].background}"/>`;
    });

    const base = `<rect y="${baseline - 1}" width="${width}" height="${height - baseline + 2}" fill="${CHART_BASE_COLOR}"/>`;

    const labels = CURVES.map((curve) => {
      const label = width > 1000 ? curve.label : curve.shortLabel;
      const x = hourToX(label.hour) + label.offset;
      const y = strengthToY(label.height);
      return `<text x="${x}" y="${y}" fill="${CHART_TEXT_COLOR}" text-anchor="${label.anchor}">${label.text}</text>`;
    });

    chart.innerHTML = [...areas, base, ...labels].join('');

    const outputX = Math.max(62, Math.min(width - 62, hourToX(Number(hourSlider.value))));
    hourOutput.style.left = `${outputX}px`;
  }

  function updateFinder() {
    const hour = Number(hourSlider.value);
    const time = formatHour(hour);
    suggestedPerfume = perfumeForHour(hour);

    hourOutput.textContent = time;
    hourSlider.setAttribute('aria-valuetext', time);
    byId('aWhen').textContent = `At ${time === 'Midnight' ? 'midnight' : time}, wear`;
    byId('aName').textContent = suggestedPerfume.name;
    byId('aWhy').textContent = suggestedPerfume.reason;
    syncSelection();
    drawChart();
  }

  finderButton.addEventListener('click', () => toggleSample(suggestedPerfume));
  hourSlider.addEventListener('input', updateFinder);
  new ResizeObserver(drawChart).observe(chart);
  updateFinder();
})();
