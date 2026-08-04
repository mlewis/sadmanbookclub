(function () {
  const SMQ_LIB = (typeof module === 'object' && module.exports)
    ? require('./smq.js')
    : globalThis.SMQ;

  const SCATTER = { size: 480, padding: 48, min: 0, max: 10 };
  const RADAR = { size: 120, cx: 60, cy: 60, radius: 46 };

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function scatterCoords(scores, opts) {
    const o = Object.assign({}, SCATTER, opts);
    const inner = o.size - o.padding * 2;
    const span = o.max - o.min;
    const x = o.padding + ((scores.lachrymosity - o.min) / span) * inner;
    const y = o.padding + inner - ((scores.verbal - o.min) / span) * inner;
    return { x: round2(x), y: round2(y) };
  }

  function radarAngle(index, count) {
    return (Math.PI * 2 * index) / count - Math.PI / 2;
  }

  function radarPoints(scores, opts) {
    const o = Object.assign({}, RADAR, opts);
    const count = SMQ_LIB.AXES.length;
    return SMQ_LIB.AXES.map((axis, index) => {
      const angle = radarAngle(index, count);
      const radius = (SMQ_LIB.effectiveScore(axis, scores[axis.key]) / 10) * o.radius;
      return {
        x: round2(o.cx + Math.cos(angle) * radius),
        y: round2(o.cy + Math.sin(angle) * radius),
      };
    });
  }

  function radarRingPoints(scale, opts) {
    const o = Object.assign({}, RADAR, opts);
    const count = SMQ_LIB.AXES.length;
    return SMQ_LIB.AXES.map((axis, index) => {
      const angle = radarAngle(index, count);
      const radius = o.radius * scale;
      return {
        x: round2(o.cx + Math.cos(angle) * radius),
        y: round2(o.cy + Math.sin(angle) * radius),
      };
    });
  }

  function polygonPoints(points) {
    return points.map((point) => `${point.x},${point.y}`).join(' ');
  }

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
  }

  const EXPORTS = { SCATTER, RADAR, scatterCoords, radarAngle, radarPoints, radarRingPoints, polygonPoints, escapeHTML };
  if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
  else globalThis.CHARTS = EXPORTS;
})();
