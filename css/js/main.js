/* ================================================================
   MAGNETIC SCIENCE VISUALIZER — main.js
   ================================================================ */

/* ── 1. NAV TABS ── */
function initTabs() {
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.panel;
      document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-' + target)?.classList.add('active');
    });
  });
}

/* ── 2. PARTICLES ── */
function initParticles() {
  const field = document.querySelector('.particle-field');
  if (!field) return;
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.animationDuration = (8 + Math.random() * 14) + 's';
    p.style.animationDelay = (Math.random() * 10) + 's';
    p.style.width = p.style.height = (1 + Math.random() * 2) + 'px';
    p.style.opacity = (0.1 + Math.random() * 0.3).toString();
    const colors = ['#3b82f6', '#06b6d4', '#8b5cf6'];
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    field.appendChild(p);
  }
}

/* ── 3. DOMAIN SIMULATION ── */
const DOMAIN_CONFIG = {
  ferro: { rows: 12, cols: 16, aligned: true, external: false, color: '#ef4444', offColor: '#f59e0b' },
  dia:   { rows: 12, cols: 16, aligned: false, external: false, color: '#3b82f6' },
  para:  { rows: 12, cols: 16, aligned: false, external: false, color: '#f59e0b' },
};

class DomainSimulation {
  constructor(canvasId, type) {
    this.canvas  = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx     = this.canvas.getContext('2d');
    this.type    = type;
    this.rows    = 10;
    this.cols    = 18;
    this.spins   = [];
    this.external = false;
    this.rafId   = null;
    this.time    = 0;
    this.resize();
    this.init();
    this.loop();
    window.addEventListener('resize', () => { this.resize(); this.draw(); });
  }

  resize() {
    const w = this.canvas.parentElement.clientWidth;
    this.canvas.width  = w;
    this.canvas.height = Math.min(200, w * 0.4);
  }

  init() {
    this.spins = [];
    for (let r = 0; r < this.rows; r++) {
      this.spins[r] = [];
      for (let c = 0; c < this.cols; c++) {
        this.spins[r][c] = this._initAngle(r, c);
        this.spins[r][c].vel = 0;
      }
    }
  }

  _initAngle(r, c) {
    if (this.type === 'ferro') {
      // Domain structure: two main domains
      const domainX = Math.floor(c / (this.cols / 2));
      const baseAngle = domainX === 0 ? 90 : 90; // all up initially
      return { angle: baseAngle + (Math.random() - 0.5) * 20, vel: 0 };
    } else if (this.type === 'dia') {
      // Random orientations, slight preference opposite to field
      return { angle: Math.random() * 360, vel: 0 };
    } else {
      // Paramagnetic: random
      return { angle: Math.random() * 360, vel: 0 };
    }
  }

  setExternal(on) {
    this.external = on;
  }

  update() {
    this.time += 0.03;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const s = this.spins[r][c];
        const noise = (Math.random() - 0.5) * 2;

        if (this.type === 'ferro') {
          if (this.external) {
            // Align to up (90°)
            const diff = 90 - s.angle;
            s.vel += diff * 0.06 + noise * 0.5;
          } else {
            // Domain exchange coupling - align with neighbors
            let neighborAvg = 0;
            let count = 0;
            [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([nr,nc]) => {
              if (this.spins[nr]?.[nc]) {
                neighborAvg += this.spins[nr][nc].angle; count++;
              }
            });
            if (count > 0) {
              const diff = (neighborAvg/count) - s.angle;
              s.vel += diff * 0.02 + noise * 0.8;
            }
          }
        } else if (this.type === 'dia') {
          if (this.external) {
            // Weakly oppose field → align to 270° (opposite)
            const diff = 270 - s.angle;
            const wrapped = ((diff + 180) % 360) - 180;
            s.vel += wrapped * 0.015 + noise * 1.5;
          } else {
            // Relax to random
            s.vel += noise * 1.5;
          }
        } else {
          // Paramagnetic
          if (this.external) {
            const diff = 90 - s.angle;
            const wrapped = ((diff + 180) % 360) - 180;
            s.vel += wrapped * 0.03 + noise * 1.5;
          } else {
            s.vel += noise * 1.5;
          }
        }

        s.vel *= 0.85;
        s.angle += s.vel;
        s.angle = ((s.angle % 360) + 360) % 360;
      }
    }
  }

  draw() {
    const c = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const cellW = W / this.cols;
    const cellH = H / this.rows;
    const arrowLen = Math.min(cellW, cellH) * 0.36;

    c.clearRect(0, 0, W, H);

    // Background
    c.fillStyle = 'rgba(4,8,15,0.6)';
    c.fillRect(0, 0, W, H);

    // Grid lines (subtle)
    c.strokeStyle = 'rgba(255,255,255,0.03)';
    c.lineWidth = 0.5;
    for (let r = 0; r <= this.rows; r++) {
      c.beginPath(); c.moveTo(0, r * cellH); c.lineTo(W, r * cellH); c.stroke();
    }
    for (let col = 0; col <= this.cols; col++) {
      c.beginPath(); c.moveTo(col * cellW, 0); c.lineTo(col * cellW, H); c.stroke();
    }

    for (let r = 0; r < this.rows; r++) {
      for (let col = 0; col < this.cols; col++) {
        const s = this.spins[r][col];
        const cx = (col + 0.5) * cellW;
        const cy = (r + 0.5) * cellH;
        const rad = (s.angle - 90) * Math.PI / 180;
        const dx = Math.cos(rad);
        const dy = Math.sin(rad);

        // Color based on type & alignment
        let color;
        if (this.type === 'ferro') {
          // Color by alignment with up (90°)
          const aligned = Math.cos((s.angle - 90) * Math.PI / 180);
          const r255 = Math.round(255 * Math.max(0, aligned));
          const b255 = Math.round(255 * Math.max(0, -aligned));
          color = `rgb(${r255},${80},${b255})`;
        } else if (this.type === 'dia') {
          const a = Math.abs(Math.cos((s.angle - 270) * Math.PI / 180));
          const intensity = Math.round(100 + 155 * a);
          color = `rgb(59,130,${intensity})`;
        } else {
          const a = Math.abs(Math.cos((s.angle - 90) * Math.PI / 180));
          const intensity = Math.round(100 + 155 * a);
          color = `rgb(${intensity},158,11)`;
        }

        // Draw arrow
        c.save();
        c.translate(cx, cy);
        c.rotate(rad);

        // Shaft
        c.strokeStyle = color;
        c.lineWidth = 1.5;
        c.shadowColor = color;
        c.shadowBlur = 4;
        c.beginPath();
        c.moveTo(0, arrowLen * 0.6);
        c.lineTo(0, -arrowLen * 0.6);
        c.stroke();

        // Arrowhead
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(0, -arrowLen * 0.6);
        c.lineTo(-arrowLen * 0.25, -arrowLen * 0.2);
        c.lineTo(arrowLen * 0.25, -arrowLen * 0.2);
        c.closePath();
        c.fill();

        c.restore();
      }
    }

    // External field indicator
    if (this.external) {
      c.save();
      c.font = '11px Orbitron, monospace';
      c.fillStyle = '#06b6d4';
      c.textAlign = 'right';
      c.fillText('⟵ 외부 자기장 적용 중', W - 10, H - 10);
      c.restore();
    }
  }

  loop() {
    this.update();
    this.draw();
    this.rafId = requestAnimationFrame(() => this.loop());
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }
}

/* ── 4. ORBITAL RENDERER ── */
function renderOrbitals(container, element) {
  container.innerHTML = '';
  const orb = element.orbitals;
  if (!orb) return;

  const order = ['s','p','d','f'];
  const subshellNames = { s:'s', p:'p', d:'d', f:'f' };

  order.forEach(sub => {
    if (!orb[sub]) return;
    const row = document.createElement('div');
    row.className = 'orbital-row';

    const label = document.createElement('div');
    label.className = 'orbital-label';
    label.textContent = sub;
    row.appendChild(label);

    const boxes = document.createElement('div');
    boxes.className = 'orbital-boxes';

    orb[sub].forEach((box, i) => {
      const b = document.createElement('div');
      b.className = 'orbital-box';
      const hasUp   = box.up > 0;
      const hasDown = box.down > 0;
      if (hasUp && hasDown) b.classList.add('has-both');
      else if (hasUp) b.classList.add('has-up');
      else b.classList.add('empty');

      // Up arrow
      const up = document.createElement('div');
      up.className = 'spin-arrow up';
      up.textContent = '↑';
      if (!hasUp) { up.classList.add('ghost'); }

      // Down arrow
      const dn = document.createElement('div');
      dn.className = 'spin-arrow down';
      dn.textContent = '↑'; // rotated via CSS
      if (!hasDown) { dn.classList.add('ghost'); }

      b.appendChild(up);
      b.appendChild(dn);
      boxes.appendChild(b);
    });

    row.appendChild(boxes);
    container.appendChild(row);
  });
}

/* ── 5. PERIODIC TABLE ── */
function buildPeriodicTable() {
  const container = document.getElementById('pt-grid');
  if (!container) return;

  // Full 7-period, 18-group grid layout with special rows for f-block
  const layout = [
    // period 1
    [{Z:1,sym:'H'}, null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null, {Z:2,sym:'He'}],
    // period 2
    [{Z:3,sym:'Li'},{Z:4,sym:'Be'}, null,null,null,null,null,null,null,null,null,null, {Z:5,sym:'B'},{Z:6,sym:'C'},{Z:7,sym:'N'},{Z:8,sym:'O'},{Z:9,sym:'F'},{Z:10,sym:'Ne'}],
    // period 3
    [{Z:11,sym:'Na'},{Z:12,sym:'Mg'}, null,null,null,null,null,null,null,null,null,null, {Z:13,sym:'Al'},{Z:14,sym:'Si'},{Z:15,sym:'P'},{Z:16,sym:'S'},{Z:17,sym:'Cl'},{Z:18,sym:'Ar'}],
    // period 4
    [{Z:19,sym:'K'},{Z:20,sym:'Ca'},{Z:21,sym:'Sc'},{Z:22,sym:'Ti'},{Z:23,sym:'V'},{Z:24,sym:'Cr'},{Z:25,sym:'Mn'},{Z:26,sym:'Fe'},{Z:27,sym:'Co'},{Z:28,sym:'Ni'},{Z:29,sym:'Cu'},{Z:30,sym:'Zn'},{Z:31,sym:'Ga'},{Z:32,sym:'Ge'},{Z:33,sym:'As'},{Z:34,sym:'Se'},{Z:35,sym:'Br'},{Z:36,sym:'Kr'}],
    // period 5
    [{Z:37,sym:'Rb'},{Z:38,sym:'Sr'},{Z:39,sym:'Y'},{Z:40,sym:'Zr'},{Z:41,sym:'Nb'},{Z:42,sym:'Mo'},{Z:43,sym:'Tc'},{Z:44,sym:'Ru'},{Z:45,sym:'Rh'},{Z:46,sym:'Pd'},{Z:47,sym:'Ag'},{Z:48,sym:'Cd'},{Z:49,sym:'In'},{Z:50,sym:'Sn'},{Z:51,sym:'Sb'},{Z:52,sym:'Te'},{Z:53,sym:'I'},{Z:54,sym:'Xe'}],
    // period 6 (includes lanthanides handled separately)
    [{Z:55,sym:'Cs'},{Z:56,sym:'Ba'}, {Z:null,sym:'La-Lu'}, {Z:72,sym:'Hf'},{Z:73,sym:'Ta'},{Z:74,sym:'W'},{Z:75,sym:'Re'},{Z:76,sym:'Os'},{Z:77,sym:'Ir'},{Z:78,sym:'Pt'},{Z:79,sym:'Au'},{Z:80,sym:'Hg'},{Z:81,sym:'Tl'},{Z:82,sym:'Pb'},{Z:83,sym:'Bi'},{Z:84,sym:'Po'},{Z:85,sym:'At'},{Z:86,sym:'Rn'}],
  ];

  // Build known element sym → data map
  const elemMap = {};
  Object.entries(ELEMENTS).forEach(([sym, data]) => {
    elemMap[sym] = { ...data, sym };
  });

  const tooltip = document.getElementById('pt-tooltip');

  function buildRow(row) {
    row.forEach(cell => {
      const el = document.createElement('div');
      if (!cell) {
        el.className = 'pt-cell pt-spacer';
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.cursor = 'default';
        container.appendChild(el);
        return;
      }
      if (cell.sym === 'La-Lu') {
        el.className = 'pt-cell';
        el.style.background = 'rgba(247,131,172,0.15)';
        el.style.border = '1px dashed rgba(247,131,172,0.4)';
        el.style.cursor = 'default';
        el.innerHTML = '<div class="pt-sym" style="font-size:8px;color:#f783ac">La-Lu</div>';
        container.appendChild(el);
        return;
      }
      const data = elemMap[cell.sym];
      if (!data) {
        el.className = 'pt-cell';
        el.style.background = 'rgba(255,255,255,0.03)';
        el.style.borderColor = 'rgba(255,255,255,0.1)';
        el.innerHTML = `<div class="pt-num">${cell.Z||''}</div><div class="pt-sym">${cell.sym}</div>`;
        container.appendChild(el);
        return;
      }

      const catColor = CATEGORY_COLORS[data.category] || '#888';
      el.className = 'pt-cell';
      el.dataset.sym = cell.sym;
      el.dataset.mag = data.magnetic;
      el.style.background = hexToRgba(catColor, 0.12);
      el.style.borderColor = hexToRgba(catColor, 0.3);

      el.innerHTML = `
        <div class="pt-num">${data.Z}</div>
        <div class="pt-sym" style="color:${catColor}">${cell.sym}</div>
        <div class="pt-name">${data.name}</div>
      `;

      // Hover tooltip
      el.addEventListener('mouseenter', (e) => {
        tooltip.classList.add('visible');
        const magLabel = data.magnetic === 'ferromagnetic' ? '강자성' :
                         data.magnetic === 'diamagnetic'   ? '반자성' : '상자성';
        const magColor = data.magnetic === 'ferromagnetic' ? '#ef4444' :
                         data.magnetic === 'diamagnetic'   ? '#3b82f6' : '#f59e0b';
        tooltip.innerHTML = `
          <div class="tooltip-sym" style="color:${catColor}">${cell.sym}</div>
          <div class="tooltip-name">${data.name} (${data.nameEn})</div>
          <div class="tooltip-config">${data.config}</div>
          <div style="margin-top:6px;display:flex;align-items:center;gap:6px">
            <span style="width:8px;height:8px;border-radius:50%;background:${magColor};display:inline-block;box-shadow:0 0 6px ${magColor}"></span>
            <span style="font-size:12px;color:${magColor}">${magLabel}</span>
          </div>
          <div style="margin-top:4px;font-size:11px;color:#94a3b8">홀전자 수: ${data.unpaired}개</div>
        `;
      });
      el.addEventListener('mousemove', (e) => {
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top  = (e.clientY - 10) + 'px';
      });
      el.addEventListener('mouseleave', () => tooltip.classList.remove('visible'));

      // Click → detail
      el.addEventListener('click', () => showElementDetail(cell.sym, data));

      container.appendChild(el);
    });
  }

  layout.forEach(row => buildRow(row));
}

function showElementDetail(sym, data) {
  const panel = document.getElementById('elem-detail-panel');
  if (!panel) return;
  panel.style.display = 'block';

  const magLabel = data.magnetic === 'ferromagnetic' ? '강자성체' :
                   data.magnetic === 'diamagnetic'   ? '반자성체' : '상자성체';
  const magClass = data.magnetic === 'ferromagnetic' ? 'ferro' :
                   data.magnetic === 'diamagnetic'   ? 'dia'   : 'para';
  const catColor  = CATEGORY_COLORS[data.category] || '#888';

  // Orbital visual
  const tempDiv = document.createElement('div');
  renderOrbitals(tempDiv, data);
  const orbHtml = tempDiv.innerHTML;

  // Stat bars
  const maxUnpaired = 8;
  const upPct   = Math.round((data.spinUp / (data.spinUp + data.spinDown + 0.01)) * 100);
  const downPct = 100 - upPct;
  const unpPct  = Math.round((data.unpaired / maxUnpaired) * 100);

  panel.innerHTML = `
    <div class="elem-detail">
      <div class="elem-header">
        <div class="elem-symbol-box" style="background:${hexToRgba(catColor,0.12)};border-color:${hexToRgba(catColor,0.5)}">
          <div class="z">${data.Z}</div>
          <div class="sym" style="color:${catColor}">${sym}</div>
          <div class="nm">${data.name}</div>
        </div>
        <div class="elem-info">
          <h2>${data.name} <span style="font-weight:300;color:#94a3b8;font-size:16px">${data.nameEn}</span></h2>
          <div class="elem-config">${data.config}</div>
          <div class="type-badge ${magClass}">
            <span>●</span> ${magLabel}
          </div>
          <div class="unpaired-count">
            홀전자 (unpaired electron):
            <strong style="color:${magClass==='ferro'?'#ef4444':magClass==='dia'?'#3b82f6':'#f59e0b'}">${data.unpaired}</strong>개
          </div>
          <div class="stat-bar-wrap">
            <div class="stat-bar-row">
              <div class="stat-bar-label" style="color:#ef4444">↑ 스핀업</div>
              <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${Math.round(data.spinUp/(data.spinUp+data.spinDown+0.001)*100)}%;background:#ef4444"></div></div>
              <div class="stat-bar-val">${data.spinUp}</div>
            </div>
            <div class="stat-bar-row">
              <div class="stat-bar-label" style="color:#3b82f6">↓ 스핀다운</div>
              <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${Math.round(data.spinDown/(data.spinUp+data.spinDown+0.001)*100)}%;background:#3b82f6"></div></div>
              <div class="stat-bar-val">${data.spinDown}</div>
            </div>
            <div class="stat-bar-row">
              <div class="stat-bar-label" style="color:#10b981">홀전자</div>
              <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${Math.round(data.unpaired/8*100)}%;background:#10b981"></div></div>
              <div class="stat-bar-val">${data.unpaired}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="orbital-section">
        <h4>분자 오비탈 전자 배치 (최외각 오비탈)</h4>
        <div class="spin-legend">
          <div class="spin-legend-item"><span class="spin-swatch" style="color:#ef4444">↑</span> 스핀업 전자</div>
          <div class="spin-legend-item"><span class="spin-swatch" style="color:#3b82f6;display:inline-block;transform:rotate(180deg)">↑</span> 스핀다운 전자</div>
          <div class="spin-legend-item" style="color:#475569">흐린 화살표 = 빈 자리</div>
        </div>
        <div id="detail-orbitals">${orbHtml}</div>
      </div>

      <div class="note-box">
        ${getMagneticExplanation(data)}
      </div>
    </div>
  `;

  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Highlight selected
  document.querySelectorAll('.pt-cell').forEach(c => c.classList.remove('selected'));
  document.querySelector(`.pt-cell[data-sym="${sym}"]`)?.classList.add('selected');
}

function getMagneticExplanation(data) {
  if (data.magnetic === 'ferromagnetic') {
    return `<strong>🔴 강자성체</strong> — 홀전자 ${data.unpaired}개가 인접 원자들과 <strong>교환 상호작용(exchange interaction)</strong>을 통해 같은 방향으로 자발적으로 정렬됩니다. 외부 자기장 없이도 자성을 유지하며 자기 구역(magnetic domain)을 형성합니다. 퀴리 온도 이상에서는 열 에너지가 정렬을 파괴해 상자성으로 전환됩니다.`;
  } else if (data.magnetic === 'diamagnetic') {
    return `<strong>🔵 반자성체</strong> — 홀전자가 ${data.unpaired}개로 모든 전자가 쌍을 이루거나 실질적 자기 모멘트가 0에 가깝습니다. 외부 자기장이 가해지면 <strong>렌츠의 법칙</strong>에 따라 유도된 자기 모멘트가 외부 자기장과 반대 방향을 형성하여 자기장에서 약하게 밀려납니다.`;
  } else {
    return `<strong>🟡 상자성체</strong> — 홀전자 ${data.unpaired}개가 존재하지만 원자들 사이의 교환 상호작용이 약해 자발적 정렬이 일어나지 않습니다. 외부 자기장이 가해지면 부분적으로 자기장 방향으로 정렬되어 약한 인력을 나타냅니다. 외부 자기장 제거 시 자성이 사라집니다.`;
  }
}

/* ── 6. FILTER & SEARCH ── */
function initFilter() {
  document.querySelectorAll('.pt-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pt-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterTable(btn.dataset.filter);
    });
  });

  const searchInput = document.getElementById('pt-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      document.querySelectorAll('.pt-cell[data-sym]').forEach(cell => {
        const sym = cell.dataset.sym?.toLowerCase() || '';
        const data = ELEMENTS[cell.dataset.sym];
        const name = data ? (data.name + data.nameEn).toLowerCase() : '';
        if (!q || sym.includes(q) || name.includes(q)) {
          cell.classList.remove('dimmed');
        } else {
          cell.classList.add('dimmed');
        }
      });
    });
  }
}

function filterTable(filter) {
  document.querySelectorAll('.pt-cell[data-sym]').forEach(cell => {
    const mag = cell.dataset.mag;
    if (filter === 'all' || !filter) {
      cell.classList.remove('dimmed');
    } else {
      if (mag === filter) cell.classList.remove('dimmed');
      else cell.classList.add('dimmed');
    }
  });
}

/* ── 7. DOMAIN TOGGLES ── */
let simFerro, simDia, simPara;

function initDomainSims() {
  simFerro = new DomainSimulation('canvas-ferro', 'ferro');
  simDia   = new DomainSimulation('canvas-dia',   'dia');
  simPara  = new DomainSimulation('canvas-para',  'para');

  document.getElementById('toggle-ferro')?.addEventListener('click', function() {
    const on = this.classList.toggle('on');
    this.textContent = on ? '🧲 자기장 제거' : '🧲 자기장 인가';
    simFerro.setExternal(on);
  });
  document.getElementById('toggle-dia')?.addEventListener('click', function() {
    const on = this.classList.toggle('on');
    this.classList.toggle('dia', on);
    this.textContent = on ? '🧲 자기장 제거' : '🧲 자기장 인가';
    simDia.setExternal(on);
  });
  document.getElementById('toggle-para')?.addEventListener('click', function() {
    const on = this.classList.toggle('on');
    this.textContent = on ? '🧲 자기장 제거' : '🧲 자기장 인가';
    simPara.setExternal(on);
  });
}

/* ── 8. HUND'S RULE DEMO ── */
function renderHundDemo() {
  const container = document.getElementById('hund-demo-container');
  if (!container) return;

  // Show carbon filling step by step
  const steps = [
    { label:'2p¹', boxes:[{up:1,down:0},{up:0,down:0},{up:0,down:0}], desc:"첫 전자: 훈트 규칙에 따라 빈 오비탈에 스핀업으로 배치" },
    { label:'2p²', boxes:[{up:1,down:0},{up:1,down:0},{up:0,down:0}], desc:"두 번째 전자: 이미 채워진 오비탈이 아닌 다른 빈 오비탈에 같은 스핀(업)으로 배치 → 홀전자 2개" },
    { label:'2p³', boxes:[{up:1,down:0},{up:1,down:0},{up:1,down:0}], desc:"세 번째 전자: 세 오비탈 모두 홀전자(질소처럼) → 최대 홀전자 3개" },
    { label:'2p⁴', boxes:[{up:1,down:1},{up:1,down:0},{up:1,down:0}], desc:"네 번째 전자: 이제 쌍을 이뤄야 함 → 홀전자 2개 (산소)" },
  ];

  steps.forEach((step, i) => {
    const div = document.createElement('div');
    div.className = 'hund-step';
    const boxesHtml = step.boxes.map(b => `
      <div class="orbital-box ${b.up&&b.down?'has-both':b.up?'has-up':'empty'}">
        <div class="spin-arrow up ${b.up?'':'ghost'}">↑</div>
        <div class="spin-arrow down ${b.down?'':'ghost'}" style="transform:rotate(180deg)">↑</div>
      </div>
    `).join('');
    div.innerHTML = `
      <div class="hund-step-num">STEP ${i+1} — ${step.label}</div>
      <h4>p 오비탈 배치</h4>
      <div class="orbital-boxes" style="margin-bottom:10px">${boxesHtml}</div>
      <p>${step.desc}</p>
    `;
    container.appendChild(div);
  });
}

/* ── HELPERS ── */
function hexToRgba(hex, alpha) {
  if (!hex || hex[0] !== '#') return `rgba(100,100,100,${alpha})`;
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/* ── INIT ── */
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initTabs();
  buildPeriodicTable();
  initFilter();
  initDomainSims();
  renderHundDemo();
});