(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PALETTE = [
    { name: 'Blue', fill: '#dbeafe', stroke: '#2563eb', text: '#1e3a8a' },
    { name: 'Indigo', fill: '#e0e7ff', stroke: '#4f46e5', text: '#312e81' },
    { name: 'Teal', fill: '#ccfbf1', stroke: '#0d9488', text: '#134e4a' },
    { name: 'Emerald', fill: '#d1fae5', stroke: '#059669', text: '#064e3b' },
    { name: 'Amber', fill: '#fef3c7', stroke: '#d97706', text: '#78350f' },
    { name: 'Rose', fill: '#ffe4e6', stroke: '#e11d48', text: '#881337' },
    { name: 'Purple', fill: '#f3e8ff', stroke: '#9333ea', text: '#581c87' },
    { name: 'Slate', fill: '#f1f5f9', stroke: '#475569', text: '#0f172a' },
    { name: 'Sky', fill: '#e0f2fe', stroke: '#0284c7', text: '#0c4a6e' },
    { name: 'Orange', fill: '#ffedd5', stroke: '#ea580c', text: '#7c2d12' },
    { name: 'Lime', fill: '#ecfccb', stroke: '#65a30d', text: '#365314' },
    { name: 'Dark', fill: '#1e293b', stroke: '#0f172a', text: '#f8fafc' },
  ];

  // Dark-mode adjusted fills for readability
  const DARK_PALETTE = [
    { fill: '#172554', stroke: '#60a5fa', text: '#dbeafe' },
    { fill: '#1e1b4b', stroke: '#818cf8', text: '#e0e7ff' },
    { fill: '#042f2e', stroke: '#2dd4bf', text: '#ccfbf1' },
    { fill: '#022c22', stroke: '#34d399', text: '#d1fae5' },
    { fill: '#451a03', stroke: '#fbbf24', text: '#fef3c7' },
    { fill: '#4c0519', stroke: '#fb7185', text: '#ffe4e6' },
    { fill: '#3b0764', stroke: '#c084fc', text: '#f3e8ff' },
    { fill: '#1e293b', stroke: '#94a3b8', text: '#f1f5f9' },
    { fill: '#082f49', stroke: '#38bdf8', text: '#e0f2fe' },
    { fill: '#431407', stroke: '#fb923c', text: '#ffedd5' },
    { fill: '#1a2e05', stroke: '#a3e635', text: '#ecfccb' },
    { fill: '#0f172a', stroke: '#cbd5e1', text: '#f8fafc' },
  ];

  const DEFAULT_SAMPLE = () => ({
    nodes: [
      { id: 'n1', shape: 'circle', x: 0, y: 0, r: 52, color: 0, label: 'Alex', note: 'Product Lead' },
      { id: 'n2', shape: 'circle', x: -260, y: -120, r: 48, color: 2, label: 'Maya', note: 'Designer' },
      { id: 'n3', shape: 'circle', x: -260, y: 130, r: 48, color: 4, label: 'Sam', note: 'Engineer' },
      { id: 'n4', shape: 'rect', x: 0, y: -210, r: 54, color: 5, label: 'Design System', note: 'Shared Library' },
      { id: 'n5', shape: 'rect', x: 280, y: -110, r: 54, color: 1, label: 'Mobile App', note: 'Project' },
      { id: 'n6', shape: 'rect', x: 280, y: 130, r: 52, color: 3, label: 'Q4 Launch', note: 'Milestone' },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', label: 'works with', dir: 'both', style: 'solid' },
      { id: 'e2', from: 'n1', to: 'n3', label: 'manages', dir: 'forward', style: 'solid' },
      { id: 'e3', from: 'n1', to: 'n5', label: 'owns', dir: 'forward', style: 'solid' },
      { id: 'e4', from: 'n1', to: 'n6', label: 'targets', dir: 'forward', style: 'solid' },
      { id: 'e5', from: 'n2', to: 'n4', label: 'maintains', dir: 'forward', style: 'solid' },
      { id: 'e6', from: 'n4', to: 'n5', label: 'powers', dir: 'forward', style: 'dashed' },
      { id: 'e7', from: 'n5', to: 'n6', label: 'ships in', dir: 'forward', style: 'dashed' },
      { id: 'e8', from: 'n3', to: 'n6', label: 'builds', dir: 'forward', style: 'solid' },
    ],
  });

  // --- State ---
  let state = {
    nodes: [],
    edges: [],
  };

  let view = { x: 0, y: 0, zoom: 1 };
  let mode = 'select'; // 'select' | 'connect'
  let selection = null; // { type: 'node' | 'edge', id: string } | null
  let snapToGrid = false;
  let theme = 'light';
  let font = 'excalifont';
  let physicsOn = false;
  let physicsRAF = null;
  const velocities = new Map(); // id -> { vx, vy }

  let history = [];
  let historyIndex = -1;
  let idCounter = 100;

  // Interaction state
  let drag = null;
  // drag can be:
  // { kind: 'pan', startX, startY, originX, originY }
  // { kind: 'node', id, offsetX, offsetY, moved, startSnapshot }
  // { kind: 'connect', fromId, hoverId }

  // --- DOM refs ---
  const appEl = document.getElementById('app');
  const svg = document.getElementById('canvas');
  const world = document.getElementById('world');
  const dotGrid = document.getElementById('dot-grid');
  const edgesLayer = document.getElementById('edges-layer');
  const nodesLayer = document.getElementById('nodes-layer');
  const draftEdge = document.getElementById('draft-edge');

  const btnSelect = document.getElementById('btn-select');
  const btnConnect = document.getElementById('btn-connect');
  const btnAddCircle = document.getElementById('btn-add-circle');
  const btnAddRect = document.getElementById('btn-add-rect');
  const btnPhysics = document.getElementById('btn-physics');
  const btnUndo = document.getElementById('btn-undo');
  const btnRedo = document.getElementById('btn-redo');
  const btnShare = document.getElementById('btn-share');
  const btnMenu = document.getElementById('btn-menu');
  const moreMenu = document.getElementById('more-menu');
  const btnTheme = document.getElementById('btn-theme');
  const btnSnap = document.getElementById('btn-snap');
  const snapStatus = document.getElementById('snap-status');
  const btnLoadSample = document.getElementById('btn-load-sample');
  const btnExportSvg = document.getElementById('btn-export-svg');
  const btnClear = document.getElementById('btn-clear');

  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnFit = document.getElementById('btn-fit');

  const inspector = document.getElementById('inspector');
  const inspectorTitle = document.getElementById('inspector-title');
  const inspectorClose = document.getElementById('inspector-close');
  const nodeFields = document.getElementById('node-fields');
  const edgeFields = document.getElementById('edge-fields');
  const nodeLabelInput = document.getElementById('node-label');
  const nodeNoteInput = document.getElementById('node-note');
  const nodeSizeInput = document.getElementById('node-size');
  const colorSwatches = document.getElementById('color-swatches');
  const shapeCircleBtn = document.getElementById('shape-circle');
  const shapeRectBtn = document.getElementById('shape-rect');
  const btnNodeConnect = document.getElementById('btn-node-connect');
  const btnNodeDelete = document.getElementById('btn-node-delete');

  const edgeLabelInput = document.getElementById('edge-label');
  const btnEdgeDelete = document.getElementById('btn-edge-delete');
  const toastEl = document.getElementById('toast');
  const inlineEditor = document.getElementById('inline-editor');

  // --- Helpers ---
  function nextId(prefix) {
    idCounter += 1;
    let candidate = `${prefix}${idCounter}`;
    while (
      state.nodes.some((n) => n.id === candidate) ||
      state.edges.some((e) => e.id === candidate)
    ) {
      idCounter += 1;
      candidate = `${prefix}${idCounter}`;
    }
    return candidate;
  }

  function cloneState(s = state) {
    return {
      nodes: s.nodes.map((n) => ({ ...n })),
      edges: s.edges.map((e) => ({ ...e })),
    };
  }

  function pushHistory(snapshot = cloneState()) {
    // Discard redo tail
    if (historyIndex < history.length - 1) {
      history = history.slice(0, historyIndex + 1);
    }
    history.push(snapshot);
    if (history.length > 60) {
      history.shift();
    } else {
      historyIndex += 1;
    }
    updateHistoryButtons();
    syncUrlHash();
  }

  function updateHistoryButtons() {
    btnUndo.disabled = historyIndex <= 0;
    btnRedo.disabled = historyIndex >= history.length - 1;
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    state = cloneState(history[historyIndex]);
    validateSelection();
    render();
    updateHistoryButtons();
    syncUrlHash();
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex += 1;
    state = cloneState(history[historyIndex]);
    validateSelection();
    render();
    updateHistoryButtons();
    syncUrlHash();
  }

  function validateSelection() {
    if (!selection) return;
    if (selection.type === 'node' && !getNode(selection.id)) selection = null;
    if (selection.type === 'edge' && !getEdge(selection.id)) selection = null;
  }

  function getNode(id) {
    return state.nodes.find((n) => n.id === id);
  }

  function getEdge(id) {
    return state.edges.find((e) => e.id === id);
  }

  function getColor(idx) {
    const i = ((idx || 0) % PALETTE.length + PALETTE.length) % PALETTE.length;
    return theme === 'dark' ? DARK_PALETTE[i] : PALETTE[i];
  }

  function rectDimensions(node) {
    const w = Math.max(116, node.r * 2.5);
    const h = Math.max(58, node.r * 1.25);
    return { w, h, hw: w / 2, hh: h / 2 };
  }

  function snap(val) {
    return snapToGrid ? Math.round(val / 24) * 24 : val;
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // --- Base64URL Serialization ---
  function encodeGraphToBase64Url(data) {
    // Compact representation to keep URLs neat
    const payload = {
      v: 1,
      n: data.nodes.map((n) => [
        n.id,
        n.shape === 'rect' ? 1 : 0,
        Math.round(n.x),
        Math.round(n.y),
        Math.round(n.r),
        n.color || 0,
        n.label || '',
        n.note || '',
      ]),
      e: data.edges.map((e) => [
        e.id,
        e.from,
        e.to,
        e.label || '',
        e.dir === 'none' ? 0 : e.dir === 'both' ? 2 : 1,
        e.style === 'dashed' ? 1 : 0,
      ]),
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeBase64UrlToGraph(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const payload = JSON.parse(json);

    // Support both compact v1 format and plain { nodes, edges }
    if (payload && Array.isArray(payload.n) && Array.isArray(payload.e)) {
      const nodes = payload.n.map((arr) => ({
        id: String(arr[0]),
        shape: arr[1] === 1 ? 'rect' : 'circle',
        x: Number(arr[2]) || 0,
        y: Number(arr[3]) || 0,
        r: Math.max(30, Math.min(120, Number(arr[4]) || 48)),
        color: Number(arr[5]) || 0,
        label: String(arr[6] ?? ''),
        note: String(arr[7] ?? ''),
      }));
      const nodeIds = new Set(nodes.map((n) => n.id));
      const edges = payload.e
        .filter((arr) => nodeIds.has(String(arr[1])) && nodeIds.has(String(arr[2])))
        .map((arr) => ({
          id: String(arr[0]),
          from: String(arr[1]),
          to: String(arr[2]),
          label: String(arr[3] ?? ''),
          dir: arr[4] === 0 ? 'none' : arr[4] === 2 ? 'both' : 'forward',
          style: arr[5] === 1 ? 'dashed' : 'solid',
        }));
      return { nodes, edges };
    }

    if (payload && Array.isArray(payload.nodes) && Array.isArray(payload.edges)) {
      return payload;
    }
    throw new Error('Invalid graph format');
  }

  function syncUrlHash() {
    try {
      const encoded = encodeGraphToBase64Url(state);
      const newHash = `#g=${encoded}`;
      if (window.location.hash !== newHash) {
        history.replaceState(null, '', newHash);
      }
    } catch (err) {
      // Ignore if environment forbids replaceState
    }
  }

  function loadFromUrlHash() {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#g=')) return false;
    const encoded = hash.slice(3);
    if (!encoded) return false;
    try {
      const decoded = decodeBase64UrlToGraph(encoded);
      state = decoded;
      return true;
    } catch (err) {
      showToast('Could not load URL data — showing sample');
      return false;
    }
  }

  // --- Coordinate Conversion ---
  function screenToWorld(clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - view.x) / view.zoom,
      y: (sy - view.y) / view.zoom,
    };
  }

  function worldToScreen(wx, wy) {
    const rect = svg.getBoundingClientRect();
    return {
      x: rect.left + wx * view.zoom + view.x,
      y: rect.top + wy * view.zoom + view.y,
    };
  }

  function applyView() {
    world.setAttribute('transform', `translate(${view.x}, ${view.y}) scale(${view.zoom})`);
    const step = 24 * view.zoom;
    if (step >= 6) {
      dotGrid.setAttribute('width', step);
      dotGrid.setAttribute('height', step);
      dotGrid.setAttribute('patternTransform', `translate(${view.x % step}, ${view.y % step})`);
      dotGrid.style.opacity = '1';
    } else {
      dotGrid.style.opacity = '0';
    }
    btnZoomReset.textContent = `${Math.round(view.zoom * 100)}%`;
  }

  function zoomAt(clientX, clientY, factor) {
    const rect = svg.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const nextZoom = Math.min(3.5, Math.max(0.22, view.zoom * factor));
    const ratio = nextZoom / view.zoom;
    view.x = sx - (sx - view.x) * ratio;
    view.y = sy - (sy - view.y) * ratio;
    view.zoom = nextZoom;
    applyView();
  }

  function fitToView() {
    const rect = svg.getBoundingClientRect();
    if (state.nodes.length === 0) {
      view.x = rect.width / 2;
      view.y = rect.height / 2;
      view.zoom = 1;
      applyView();
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of state.nodes) {
      const hw = n.shape === 'rect' ? rectDimensions(n).hw : n.r;
      const hh = n.shape === 'rect' ? rectDimensions(n).hh : n.r;
      minX = Math.min(minX, n.x - hw);
      minY = Math.min(minY, n.y - hh);
      maxX = Math.max(maxX, n.x + hw);
      maxY = Math.max(maxY, n.y + hh);
    }

    const pad = 96;
    const bw = Math.max(100, maxX - minX + pad * 2);
    const bh = Math.max(100, maxY - minY + pad * 2);
    const zoom = Math.min(1.4, Math.max(0.25, Math.min(rect.width / bw, rect.height / bh)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    view.zoom = zoom;
    view.x = rect.width / 2 - cx * zoom;
    view.y = rect.height / 2 - cy * zoom;
    applyView();
  }

  // --- Geometry: exact boundary intersection ---
  function shapeBoundaryPoint(node, targetX, targetY) {
    const dx = targetX - node.x;
    const dy = targetY - node.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.001) return { x: node.x, y: node.y };

    if (node.shape === 'rect') {
      const { hw, hh } = rectDimensions(node);
      const scaleX = dx !== 0 ? hw / Math.abs(dx) : Infinity;
      const scaleY = dy !== 0 ? hh / Math.abs(dy) : Infinity;
      const t = Math.min(scaleX, scaleY);
      return { x: node.x + dx * t, y: node.y + dy * t };
    }

    // Circle
    return {
      x: node.x + (dx / dist) * node.r,
      y: node.y + (dy / dist) * node.r,
    };
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function splitLines(text) {
    return String(text ?? '')
      .replace(/\\n/g, '\n')
      .split(/\r?\n/);
  }

  function appendMultilineText(textEl, lines, x, firstLineY, lineHeight) {
    lines.forEach((line, idx) => {
      const tspan = svgEl('tspan', {
        x,
        y: firstLineY + idx * lineHeight,
      });
      tspan.textContent = line.length > 0 ? line : '\u00A0';
      textEl.appendChild(tspan);
    });
  }

  // --- Rendering ---
  function render() {
    renderEdges();
    renderNodes();
    updateInspector();
  }

  function renderEdges() {
    edgesLayer.innerHTML = '';

    // Group parallel edges between the same unordered pair so we can curve them apart
    const pairCounts = new Map();
    const pairIndex = new Map();
    for (const e of state.edges) {
      const key = e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`;
      pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
    }

    for (const edge of state.edges) {
      const a = getNode(edge.from);
      const b = getNode(edge.to);
      if (!a || !b || a.id === b.id) continue;

      const key = edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
      const count = pairCounts.get(key) || 1;
      const idx = pairIndex.get(key) || 0;
      pairIndex.set(key, idx + 1);

      const isSelected = selection && selection.type === 'edge' && selection.id === edge.id;
      const g = svgEl('g', {
        class: `edge-group${isSelected ? ' selected' : ''}`,
        'data-edge-id': edge.id,
      });

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;

      // Curvature offset for parallel edges
      let curveOffset = 0;
      if (count > 1) {
        const sign = edge.from < edge.to ? 1 : -1;
        curveOffset = (idx - (count - 1) / 2) * 34 * sign;
      }

      const midX = (a.x + b.x) / 2 + nx * curveOffset;
      const midY = (a.y + b.y) / 2 + ny * curveOffset;

      const p1 = shapeBoundaryPoint(a, count > 1 ? midX : b.x, count > 1 ? midY : b.y);
      const p2 = shapeBoundaryPoint(b, count > 1 ? midX : a.x, count > 1 ? midY : a.y);

      const d =
        count > 1
          ? `M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`
          : `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;

      const hit = svgEl('path', { d, class: 'edge-hit' });
      const line = svgEl('path', {
        d,
        class: `edge-line${edge.style === 'dashed' ? ' dashed' : ''}`,
      });

      const markerId = isSelected ? 'url(#arrow-end-selected)' : 'url(#arrow-end)';
      if (edge.dir === 'forward' || edge.dir === 'both') {
        line.setAttribute('marker-end', markerId);
      }
      if (edge.dir === 'both') {
        line.setAttribute('marker-start', markerId);
      }

      g.appendChild(hit);
      g.appendChild(line);

      if (edge.label) {
        const lines = splitLines(edge.label);
        const lineHeight = 14;
        const longest = lines.reduce((m, l) => Math.max(m, l.length), 0);
        const lx = count > 1 ? 0.25 * p1.x + 0.5 * midX + 0.25 * p2.x : (p1.x + p2.x) / 2;
        const ly = count > 1 ? 0.25 * p1.y + 0.5 * midY + 0.25 * p2.y : (p1.y + p2.y) / 2;
        const labelW = Math.max(36, longest * 7.2 + 16);
        const labelH = Math.max(20, lines.length * lineHeight + 8);
        const bg = svgEl('rect', {
          x: lx - labelW / 2,
          y: ly - labelH / 2,
          width: labelW,
          height: labelH,
          rx: 6,
          class: 'edge-label-bg',
        });
        const text = svgEl('text', {
          x: lx,
          y: ly,
          class: 'edge-label',
        });
        const firstY = ly - ((lines.length - 1) * lineHeight) / 2;
        appendMultilineText(text, lines, lx, firstY, lineHeight);
        g.appendChild(bg);
        g.appendChild(text);
      }

      edgesLayer.appendChild(g);
    }
  }

  function renderNodes() {
    nodesLayer.innerHTML = '';

    for (const node of state.nodes) {
      const isSelected = selection && selection.type === 'node' && selection.id === node.id;
      const isTarget = drag && drag.kind === 'connect' && drag.hoverId === node.id && drag.fromId !== node.id;
      const col = getColor(node.color);

      const g = svgEl('g', {
        class: `node-group${isSelected ? ' selected' : ''}${isTarget ? ' connect-target' : ''}`,
        transform: `translate(${node.x}, ${node.y})`,
        'data-node-id': node.id,
      });

      let handleX = node.r;
      if (node.shape === 'rect') {
        const { w, h, hw, hh } = rectDimensions(node);
        handleX = hw;
        const rect = svgEl('rect', {
          x: -hw,
          y: -hh,
          width: w,
          height: h,
          rx: 12,
          class: 'node-shape',
          fill: col.fill,
          stroke: col.stroke,
        });
        g.appendChild(rect);
      } else {
        const circle = svgEl('circle', {
          cx: 0,
          cy: 0,
          r: node.r,
          class: 'node-shape',
          fill: col.fill,
          stroke: col.stroke,
        });
        g.appendChild(circle);
      }

      const labelLines = splitLines(node.label || 'Untitled');
      const noteRaw = node.note && node.note.trim() ? node.note : '';
      const noteLines = noteRaw ? splitLines(noteRaw) : [];
      const labelLineH = 16;
      const noteLineH = 13.5;
      const gap = noteLines.length > 0 ? 5 : 0;

      const labelBlockH = labelLines.length * labelLineH;
      const noteBlockH = noteLines.length * noteLineH;
      const totalH = labelBlockH + gap + noteBlockH;
      const topY = -totalH / 2;

      const label = svgEl('text', {
        x: 0,
        y: 0,
        class: 'node-label',
        fill: col.text,
      });
      appendMultilineText(label, labelLines, 0, topY + labelLineH / 2, labelLineH);
      g.appendChild(label);

      if (noteLines.length > 0) {
        const note = svgEl('text', {
          x: 0,
          y: 0,
          class: 'node-note',
          fill: col.text,
        });
        appendMultilineText(note, noteLines, 0, topY + labelBlockH + gap + noteLineH / 2, noteLineH);
        g.appendChild(note);
      }

      // Quick-connect handle dot on right edge
      const handle = svgEl('circle', {
        cx: handleX,
        cy: 0,
        r: 6.5,
        class: 'connect-handle',
        'data-connect-from': node.id,
      });
      const title = svgEl('title');
      title.textContent = 'Drag to connect to another shape';
      handle.appendChild(title);
      g.appendChild(handle);

      nodesLayer.appendChild(g);
    }
  }

  function updateInspector() {
    if (!selection) {
      inspector.hidden = true;
      return;
    }

    if (selection.type === 'node') {
      const node = getNode(selection.id);
      if (!node) {
        inspector.hidden = true;
        return;
      }
      inspector.hidden = false;
      inspectorTitle.textContent = node.shape === 'rect' ? 'Rectangle' : 'Circle';
      nodeFields.hidden = false;
      edgeFields.hidden = true;

      if (document.activeElement !== nodeLabelInput) nodeLabelInput.value = node.label || '';
      if (document.activeElement !== nodeNoteInput) nodeNoteInput.value = node.note || '';
      nodeSizeInput.value = String(node.r || 48);

      shapeCircleBtn.classList.toggle('active', node.shape !== 'rect');
      shapeRectBtn.classList.toggle('active', node.shape === 'rect');

      Array.from(colorSwatches.children).forEach((btn, idx) => {
        btn.classList.toggle('active', idx === (node.color || 0));
      });
    } else if (selection.type === 'edge') {
      const edge = getEdge(selection.id);
      if (!edge) {
        inspector.hidden = true;
        return;
      }
      inspector.hidden = false;
      inspectorTitle.textContent = 'Connection';
      nodeFields.hidden = true;
      edgeFields.hidden = false;

      if (document.activeElement !== edgeLabelInput) edgeLabelInput.value = edge.label || '';

      edgeFields.querySelectorAll('[data-dir]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.dir === (edge.dir || 'forward'));
      });
      edgeFields.querySelectorAll('[data-style]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.style === (edge.style || 'solid'));
      });
    }
  }

  // --- Color Swatches ---
  function buildSwatches() {
    colorSwatches.innerHTML = '';
    PALETTE.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch';
      btn.title = p.name;
      btn.style.background = p.stroke;
      btn.addEventListener('click', () => {
        if (!selection || selection.type !== 'node') return;
        const node = getNode(selection.id);
        if (!node) return;
        node.color = idx;
        render();
        pushHistory();
      });
      colorSwatches.appendChild(btn);
    });
  }

  // --- Actions ---
  function setMode(nextMode) {
    mode = nextMode;
    btnSelect.classList.toggle('active', mode === 'select');
    btnConnect.classList.toggle('active', mode === 'connect');
    svg.classList.toggle('connecting', mode === 'connect');
  }

  function findFreeSpot(baseX, baseY, minClearance = 135) {
    const isClear = (x, y) =>
      state.nodes.every((n) => Math.hypot(n.x - x, n.y - y) >= minClearance);
    if (isClear(baseX, baseY)) return { x: baseX, y: baseY };
    for (let ring = 1; ring <= 6; ring += 1) {
      const rad = ring * 130;
      const steps = ring * 6;
      for (let i = 0; i < steps; i += 1) {
        const angle = (i / steps) * Math.PI * 2;
        const cx = baseX + Math.cos(angle) * rad;
        const cy = baseY + Math.sin(angle) * rad;
        if (isClear(cx, cy)) return { x: cx, y: cy };
      }
    }
    return { x: baseX + 160, y: baseY + 120 };
  }

  function addNode(shape) {
    const rect = svg.getBoundingClientRect();
    const center = screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
    const pos = findFreeSpot(center.x, center.y);
    const color = Math.floor(Math.random() * 10);
    const node = {
      id: nextId('n'),
      shape,
      x: snap(pos.x),
      y: snap(pos.y),
      r: shape === 'rect' ? 52 : 46,
      color,
      label: shape === 'rect' ? 'Item' : 'Person',
      note: '',
    };
    state.nodes.push(node);
    selection = { type: 'node', id: node.id };
    setMode('select');
    render();
    pushHistory();
    setTimeout(() => {
      nodeLabelInput.focus();
      nodeLabelInput.select();
    }, 10);
  }

  function addEdge(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const edge = {
      id: nextId('e'),
      from: fromId,
      to: toId,
      label: '',
      dir: 'forward',
      style: 'solid',
    };
    state.edges.push(edge);
    selection = { type: 'edge', id: edge.id };
    render();
    pushHistory();
    showToast('Connected! Add a label in the panel');
  }

  function deleteSelection() {
    if (!selection) return;
    if (selection.type === 'node') {
      const id = selection.id;
      state.nodes = state.nodes.filter((n) => n.id !== id);
      state.edges = state.edges.filter((e) => e.from !== id && e.to !== id);
    } else if (selection.type === 'edge') {
      state.edges = state.edges.filter((e) => e.id !== selection.id);
    }
    selection = null;
    render();
    pushHistory();
  }

  // --- Inline Editor ---
  let inlineTarget = null;
  function openInlineEditor(target) {
    inlineTarget = target;
    let screenPos;
    let value = '';
    if (target.type === 'node') {
      const n = getNode(target.id);
      if (!n) return;
      screenPos = worldToScreen(n.x, n.y);
      value = n.label || '';
    } else {
      const e = getEdge(target.id);
      if (!e) return;
      const a = getNode(e.from);
      const b = getNode(e.to);
      if (!a || !b) return;
      screenPos = worldToScreen((a.x + b.x) / 2, (a.y + b.y) / 2);
      value = e.label || '';
    }
    inlineEditor.style.left = `${screenPos.x}px`;
    inlineEditor.style.top = `${screenPos.y}px`;
    inlineEditor.value = value;
    inlineEditor.hidden = false;
    inlineEditor.focus();
    inlineEditor.select();
  }

  function commitInlineEditor(save) {
    if (inlineEditor.hidden || !inlineTarget) return;
    if (save) {
      const val = inlineEditor.value.replace(/\\n/g, '\n').trim();
      if (inlineTarget.type === 'node') {
        const n = getNode(inlineTarget.id);
        if (n && n.label !== val) {
          n.label = val || 'Untitled';
          render();
          pushHistory();
        }
      } else {
        const e = getEdge(inlineTarget.id);
        if (e && e.label !== val) {
          e.label = val;
          render();
          pushHistory();
        }
      }
    }
    inlineEditor.hidden = true;
    inlineTarget = null;
  }

  inlineEditor.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      commitInlineEditor(true);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      commitInlineEditor(false);
    }
  });
  inlineEditor.addEventListener('blur', () => commitInlineEditor(true));

  // --- Pointer Events ---
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 && ev.button !== 1) return;
    moreMenu.hidden = true;
    commitInlineEditor(true);

    const target = ev.target;
    const handleEl = target.closest('[data-connect-from]');
    const nodeEl = target.closest('[data-node-id]');
    const edgeEl = target.closest('[data-edge-id]');

    // Middle mouse always pans
    if (ev.button === 1) {
      ev.preventDefault();
      drag = { kind: 'pan', startX: ev.clientX, startY: ev.clientY, originX: view.x, originY: view.y };
      svg.classList.add('panning');
      svg.setPointerCapture(ev.pointerId);
      return;
    }

    // Start connect from handle
    if (handleEl) {
      ev.stopPropagation();
      const fromId = handleEl.getAttribute('data-connect-from');
      startConnectDrag(fromId, ev);
      return;
    }

    if (nodeEl) {
      ev.stopPropagation();
      const id = nodeEl.getAttribute('data-node-id');
      if (mode === 'connect' || ev.shiftKey) {
        startConnectDrag(id, ev);
        return;
      }
      const node = getNode(id);
      if (!node) return;
      const wp = screenToWorld(ev.clientX, ev.clientY);
      selection = { type: 'node', id };
      drag = {
        kind: 'node',
        id,
        offsetX: wp.x - node.x,
        offsetY: wp.y - node.y,
        moved: false,
      };
      render();
      svg.setPointerCapture(ev.pointerId);
      return;
    }

    if (edgeEl) {
      ev.stopPropagation();
      const id = edgeEl.getAttribute('data-edge-id');
      selection = { type: 'edge', id };
      render();
      return;
    }

    // Empty canvas -> pan & deselect
    selection = null;
    drag = { kind: 'pan', startX: ev.clientX, startY: ev.clientY, originX: view.x, originY: view.y };
    svg.classList.add('panning');
    render();
    svg.setPointerCapture(ev.pointerId);
  });

  function startConnectDrag(fromId, ev) {
    const node = getNode(fromId);
    if (!node) return;
    drag = { kind: 'connect', fromId, hoverId: null };
    const wp = screenToWorld(ev.clientX, ev.clientY);
    draftEdge.setAttribute('x1', node.x);
    draftEdge.setAttribute('y1', node.y);
    draftEdge.setAttribute('x2', wp.x);
    draftEdge.setAttribute('y2', wp.y);
    draftEdge.removeAttribute('hidden');
    svg.setPointerCapture(ev.pointerId);
  }

  svg.addEventListener('pointermove', (ev) => {
    if (!drag) return;

    if (drag.kind === 'pan') {
      view.x = drag.originX + (ev.clientX - drag.startX);
      view.y = drag.originY + (ev.clientY - drag.startY);
      applyView();
      return;
    }

    if (drag.kind === 'node') {
      const node = getNode(drag.id);
      if (!node) return;
      const wp = screenToWorld(ev.clientX, ev.clientY);
      node.x = snap(wp.x - drag.offsetX);
      node.y = snap(wp.y - drag.offsetY);
      velocities.set(node.id, { vx: 0, vy: 0 });
      drag.moved = true;
      renderEdges();
      renderNodes();
      return;
    }

    if (drag.kind === 'connect') {
      const wp = screenToWorld(ev.clientX, ev.clientY);
      const fromNode = getNode(drag.fromId);
      if (!fromNode) return;
      const p1 = shapeBoundaryPoint(fromNode, wp.x, wp.y);
      draftEdge.setAttribute('x1', p1.x);
      draftEdge.setAttribute('y1', p1.y);
      draftEdge.setAttribute('x2', wp.x);
      draftEdge.setAttribute('y2', wp.y);

      // Hit-test node under pointer
      const prevHover = drag.hoverId;
      drag.hoverId = null;
      for (const n of state.nodes) {
        if (n.id === drag.fromId) continue;
        if (n.shape === 'rect') {
          const { hw, hh } = rectDimensions(n);
          if (Math.abs(wp.x - n.x) <= hw && Math.abs(wp.y - n.y) <= hh) {
            drag.hoverId = n.id;
            break;
          }
        } else {
          if (Math.hypot(wp.x - n.x, wp.y - n.y) <= n.r) {
            drag.hoverId = n.id;
            break;
          }
        }
      }
      if (prevHover !== drag.hoverId) renderNodes();
    }
  });

  function endDrag(ev) {
    if (!drag) return;
    if (drag.kind === 'pan') {
      svg.classList.remove('panning');
    } else if (drag.kind === 'node') {
      if (drag.moved) pushHistory();
    } else if (drag.kind === 'connect') {
      draftEdge.setAttribute('hidden', '');
      const { fromId, hoverId } = drag;
      drag = null;
      if (hoverId && hoverId !== fromId) {
        addEdge(fromId, hoverId);
      } else {
        renderNodes();
      }
      if (ev.pointerId !== undefined && svg.hasPointerCapture(ev.pointerId)) {
        svg.releasePointerCapture(ev.pointerId);
      }
      return;
    }
    drag = null;
    if (ev.pointerId !== undefined && svg.hasPointerCapture(ev.pointerId)) {
      svg.releasePointerCapture(ev.pointerId);
    }
  }

  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  svg.addEventListener('dblclick', (ev) => {
    const nodeEl = ev.target.closest('[data-node-id]');
    if (nodeEl) {
      openInlineEditor({ type: 'node', id: nodeEl.getAttribute('data-node-id') });
      return;
    }
    const edgeEl = ev.target.closest('[data-edge-id]');
    if (edgeEl) {
      openInlineEditor({ type: 'edge', id: edgeEl.getAttribute('data-edge-id') });
      return;
    }
    // Double-click empty canvas creates a new circle
    const wp = screenToWorld(ev.clientX, ev.clientY);
    const node = {
      id: nextId('n'),
      shape: 'circle',
      x: snap(wp.x),
      y: snap(wp.y),
      r: 46,
      color: Math.floor(Math.random() * 10),
      label: 'Node',
      note: '',
    };
    state.nodes.push(node);
    selection = { type: 'node', id: node.id };
    render();
    pushHistory();
    openInlineEditor({ type: 'node', id: node.id });
  });

  svg.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.1 : 1 / 1.1;
      zoomAt(ev.clientX, ev.clientY, factor);
    },
    { passive: false }
  );

  // --- Dynamic Force-Directed Physics ---
  function togglePhysics() {
    physicsOn = !physicsOn;
    btnPhysics.classList.toggle('active', physicsOn);
    if (physicsOn) {
      showToast('Dynamic physics enabled — drag shapes around!');
      stepPhysics();
    } else {
      cancelAnimationFrame(physicsRAF);
      physicsRAF = null;
      pushHistory();
    }
  }

  function stepPhysics() {
    if (!physicsOn) return;
    const nodes = state.nodes;
    const kRepel = 26000;
    const idealLen = 210;
    const kSpring = 0.026;
    const kCenter = 0.0028;
    const damping = 0.82;

    for (const n of nodes) {
      if (!velocities.has(n.id)) velocities.set(n.id, { vx: 0, vy: 0 });
    }

    // Repulsion between every pair
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distSq = dx * dx + dy * dy;
        if (distSq < 100) {
          dx = (Math.random() - 0.5) * 10;
          dy = (Math.random() - 0.5) * 10;
          distSq = 100;
        }
        const dist = Math.sqrt(distSq);
        const minDist = a.r + b.r + 50;
        let force = kRepel / distSq;
        if (dist < minDist) force += (minDist - dist) * 0.25;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        const va = velocities.get(a.id);
        const vb = velocities.get(b.id);
        va.vx -= fx;
        va.vy -= fy;
        vb.vx += fx;
        vb.vy += fy;
      }
    }

    // Spring attraction along edges
    for (const e of state.edges) {
      const a = getNode(e.from);
      const b = getNode(e.to);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const stretch = dist - idealLen;
      const fx = (dx / dist) * stretch * kSpring;
      const fy = (dy / dist) * stretch * kSpring;
      const va = velocities.get(a.id);
      const vb = velocities.get(b.id);
      va.vx += fx;
      va.vy += fy;
      vb.vx -= fx;
      vb.vy -= fy;
    }

    // Gentle centering & integrate
    let cx = 0;
    let cy = 0;
    for (const n of nodes) {
      cx += n.x;
      cy += n.y;
    }
    if (nodes.length > 0) {
      cx /= nodes.length;
      cy /= nodes.length;
    }

    for (const n of nodes) {
      if (drag && drag.kind === 'node' && drag.id === n.id) continue;
      const v = velocities.get(n.id);
      v.vx += (cx - n.x) * kCenter;
      v.vy += (cy - n.y) * kCenter;
      v.vx *= damping;
      v.vy *= damping;
      // Clamp velocity
      const speed = Math.hypot(v.vx, v.vy);
      if (speed > 18) {
        v.vx = (v.vx / speed) * 18;
        v.vy = (v.vy / speed) * 18;
      }
      n.x += v.vx;
      n.y += v.vy;
    }

    renderEdges();
    renderNodes();
    physicsRAF = requestAnimationFrame(stepPhysics);
  }

  // --- Toolbar & Inspector Events ---
  btnSelect.addEventListener('click', () => setMode('select'));
  btnConnect.addEventListener('click', () => setMode(mode === 'connect' ? 'select' : 'connect'));
  btnAddCircle.addEventListener('click', () => addNode('circle'));
  btnAddRect.addEventListener('click', () => addNode('rect'));
  btnPhysics.addEventListener('click', togglePhysics);
  btnUndo.addEventListener('click', undo);
  btnRedo.addEventListener('click', redo);

  btnShare.addEventListener('click', async () => {
    const encoded = encodeGraphToBase64Url(state);
    const url = `${window.location.href.split('#')[0]}#g=${encoded}`;
    try {
      history.replaceState(null, '', `#g=${encoded}`);
    } catch (_) {}

    const kb = (url.length / 1024).toFixed(1);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Shareable URL copied (${url.length} chars)`);
    } catch (_) {
      window.prompt('Copy this shareable URL:', url);
    }
  });

  btnMenu.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const isHidden = moreMenu.hidden;
    moreMenu.hidden = !isHidden;
    btnMenu.setAttribute('aria-expanded', String(isHidden));
  });

  document.addEventListener('click', () => {
    if (!moreMenu.hidden) {
      moreMenu.hidden = true;
      btnMenu.setAttribute('aria-expanded', 'false');
    }
  });

  const FONT_NAMES = {
    excalifont: 'Excalifont',
    system: 'Default',
    dimitar: 'DimitarHand',
  };

  moreMenu.querySelectorAll('[data-font]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const next = btn.dataset.font;
      if (!next || next === font) return;
      font = next;
      appEl.setAttribute('data-font', font);
      moreMenu.querySelectorAll('[data-font]').forEach((b) => {
        b.classList.toggle('active', b.dataset.font === font);
      });
      render();
      showToast(`Font switched to ${FONT_NAMES[font] || font}`);
    });
  });

  btnTheme.addEventListener('click', () => {
    theme = theme === 'light' ? 'dark' : 'light';
    appEl.setAttribute('data-theme', theme);
    btnTheme.textContent = theme === 'light' ? 'Toggle Dark Mode' : 'Toggle Light Mode';
    render();
  });

  btnSnap.addEventListener('click', () => {
    snapToGrid = !snapToGrid;
    snapStatus.textContent = snapToGrid ? 'On' : 'Off';
    showToast(`Snap to grid ${snapToGrid ? 'enabled' : 'disabled'}`);
  });

  btnLoadSample.addEventListener('click', () => {
    state = DEFAULT_SAMPLE();
    selection = null;
    render();
    fitToView();
    pushHistory();
    showToast('Loaded sample map');
  });

  btnClear.addEventListener('click', () => {
    if (state.nodes.length === 0) return;
    state = { nodes: [], edges: [] };
    selection = null;
    render();
    pushHistory();
    showToast('Canvas cleared');
  });

  btnExportSvg.addEventListener('click', () => {
    const clone = svg.cloneNode(true);
    const bg = clone.querySelector('#grid-bg');
    if (bg) bg.setAttribute('fill', theme === 'dark' ? '#0b1120' : '#f4f6fa');
    const styleEl = document.createElementNS(SVG_NS, 'style');
    styleEl.textContent = `
      .edge-line { fill: none; stroke: #64748b; stroke-width: 2; }
      .edge-line.dashed { stroke-dasharray: 6 5; }
      .edge-label-bg { fill: #ffffff; stroke: #cbd5e1; stroke-width: 1; }
      .edge-label { font-family: system-ui, sans-serif; font-size: 11px; fill: #0f172a; text-anchor: middle; dominant-baseline: central; }
      .node-label { font-family: system-ui, sans-serif; font-size: 13px; font-weight: 600; text-anchor: middle; dominant-baseline: central; }
      .node-note { font-family: system-ui, sans-serif; font-size: 10.5px; text-anchor: middle; dominant-baseline: central; opacity: 0.78; }
      .connect-handle { display: none; }
      .arrow-head { fill: #64748b; }
    `;
    clone.querySelector('defs').appendChild(styleEl);
    const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'linkmap.svg';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Exported linkmap.svg');
  });

  btnZoomOut.addEventListener('click', () => {
    const rect = svg.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1 / 1.2);
  });
  btnZoomIn.addEventListener('click', () => {
    const rect = svg.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1.2);
  });
  btnZoomReset.addEventListener('click', () => {
    const rect = svg.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 1 / view.zoom);
  });
  btnFit.addEventListener('click', fitToView);

  // Inspector bindings
  inspectorClose.addEventListener('click', () => {
    selection = null;
    render();
  });

  nodeLabelInput.addEventListener('input', () => {
    if (!selection || selection.type !== 'node') return;
    const n = getNode(selection.id);
    if (!n) return;
    n.label = nodeLabelInput.value;
    renderNodes();
  });
  nodeLabelInput.addEventListener('change', () => pushHistory());

  nodeNoteInput.addEventListener('input', () => {
    if (!selection || selection.type !== 'node') return;
    const n = getNode(selection.id);
    if (!n) return;
    n.note = nodeNoteInput.value;
    renderNodes();
  });
  nodeNoteInput.addEventListener('change', () => pushHistory());

  nodeSizeInput.addEventListener('input', () => {
    if (!selection || selection.type !== 'node') return;
    const n = getNode(selection.id);
    if (!n) return;
    n.r = Number(nodeSizeInput.value);
    renderEdges();
    renderNodes();
  });
  nodeSizeInput.addEventListener('change', () => pushHistory());

  shapeCircleBtn.addEventListener('click', () => {
    if (!selection || selection.type !== 'node') return;
    const n = getNode(selection.id);
    if (!n || n.shape === 'circle') return;
    n.shape = 'circle';
    render();
    pushHistory();
  });
  shapeRectBtn.addEventListener('click', () => {
    if (!selection || selection.type !== 'node') return;
    const n = getNode(selection.id);
    if (!n || n.shape === 'rect') return;
    n.shape = 'rect';
    render();
    pushHistory();
  });

  btnNodeConnect.addEventListener('click', () => {
    setMode('connect');
    showToast('Click and drag from this shape to another');
  });

  btnNodeDelete.addEventListener('click', deleteSelection);
  btnEdgeDelete.addEventListener('click', deleteSelection);

  edgeLabelInput.addEventListener('input', () => {
    if (!selection || selection.type !== 'edge') return;
    const e = getEdge(selection.id);
    if (!e) return;
    e.label = edgeLabelInput.value;
    renderEdges();
  });
  edgeLabelInput.addEventListener('change', () => pushHistory());

  edgeFields.querySelectorAll('[data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!selection || selection.type !== 'edge') return;
      const e = getEdge(selection.id);
      if (!e) return;
      e.dir = btn.dataset.dir;
      render();
      pushHistory();
    });
  });

  edgeFields.querySelectorAll('[data-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!selection || selection.type !== 'edge') return;
      const e = getEdge(selection.id);
      if (!e) return;
      e.style = btn.dataset.style;
      render();
      pushHistory();
    });
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (ev) => {
    const inInput =
      ev.target instanceof HTMLInputElement ||
      ev.target instanceof HTMLTextAreaElement;

    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
      if (inInput) return;
      ev.preventDefault();
      if (ev.shiftKey) redo();
      else undo();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
      if (inInput) return;
      ev.preventDefault();
      redo();
      return;
    }

    if (inInput) return;

    const key = ev.key.toLowerCase();
    if (key === 'delete' || key === 'backspace') {
      if (selection) {
        ev.preventDefault();
        deleteSelection();
      }
    } else if (key === 'escape') {
      setMode('select');
      selection = null;
      moreMenu.hidden = true;
      render();
    } else if (key === 'v') {
      setMode('select');
    } else if (key === 'l') {
      setMode(mode === 'connect' ? 'select' : 'connect');
    } else if (key === 'c') {
      addNode('circle');
    } else if (key === 'r') {
      addNode('rect');
    } else if (key === 'p') {
      togglePhysics();
    } else if (key === 'f') {
      fitToView();
    }
  });

  // React to browser hash changes (e.g. user pastes a #g=... URL)
  window.addEventListener('hashchange', () => {
    if (loadFromUrlHash()) {
      selection = null;
      render();
      fitToView();
      pushHistory();
      showToast('Loaded graph from URL');
    }
  });

  // --- Init ---
  buildSwatches();
  const loadedFromUrl = loadFromUrlHash();
  if (!loadedFromUrl) {
    state = DEFAULT_SAMPLE();
  }
  render();
  fitToView();
  pushHistory();

  let lastW = window.innerWidth;
  let lastH = window.innerHeight;
  window.addEventListener('resize', () => {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    view.x += (nw - lastW) / 2;
    view.y += (nh - lastH) / 2;
    lastW = nw;
    lastH = nh;
    applyView();
  });
})();
