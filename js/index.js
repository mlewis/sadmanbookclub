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

  renderMeta();
  renderPending();
})();
