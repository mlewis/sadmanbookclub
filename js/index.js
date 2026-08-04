(function () {
  const { el, setText, rulingModifier } = DOM;

  const books = DATA.BOOKS;
  const ranked = SMQ.rankBooks(books);
  const pending = books.filter(SMQ.isPending);

  function renderMeta() {
    setText('meta-volumes', ranked.length);
    setText('meta-violations', ranked.filter((b) => b.ruling === 'PREMISE VIOLATION').length);
    setText('meta-mean', SMQ.fieldMean(books));
    setText('meta-rubric', SMQ.RUBRIC_VERSION);
  }

  function renderPending() {
    const mount = document.getElementById('pending');
    if (!mount) return;

    mount.replaceChildren(...pending.map((book) => {
      const article = el('article', 'record record--pending');

      article.append(el('h3', 'record__title', book.title));
      article.append(el('p', 'record__byline', `${book.author} · ${book.year}`));
      article.append(el('p', `chip chip--${rulingModifier(book.ruling)}`, book.ruling));

      const axes = el('dl', 'axis-strip');
      SMQ.AXES.forEach((axis) => {
        const group = document.createElement('div');
        group.append(el('dt', null, axis.label), el('dd', null, '—'));
        axes.append(group);
      });
      article.append(axes);

      article.append(el('p', 'record__ruling', book.rulingText));
      return article;
    }));
  }

  function renderStandings() {
    const body = document.getElementById('standings-body');
    if (!body) return;

    body.replaceChildren(...ranked.map((book, index) => {
      const row = document.createElement('tr');

      row.append(el('td', 'num', String(index + 1)));

      const title = document.createElement('th');
      title.scope = 'row';
      const link = el('a', 'standings__link', book.title);
      link.href = `book.html?id=${encodeURIComponent(book.slug)}`;
      title.append(link, el('span', 'standings__author', `${book.author} · ${book.year}`));
      row.append(title);

      row.append(el('td', 'num smq', String(book.smq)));

      const barCell = document.createElement('td');
      const track = el('div', 'bar');
      const fill = el('div', 'bar__fill');
      fill.style.setProperty('--fill', `${book.smq}%`);
      track.append(fill);
      barCell.append(track);
      row.append(barCell);

      const rulingCell = document.createElement('td');
      rulingCell.append(el('span', `chip chip--${rulingModifier(book.ruling)}`, book.ruling));
      row.append(rulingCell);

      return row;
    }));
  }

  function renderScatter() {
    const mount = document.getElementById('scatter');
    if (!mount) return;

    const o = CHARTS.SCATTER;
    const inner = o.size - o.padding * 2;
    const mid = o.padding + inner / 2;
    const end = o.padding + inner;

    let grid = '';
    for (let value = 0; value <= 10; value += 2) {
      const position = o.padding + (value / 10) * inner;
      grid += `<line class="chart__grid" x1="${position}" y1="${o.padding}" x2="${position}" y2="${end}"/>`;
      grid += `<line class="chart__grid" x1="${o.padding}" y1="${position}" x2="${end}" y2="${position}"/>`;
    }

    const crosshair =
      `<line class="chart__axis" x1="${mid}" y1="${o.padding}" x2="${mid}" y2="${end}"/>` +
      `<line class="chart__axis" x1="${o.padding}" y1="${mid}" x2="${end}" y2="${mid}"/>`;

    const occupied = new Set(ranked.map((book) => SMQ.quadrantOf(book.scores)));
    const anchors = {
      'dry-verbose': { x: o.padding + 8, y: o.padding + 18, anchor: 'start' },
      'cries-talks': { x: end - 8, y: o.padding + 18, anchor: 'end' },
      'dry-silent': { x: o.padding + 8, y: end - 10, anchor: 'start' },
      'cries-silent': { x: end - 8, y: end - 10, anchor: 'end' },
    };

    const quadrants = SMQ.QUADRANTS.map((quadrant) => {
      const at = anchors[quadrant.key];
      const empty = occupied.has(quadrant.key) ? '' : ' chart__quadrant--empty';
      return `<text class="chart__quadrant${empty}" x="${at.x}" y="${at.y}" text-anchor="${at.anchor}">${CHARTS.escapeHTML(quadrant.label)}</text>`;
    }).join('');

    const points = ranked.map((book, index) => {
      const { x, y } = CHARTS.scatterCoords(book.scores);
      const flip = x > mid;
      const labelX = flip ? x - 10 : x + 10;
      const anchor = flip ? 'end' : 'start';
      return `<g class="chart__point">` +
        `<circle cx="${x}" cy="${y}" r="4.5"/>` +
        `<text x="${labelX}" y="${y + 3.5}" text-anchor="${anchor}">${CHARTS.escapeHTML(book.title)}</text>` +
        '</g>';
    }).join('');

    const labels =
      `<text class="chart__axis-label" x="${end}" y="${o.size - 12}" text-anchor="end">Lachrymosity →</text>` +
      `<text class="chart__axis-label" x="12" y="${o.padding}" transform="rotate(-90 12 ${o.padding})" text-anchor="end">Verbal Output →</text>`;

    mount.innerHTML =
      `<svg class="chart" viewBox="0 0 ${o.size} ${o.size}" role="img" aria-hidden="true" focusable="false">` +
      grid + crosshair + quadrants + labels + points +
      '</svg>';

    // Set the stagger index via CSSOM: an inline style attribute in the markup string
    // would be blocked by the production CSP's style-src directive.
    mount.querySelectorAll('.chart__point').forEach((point, index) => {
      point.style.setProperty('--i', String(index));
    });

    // The scatter is aria-hidden, so publish its occupancy as real text.
    const rail = mount.closest('.field').querySelector('.rail');
    const occupancy = el('dl', 'quadrant-list');
    SMQ.QUADRANTS.forEach((quadrant) => {
      const volumes = ranked.filter((book) => SMQ.quadrantOf(book.scores) === quadrant.key);
      const group = document.createElement('div');
      group.append(
        el('dt', null, volumes.length && quadrant.note ? `${quadrant.label} — ${quadrant.note}` : quadrant.label),
        el('dd', null, volumes.length ? volumes.map((book) => book.title).join('; ') : 'No volumes.'),
      );
      occupancy.append(group);
    });
    rail.append(occupancy);

    const emptyQuadrants = SMQ.QUADRANTS.filter((q) => !occupied.has(q.key) && q.note);
    if (emptyQuadrants.length > 0) {
      emptyQuadrants.forEach((quadrant) => {
        rail.append(el('p', 'rail__alert', `${quadrant.label}. ${quadrant.note}`));
      });
    }
  }

  function renderRadars() {
    const mount = document.getElementById('radars');
    if (!mount) return;

    const o = CHARTS.RADAR;

    const web = [1, 0.66, 0.33].map((scale) =>
      `<polygon class="radar__web" points="${CHARTS.polygonPoints(CHARTS.radarRingPoints(scale))}"/>`).join('');

    const spokes = CHARTS.radarRingPoints(1).map((point) =>
      `<line class="radar__spoke" x1="${o.cx}" y1="${o.cy}" x2="${point.x}" y2="${point.y}"/>`).join('');

    mount.replaceChildren(...ranked.map((book) => {
      const link = el('a', 'radar');
      link.href = `book.html?id=${encodeURIComponent(book.slug)}`;

      const shape = CHARTS.polygonPoints(CHARTS.radarPoints(book.scores));
      const figure = document.createElement('div');
      figure.innerHTML =
        `<svg viewBox="0 0 ${o.size} ${o.size}" role="img" aria-hidden="true" focusable="false">` +
        web + spokes + `<polygon class="radar__shape" points="${shape}"/>` +
        '</svg>';
      link.append(figure.firstChild);

      const caption = el('p', 'radar__caption');
      caption.append(
        el('span', 'radar__name', book.title),
        el('span', 'radar__smq', `SMQ ${book.smq}`),
      );
      link.append(caption);
      return link;
    }));
  }

  function renderAdherence() {
    const tally = document.getElementById('tally');
    if (tally) {
      const violations = ranked.filter((b) => b.ruling === 'PREMISE VIOLATION').length;
      tally.replaceChildren(
        document.createTextNode(`${ranked.length} volumes reviewed · `),
        el('b', null, `${violations} premise violation${violations === 1 ? '' : 's'}`),
        document.createTextNode(' · confidence in the premise: declining'),
      );
    }

    const mount = document.getElementById('adherence');
    if (!mount) return;

    mount.replaceChildren(...ranked.map((book) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      term.append(
        document.createTextNode(book.title),
        el('span', `chip chip--${rulingModifier(book.ruling)}`, book.ruling),
      );
      group.append(term, el('dd', null, book.rulingText));
      return group;
    }));
  }

  function renderMethodology() {
    const weights = document.getElementById('weights-body');
    if (weights) {
      weights.replaceChildren(...SMQ.AXES.map((axis, index) => {
        const row = document.createElement('tr');
        row.append(el('td', 'num', String(index + 1)));

        const name = document.createElement('th');
        name.scope = 'row';
        name.append(document.createTextNode(axis.label));
        if (axis.inverted) name.append(el('span', 'standings__author', 'Inverted'));
        row.append(name);

        row.append(el('td', null, axis.measures));
        row.append(el('td', 'num', axis.weight.toFixed(2)));
        return row;
      }));
    }

    const revisions = document.getElementById('revisions');
    if (!revisions) return;

    revisions.replaceChildren(...SMQ.REVISIONS.map((revision) => {
      const item = document.createElement('li');
      item.append(el('b', null, revision.version), el('span', null, revision.text));
      return item;
    }));
  }

  function wireReveal() {
    const targets = Array.from(document.querySelectorAll('.section'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((target) => target.classList.add('is-revealed'));
      return;
    }

    const pending = new Set(targets);

    function reveal(target) {
      target.classList.add('is-revealed');
      pending.delete(target);
      observer.unobserve(target);
    }

    // A jump-scroll (End key, anchor link, restored scroll position) can carry a section
    // from below the viewport to above it without it ever being intersecting when a
    // callback runs, which would leave its bars and points invisible forever. Any
    // callback is a cue to sweep up whatever the jump skipped past.
    function sweep() {
      Array.from(pending).forEach((target) => {
        if (target.getBoundingClientRect().top < window.innerHeight) reveal(target);
      });
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && pending.has(entry.target)) reveal(entry.target);
      });
      sweep();
    }, { rootMargin: '0px 0px -10% 0px' });

    targets.forEach((target) => observer.observe(target));
    window.addEventListener('load', sweep, { once: true });
  }

  renderMeta();
  renderPending();
  renderStandings();
  renderScatter();
  renderRadars();
  renderAdherence();
  renderMethodology();
  wireReveal();
})();
