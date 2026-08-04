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

  renderMeta();
  renderPending();
  renderStandings();
})();
