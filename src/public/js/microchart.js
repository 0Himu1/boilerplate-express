/*
 * File: src/public/js/microchart.js
 * Description: Lightweight vanilla JS line chart component (UMD-style) built on Canvas.
 * Dependencies: none
 * Usage:
 *   const chart = new MicroChart(container, { theme: 'light' });
 *   chart.setData([{ label: '12:00:01', y: 1.2 }, ...]);
 *   chart.destroy();
 */
(function (global) {
  'use strict';

  function ensure(val, def) { return val === undefined ? def : val; }

  function MiniStyleInit() {
    if (document.getElementById('mini-chart-style')) return;
    const style = document.createElement('style');
    style.id = 'mini-chart-style';
    style.textContent = [
      '.mini-chart{position:relative;}',
      '.mini-tooltip{position:absolute;display:none;pointer-events:none;',
      'background:rgba(17,24,39,0.85);color:#fff;padding:6px 8px;font-size:12px;',
      'border-radius:4px;border:1px solid #0ea5e9;box-shadow:0 2px 8px rgba(0,0,0,0.25);',
      'transform:translate(-50%, -120%);white-space:nowrap}',
    ].join('');
    document.head.appendChild(style);
  }

  const THEMES = {
    light: {
      bg: '#ffffff', axis: '#a0aec0', grid: '#edf2f7', text: '#374151',
      line: '#0077cc', area: '#0077cc', cursor: '#cc3300'
    },
    dark: {
      bg: '#0b1520', axis: '#4b5563', grid: '#1f2937', text: '#e5e7eb',
      line: '#80d0ff', area: '#80d0ff', cursor: '#fca5a5'
    }
  };

  function pickTheme(name) {
    return name === 'dark' ? THEMES.dark : THEMES.light;
  }

  function MicroChart(container, opts) {
    if (!container) throw new Error('MicroChart: container required');
    MiniStyleInit();
    this.container = container;
    this.options = opts || {};
    this.colors = Object.assign({}, pickTheme(opts && opts.theme));
    this.padding = Object.assign({ left: 40, right: 10, top: 10, bottom: 24 }, this.options.padding || {});
    this.grid = Object.assign({ lines: 4 }, this.options.grid || {});
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.container.classList.add('mini-chart');
    this.container.appendChild(this.canvas);
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'mini-tooltip';
    this.container.appendChild(this.tooltip);
    this.data = [];
    this._map = null;
    this._onMove = this._onMove.bind(this);
    this._onLeave = this._onLeave.bind(this);
    this.canvas.addEventListener('mousemove', this._onMove);
    this.canvas.addEventListener('mouseleave', this._onLeave);
    this._ro = new (global.ResizeObserver || function(){})((entries) => this.resize());
    if (this._ro.observe) this._ro.observe(container);
    this.resize();
  }

  MicroChart.prototype.setTheme = function(theme) {
    this.colors = Object.assign({}, pickTheme(theme));
    this.draw();
  };

  MicroChart.prototype.setData = function(data) {
    this.data = Array.isArray(data) ? data : [];
    this.draw();
  };

  MicroChart.prototype._size = function() {
    const dpr = Math.max(1, global.devicePixelRatio || 1);
    const w = Math.max(200, Math.floor(this.container.clientWidth || 0));
    const h = Math.max(160, Math.floor(this.container.clientHeight || 0));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  };

  MicroChart.prototype.resize = function() {
    this._size();
    this.draw();
  };

  MicroChart.prototype._bounds = function(points) {
    const ys = points.map(p => p.y);
    const minY = Math.min.apply(null, ys);
    const maxY = Math.max.apply(null, ys);
    if (!isFinite(minY) || !isFinite(maxY)) return { minY: 0, maxY: 1 };
    // Pad range by 5%
    const pad = Math.max(1e-6, (maxY - minY) * 0.05);
    return { minY: minY - pad, maxY: maxY + pad };
  };

  MicroChart.prototype.draw = function() {
    const ctx = this.ctx;
    const sz = this._size();
    const w = sz.w, h = sz.h;
    const p = this.padding;

    // Background
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = this.colors.bg;
    ctx.fillRect(0, 0, w, h);

    const data = this.data && this.data.length ? this.data : MicroChart.sampleSeries();
    const plotW = w - p.left - p.right;
    const plotH = h - p.top - p.bottom;
    const x0 = p.left, y0 = p.top;

    const { minY, maxY } = this._bounds(data);
    const rangeY = maxY - minY || 1;

    const xFor = (i) => x0 + (i / Math.max(1, data.length - 1)) * plotW;
    const yFor = (v) => y0 + plotH - ((v - minY) / rangeY) * plotH;

    // Grid
    ctx.strokeStyle = this.colors.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= this.grid.lines; i++) {
      const y = y0 + (i / this.grid.lines) * plotH;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + plotW, y); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = this.colors.axis;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + plotH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, y0 + plotH); ctx.lineTo(x0 + plotW, y0 + plotH); ctx.stroke();

    // Labels
    ctx.fillStyle = this.colors.text;
    ctx.font = '12px system-ui, -apple-system, Segoe UI, Roboto';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(maxY.toFixed(0), x0 - 6, yFor(maxY));
    ctx.fillText(minY.toFixed(0), x0 - 6, yFor(minY));
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(data[0].label || 't0', x0, y0 + plotH + 4);
    ctx.fillText(data[data.length - 1].label || 'tN', x0 + plotW, y0 + plotH + 4);

    // Line
    ctx.strokeStyle = this.colors.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const x = xFor(i); const y = yFor(data[i].y);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Area fill
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = this.colors.area;
    ctx.beginPath();
    ctx.moveTo(xFor(0), yFor(data[0].y));
    for (let i = 1; i < data.length; i++) {
      ctx.lineTo(xFor(i), yFor(data[i].y));
    }
    ctx.lineTo(x0 + plotW, y0 + plotH);
    ctx.lineTo(x0, y0 + plotH);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Save mapping for tooltips
    this._map = { xFor, yFor, x0, y0, plotW, plotH, data };
  };

  MicroChart.prototype._onMove = function (ev) {
    if (!this._map) return;
    const rect = this.canvas.getBoundingClientRect();
    const xRel = ev.clientX - rect.left;
    const idx = Math.round(((xRel - this._map.x0) / this._map.plotW) * (this._map.data.length - 1));
    const i = Math.max(0, Math.min(this._map.data.length - 1, idx));
    const d = this._map.data[i];
    const x = this._map.xFor(i);
    const y = this._map.yFor(d.y);

    // Tooltip
    this.tooltip.textContent = (d.label ?? i) + ': ' + Number(d.y).toFixed(2);
    this.tooltip.style.left = x + 'px';
    this.tooltip.style.top = y + 'px';
    this.tooltip.style.display = 'block';

    // Redraw marker
    this.draw();
    const ctx = this.ctx;
    ctx.fillStyle = this.colors.cursor;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  };

  MicroChart.prototype._onLeave = function () {
    this.tooltip.style.display = 'none';
    this.draw();
  };

  MicroChart.prototype.destroy = function () {
    try { this._ro && this._ro.disconnect && this._ro.disconnect(); } catch (_) {}
    this.canvas.removeEventListener('mousemove', this._onMove);
    this.canvas.removeEventListener('mouseleave', this._onLeave);
    if (this.tooltip && this.tooltip.parentNode) this.tooltip.parentNode.removeChild(this.tooltip);
    if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    this._map = null;
  };

  MicroChart.sampleSeries = function (count) {
    count = ensure(count, 40);
    const now = Date.now();
    const arr = [];
    let v = Math.random() * 10 + 10;
    for (let i = 0; i < count; i++) {
      v += (Math.random() - 0.5) * 2;
      v = Math.max(0, v);
      arr.push({ label: new Date(now - (count - i) * 30000).toLocaleTimeString(), y: v });
    }
    return arr;
  };

  MicroChart.themes = THEMES;

  global.MicroChart = MicroChart;
})(window);