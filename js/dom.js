(function () {
  function el(tag, className, textContent) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  }

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = String(value);
  }

  function rulingModifier(ruling) {
    return ruling.toLowerCase().replace(/\s+/g, '-');
  }

  function bar(percent) {
    const track = el('div', 'bar');
    const fill = el('div', 'bar__fill');
    fill.style.setProperty('--fill', `${percent}%`);
    track.append(fill);
    return track;
  }

  const EXPORTS = { el, setText, rulingModifier, bar };
  if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
  else globalThis.DOM = EXPORTS;
})();
