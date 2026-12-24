/*
 * "Find your hour": one slider moves the sky, the liquid in the bottle
 * and the perfume that is recommended.
 */
(() => {
  const { PERFUMES, smoothstep } = Halvard;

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
      label: { text: 'Leather and tobacco', hour: 21.2, height: 0.4, offset: -20, anchor: 'middle' },
      shortLabel: { text: 'Leather', hour: 21.2, height: 0.4, offset: -8, anchor: 'middle' },
    },
    {
      strength: (hour) => 0.8 / (1 + Math.exp(-(hour - 23.4) * 1.35)),
      label: { text: 'Oud and resin', hour: 26, height: 0.4, offset: 0, anchor: 'end' },
      shortLabel: { text: 'Oud', hour: 26, height: 0.4, offset: 0, anchor: 'end' },
    },
  ];

  // The sky at a few hours, from the top of the section to the horizon.
  const SKY = [
    { hour: 18, colors: ['#24363f', '#5f4d48', '#d58b4a'], stars: 0 },
    { hour: 20, colors: ['#16252d', '#3a3536', '#a5592d'], stars: 0.25 },
    { hour: 22, colors: ['#0e171d', '#1c2529', '#4a3328'], stars: 0.75 },
    { hour: 26, colors: ['#07090b', '#0d1215', '#1f2a30'], stars: 1 },
  ];

  // Height of the liquid from the top of the bottle image, in percent.
  const FULL = 41;
  const LOW = 74;

  const byId = (id) => document.getElementById(id);
  const section = byId('yours');
  const chart = byId('curves');
  const hourSlider = byId('hour');
  const hourOutput = byId('hourOut');
  const addButton = byId('aAdd');
  let suggested = null;
  let chartInset = 0;

  byId('flasks').innerHTML = PERFUMES.map(
    ({ id, image, liquid }) => `
      <div class="flask" data-flask="${id}" style="--liquid:${liquid}">
        <img src="images/${image}-empty.webp" width="671" height="937" alt="" loading="lazy">
        <img class="full" src="images/${image}.webp" width="671" height="937" alt="" loading="lazy">
      </div>`,
  ).join('');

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

  function mixColors(from, to, amount) {
    const parse = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
    const end = parse(to);
    const mixed = parse(from).map((value, i) => Math.round(value + (end[i] - value) * amount));
    return `rgb(${mixed.join(' ')})`;
  }

  function paintSky(hour) {
    const next = Math.max(1, SKY.findIndex((stop) => stop.hour >= hour));
    const from = SKY[next - 1];
    const to = SKY[next];
    const amount = (hour - from.hour) / (to.hour - from.hour);
    ['--sky-top', '--sky-middle', '--sky-horizon'].forEach((name, i) => {
      section.style.setProperty(name, mixColors(from.colors[i], to.colors[i], amount));
    });
    section.style.setProperty('--stars', from.stars + (to.stars - from.stars) * amount);
  }

  const hourToX = (hour, width) =>
    chartInset + ((hour - FIRST_HOUR) / (LAST_HOUR - FIRST_HOUR)) * (width - 2 * chartInset);

  function drawChart() {
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    if (!width) return;

    // Line the hours up with the centre of the slider's 36px thumb.
    const dialPadding = parseFloat(getComputedStyle(document.querySelector('.dial')).paddingLeft);
    chartInset = dialPadding + 18;
    const hourSpan = LAST_HOUR - FIRST_HOUR;
    const plotWidth = width - 2 * chartInset;
    const baseline = height - 104;

    const xToHour = (x) => FIRST_HOUR + ((x - chartInset) / plotWidth) * hourSpan;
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

    // On small screens the bottle stands in front of the last hill.
    const labelled = width > 760 ? CURVES : CURVES.slice(0, 2);
    const labels = labelled.map((curve) => {
      const label = width > 1000 ? curve.label : curve.shortLabel;
      const x = hourToX(label.hour, width) + label.offset;
      const y = strengthToY(label.height);
      return `<text x="${x}" y="${y}" fill="${CHART_TEXT_COLOR}" text-anchor="${label.anchor}">${label.text}</text>`;
    });

    chart.innerHTML = [...areas, base, ...labels].join('');
  }

  /** Keeps the time above the slider's thumb. */
  function placeOutput() {
    const width = chart.clientWidth;
    const x = hourToX(Number(hourSlider.value), width);
    hourOutput.style.left = `${Math.max(62, Math.min(width - 62, x))}px`;
  }

  function update() {
    const hour = Number(hourSlider.value);
    const time = formatHour(hour);
    const perfume = perfumeForHour(hour);
    const evening = (hour - FIRST_HOUR) / (LAST_HOUR - FIRST_HOUR);

    hourOutput.textContent = time;
    hourSlider.setAttribute('aria-valuetext', time);
    byId('aWhen').textContent = `At ${time === 'Midnight' ? 'midnight' : time}, wear`;
    section.style.setProperty('--cut', `${FULL + (LOW - FULL) * smoothstep(evening, -0.1, 1.1)}%`);
    paintSky(hour);
    placeOutput();

    if (perfume === suggested) return;
    suggested = perfume;
    byId('aName').textContent = perfume.name;
    byId('aWhy').textContent = perfume.reason;
    for (const flask of document.querySelectorAll('[data-flask]')) {
      flask.classList.toggle('current', flask.dataset.flask === perfume.id);
    }
    addButton.dataset.add = perfume.id;
    Halvard.syncSelection();
  }

  hourSlider.addEventListener('input', update);
  new ResizeObserver(() => {
    drawChart();
    placeOutput();
  }).observe(chart);
  drawChart();
  update();
})();
