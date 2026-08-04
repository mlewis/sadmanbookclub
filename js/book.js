(function () {
  const { el, setText, rulingModifier } = DOM;

  const ranked = SMQ.rankBooks(DATA.BOOKS);
  const slug = new URLSearchParams(window.location.search).get('id');
  const index = ranked.findIndex((candidate) => candidate.slug === slug);
  const book = index === -1 ? null : ranked[index];

  if (book === null) {
    document.title = 'Record not found — The Sadness Index';
    setText('record-title', 'Record not found');
    const main = document.querySelector('main');
    main.replaceChildren(el('p', 'not-found',
      'No such volume appears in the index. It may not have been read, or it may have been read and struck from the record.'));
    return;
  }

  document.title = `${book.title} — The Sadness Index`;
  setText('record-title', book.title);
  setText('record-byline', `${book.author} · ${book.year}`);
  setText('record-smq', book.smq);
  setText('record-mean', SMQ.fieldMean(DATA.BOOKS));
  setText('record-subject', book.subject);
  setText('record-ruling-text', book.rulingText);

  const rulingCell = document.getElementById('record-ruling');
  rulingCell.replaceChildren(el('span', `chip chip--${rulingModifier(book.ruling)}`, book.ruling));

  document.getElementById('axis-body').replaceChildren(...SMQ.AXES.map((axis) => {
    const row = document.createElement('tr');

    const name = document.createElement('th');
    name.scope = 'row';
    name.append(document.createTextNode(axis.label));
    if (axis.inverted) name.append(el('span', 'inverted', ' Inverted'));
    row.append(name);

    row.append(el('td', 'num', String(book.scores[axis.key])));

    const barCell = document.createElement('td');
    const track = el('div', 'bar');
    const fill = el('div', 'bar__fill');
    fill.style.setProperty('--fill', `${SMQ.effectiveScore(axis, book.scores[axis.key]) * 10}%`);
    track.append(fill);
    barCell.append(track);
    row.append(barCell);

    row.append(el('td', 'note', book.notes[axis.key]));
    return row;
  }));

  const radarMount = document.getElementById('record-radar');
  const o = CHARTS.RADAR;
  const shape = CHARTS.polygonPoints(CHARTS.radarPoints(book.scores));
  radarMount.innerHTML =
    `<svg class="radar-figure" viewBox="0 0 ${o.size} ${o.size}" role="img" aria-hidden="true" focusable="false">` +
    `<circle cx="${o.cx}" cy="${o.cy}" r="${o.radius}" class="radar__web"/>` +
    `<polygon class="radar__shape" points="${shape}"/>` +
    '</svg>';

  function wireNav(id, target, prefix) {
    const link = document.getElementById(id);
    if (!target) return;
    link.href = `book.html?id=${encodeURIComponent(target.slug)}`;
    link.textContent = `${prefix} ${target.title}`;
    link.hidden = false;
  }

  wireNav('nav-prev', ranked[index - 1], 'Ranked above:');
  wireNav('nav-next', ranked[index + 1], 'Ranked below:');

  // The record page has no scroll-driven reveal, so its bars are revealed on load.
  // Without this they inherit .bar__fill's resting scaleX(0) and never appear.
  document.querySelectorAll('.section').forEach((section) => section.classList.add('is-revealed'));
})();
