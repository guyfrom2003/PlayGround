(() => {
  const svg = document.getElementById('flowerArt');
  const swatchBox = document.getElementById('swatches');
  const palettes = {
    bloom: [
      ['Peony pink','#d98d9b'],['Rosewater','#efc2c1'],['Coral','#df806d'],['Apricot','#edb184'],
      ['Buttercream','#f1d98c'],['Marigold','#dda94f'],['Lilac','#ad9bc5'],['Periwinkle','#9baacb'],
      ['Berry','#a95f78'],['Blush','#f1d9d4'],['Cream','#f7edcf'],['Poppy','#c85e51']
    ],
    garden: [
      ['Sage','#9cab8b'],['Eucalyptus','#78927d'],['Fern','#607e63'],['Moss','#a6a576'],
      ['Olive','#a9a16d'],['Mint','#c4d2b4'],['Deep pine','#506b58'],['Laurel','#819b70'],
      ['Sea glass','#a9c5b7'],['Celadon','#d5dec8'],['Stem green','#718364'],['Lime leaf','#c0bd79']
    ],
    glow: [
      ['Golden hour','#d9ad61'],['Honey','#ebc77f'],['Soft sun','#f0dfa9'],['Terracotta','#c97c61'],
      ['Dusty mauve','#b9838b'],['Warm taupe','#ae9278'],['Sky','#b4c8d1'],['Dusk blue','#718b9b'],
      ['Cocoa','#866c58'],['Paper white','#faf3e6'],['Plum','#88647f'],['Antique rose','#d9a9a2']
    ]
  };
  let activePalette = 'bloom';
  let selected = palettes.bloom[0];
  let history = [];
  let toastTimer;
  const regions = [];
  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, parent = svg) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    parent.appendChild(node);
    return node;
  }
  function region(tag, attrs = {}, label = 'a little shape', parent = svg) {
    const node = el(tag, {...attrs, class: `paint-region ${attrs.class || ''}`.trim(), tabindex: '0', role: 'button', 'aria-label': `${label}, uncolored`}, parent);
    regions.push(node);
    node.addEventListener('click', () => paint(node));
    node.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); paint(node); }
    });
    return node;
  }
  function paint(node) {
    history.push({node, fill: node.dataset.fill || ''});
    node.dataset.fill = selected[1];
    node.setAttribute('fill', selected[1]);
    node.style.fill = selected[1];
    node.classList.add('filled');
    const label = node.getAttribute('aria-label').replace(/, .*/, '');
    node.setAttribute('aria-label', `${label}, colored ${selected[0]}`);
    updateProgress();
  }
  function updateProgress() {
    const done = regions.filter(node => node.dataset.fill).length;
    const total = regions.length;
    document.getElementById('progressText').innerHTML = `${done} <span class="muted">/</span> ${total} colored`;
    document.getElementById('progressBar').style.width = `${total ? done / total * 100 : 0}%`;
    const remaining = total - done;
    document.getElementById('remainingText').textContent = remaining ? `${remaining} tiny spaces to color` : 'Every little space is blooming!';
    if (done === total) showToast('A little masterpiece, made by you. ✿');
  }
  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }
  function renderSwatches() {
    swatchBox.replaceChildren();
    palettes[activePalette].forEach((color, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `swatch${selected[1] === color[1] ? ' selected' : ''}`;
      button.style.backgroundColor = color[1];
      button.setAttribute('aria-label', `${color[0]} color`);
      button.setAttribute('aria-pressed', String(selected[1] === color[1]));
      button.title = color[0];
      button.addEventListener('click', () => {
        selected = color;
        document.getElementById('selectedName').textContent = color[0];
        document.getElementById('selectedPreview').style.backgroundColor = color[1];
        renderSwatches();
      });
      swatchBox.appendChild(button);
    });
  }

  function petalPath(cx, cy, angle, start, length, width, softness = .72) {
    const ux = Math.cos(angle), uy = Math.sin(angle), px = -uy, py = ux;
    const bx = cx + ux * start, by = cy + uy * start;
    const tipx = cx + ux * (start + length), tipy = cy + uy * (start + length);
    const baseSpread = width * .2;
    const a = [bx + px * baseSpread, by + py * baseSpread], b = [bx - px * baseSpread, by - py * baseSpread];
    const c1 = [bx + ux * length * .28 + px * width * softness, by + uy * length * .28 + py * width * softness];
    const c2 = [tipx - ux * length * .27 + px * width * .42, tipy - uy * length * .27 + py * width * .42];
    const c3 = [tipx - ux * length * .27 - px * width * .42, tipy - uy * length * .27 - py * width * .42];
    const c4 = [bx + ux * length * .28 - px * width * softness, by + uy * length * .28 - py * width * softness];
    return `M${a[0]},${a[1]} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${tipx},${tipy} C${c3[0]},${c3[1]} ${c4[0]},${c4[1]} ${b[0]},${b[1]} Z`;
  }
  function flower(cx, cy, layers, centerRadius, name, seedCount = 12) {
    layers.forEach((layer, layerIndex) => {
      for (let i = 0; i < layer.count; i++) {
        const angle = (Math.PI * 2 * i / layer.count) + (layer.offset || 0) + layerIndex * .12;
        const path = petalPath(cx, cy, angle, layer.start, layer.length, layer.width, layer.softness || .7);
        region('path', {d:path}, `${name} petal`);
      }
    });
    region('circle', {cx, cy, r:centerRadius, class:'paint-region flower-center'}, `${name} center`);
    for (let i = 0; i < seedCount; i++) {
      const angle = i * 2.39996;
      const ring = centerRadius * (.25 + .64 * ((i * 7 % seedCount) / seedCount));
      const r = Math.max(1.7, centerRadius * .09);
      region('circle', {cx:cx + Math.cos(angle)*ring, cy:cy + Math.sin(angle)*ring, r, class:'paint-region seed'}, `${name} tiny seed`);
    }
  }
  function leaf(x, y, length, width, angle, name) {
    const group = el('g', {transform:`translate(${x} ${y}) rotate(${angle})`});
    const d = `M0 0 C${-width*.88} ${-length*.25} ${-width*.68} ${-length*.78} 0 ${-length} C${width*.68} ${-length*.78} ${width*.88} ${-length*.25} 0 0Z`;
    region('path', {d, class:'paint-region leaf-region'}, `${name} leaf`, group);
    el('path', {d:`M0 -2 Q${-width*.08} ${-length*.48} 0 ${-length*.96}`, class:'vein'}, group);
    el('path', {d:`M0 ${-length*.32} Q${-width*.34} ${-length*.44} ${-width*.44} ${-length*.53} M0 ${-length*.54} Q${width*.33} ${-length*.65} ${width*.41} ${-length*.73} M0 ${-length*.72} Q${-width*.24} ${-length*.8} ${-width*.29} ${-length*.86}`, class:'vein'}, group);
  }
  function stem(d, width = 3) { el('path', {d, fill:'none', stroke:'#77816b', 'stroke-width':width, 'stroke-linecap':'round'}); }

  // Delicate guide marks make the page feel like a botanical field journal.
  el('path', {d:'M31 70 C76 28 126 36 154 61 M611 48 C651 27 699 42 729 77 M27 500 C65 466 97 474 115 491 M661 489 C690 467 721 475 739 499', class:'background-line'});
  // Stems sit underneath the leaves and blossoms.
  stem('M378 280 C382 365 389 433 402 543',3.3);
  stem('M371 294 C329 375 279 434 237 534',2.8);
  stem('M421 307 C463 374 517 426 560 519',2.8);
  stem('M337 310 C293 369 227 402 175 454',2.2);
  stem('M446 296 C497 328 553 335 597 339',2.2);
  stem('M542 194 C548 240 555 281 566 323',2.1);

  // A generous spray of little leaves around the bouquet.
  leaf(385,399,72,29,-52,'Upper left'); leaf(395,422,81,31,45,'Upper right');
  leaf(354,390,63,26,-119,'Side'); leaf(414,450,69,27,118,'Side');
  leaf(321,426,79,31,-130,'Lower left'); leaf(438,473,82,32,128,'Lower right');
  leaf(276,450,72,29,-113,'Lower left'); leaf(477,441,75,29,116,'Lower right');
  leaf(235,465,60,24,-140,'Small'); leaf(513,457,66,25,137,'Small');
  leaf(326,492,70,26,-63,'Trailing'); leaf(460,510,70,28,61,'Trailing');
  leaf(184,420,58,23,-60,'Little'); leaf(597,404,58,24,64,'Little');

  // Tiny sprigs and berry-like paintable dots.
  el('path',{d:'M124 226 Q147 198 174 189 M598 253 Q620 226 650 222',class:'detail-line'});
  [[137,213],[150,202],[161,197],[612,239],[626,229],[639,225]].forEach(([x,y],i)=>{
    region('circle',{cx:x,cy:y,r:i%2?3.2:4.1,class:'paint-region seed'},'little berry');
  });

  // Three flower studies: a many-petalled dahlia, a layered rose, and a little daisy.
  flower(386,258,[
    {count:24,start:9,length:139,width:31,offset:-Math.PI/2},
    {count:20,start:8,length:108,width:27,offset:-Math.PI/2+.15},
    {count:16,start:5,length:75,width:22,offset:-Math.PI/2}
  ],31,'Dahlia',24);
  flower(184,321,[
    {count:13,start:5,length:55,width:20,offset:-Math.PI/2},
    {count:10,start:4,length:37,width:17,offset:-Math.PI/2+.13}
  ],15,'Rose',10);
  flower(569,366,[
    {count:16,start:5,length:48,width:14,offset:-Math.PI/2}
  ],12,'Daisy',10);
  flower(542,174,[
    {count:8,start:3,length:25,width:12,offset:-Math.PI/2}
  ],7,'Little bloom',6);

  // Curled filigree lines and tiny unfilled diamonds are ornamental, not obstacles.
  el('path',{d:'M82 287 C95 270 109 271 112 282 C115 292 100 295 98 286 C97 281 103 279 106 282 M660 297 C675 279 691 283 691 293 C690 301 678 301 678 294 C678 290 683 289 686 292',class:'detail-line'});
  [[71,344],[701,390],[142,511],[625,491],[302,178],[475,131]].forEach(([x,y])=>{
    el('path',{d:`M${x} ${y-4} Q${x+4} ${y} ${x} ${y+4} Q${x-4} ${y} ${x} ${y-4}Z`,fill:'#fffdf8',stroke:'#9a9787','stroke-width':'.9'});
  });

  const total = regions.length;
  document.getElementById('progressText').innerHTML = `0 <span class="muted">/</span> ${total} colored`;
  document.getElementById('remainingText').textContent = `${total} tiny spaces to color`;
  document.querySelectorAll('.palette-tab').forEach(tab => tab.addEventListener('click', () => {
    activePalette = tab.dataset.palette;
    document.querySelectorAll('.palette-tab').forEach(item => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    });
    renderSwatches();
  }));
  document.getElementById('undoButton').addEventListener('click', () => {
    const last = history.pop();
    if (!last) { showToast('Nothing to undo just yet.'); return; }
    const label = last.node.getAttribute('aria-label').replace(/, .*/, '');
    last.node.dataset.fill = last.fill;
    if (last.fill) {
      last.node.setAttribute('fill', last.fill);
      last.node.style.fill = last.fill;
      last.node.setAttribute('aria-label', `${label}, colored`);
    } else {
      last.node.removeAttribute('fill');
      last.node.style.removeProperty('fill');
      last.node.classList.remove('filled');
      last.node.setAttribute('aria-label', `${label}, uncolored`);
    }
    updateProgress();
  });
  document.getElementById('resetButton').addEventListener('click', () => {
    if (!history.length) { showToast('Your garden is ready for its first color.'); return; }
    regions.forEach(node => {
      node.dataset.fill = '';
      node.removeAttribute('fill');
      node.style.removeProperty('fill');
      node.classList.remove('filled');
      node.setAttribute('aria-label', node.getAttribute('aria-label').replace(/, .*/, '') + ', uncolored');
    });
    history = [];
    updateProgress();
    showToast('Fresh page, fresh possibilities.');
  });
  renderSwatches();
  document.getElementById('selectedPreview').style.backgroundColor = selected[1];
})();
