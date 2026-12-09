// Small drawing helpers shared by the wireframe pages. Each returns a piece of HTML made of
// grey boxes (see kit/fil.css): a wall, a column, shelves, a time axis, rows, a small screen.
window.Fil = {
  // `reperes` maps a cell index to the number of its mark
  mur: (c, n, grands = [], choisi = -1, reperes = {}) => `<div class="f-mur" style="--c:${c}">${Array.from({ length: n }, (_, i) => `<i class="${grands.includes(i) ? 'grand contour' : ''}${i === choisi ? ' choisi' : ''}">${reperes[i] ? `<b class="f-n">${reperes[i]}</b>` : ''}</i>`).join('')}</div>`,
  col: (taille = '') => `<div class="f-col"><div class="f-aplat ${taille}"></div><div class="f-lignes"><i></i><i></i><i></i></div></div>`,
  aplat: (taille = '') => `<div class="f-aplat ${taille}"></div>`,
  lignes: (n = 3) => `<div class="f-lignes">${'<i></i>'.repeat(n)}</div>`,
  // shelves; `choisis` paints a range of spines on the first shelf as selected
  etageres: (n, choisis = 0, repere = 0) => Array.from({ length: n }, (_, k) => `<div class="f-etagere"><i class="face"></i>${'<i></i>'.repeat(9 - k * 2)}<i class="tirets">${k === 0 && repere ? `<b class="f-n">${repere}</b>` : ''}</i>${k === 0 ? '<i class="vide choisi"></i>'.repeat(choisis) : ''}${'<i class="vide"></i>'.repeat(3 + k * 3)}</div>`).join(''),
  frise: (repere = 0) => `<div class="f-frise"><i></i><i class="tirets">${repere ? `<b class="f-n">${repere}</b>` : ''}</i><i></i><u></u><i class="gris"></i><i class="gris"></i><i class="gris"></i></div>`,
  rangs: (n, choisis = 0) => `<div class="f-rangs"><b></b>${Array.from({ length: n }, (_, i) => `<i class="${i < choisis ? 'choisi' : ''}"></i>`).join('')}</div>`,
  volet: () => '<div class="f-volet"><i class="jaq"></i><i></i><i style="width:60%"></i><i class="btn"></i><i class="btn2"></i></div>',
  palette: (deux = false) => `<div class="f-palette ${deux ? 'f-palette--deux' : ''}"><i></i><i></i><i style="width:70%"></i><i></i><i style="width:55%"></i>${deux ? '<u></u>' : ''}</div>`,
  seg: () => '<div class="f-seg"><i></i><i></i><i></i></div>',
  btn: (cls = '') => `<i class="f-btn ${cls}"></i>`,
  jaq: (largeur = '100%') => `<i class="f-jaq" style="width:${largeur}"></i>`,
  table: (n) => `<div class="f-table">${'<i></i>'.repeat(n)}</div>`,
  etapes: (n, faits = 0) => `<div class="f-etapes">${Array.from({ length: n }, (_, i) => `<i class="${i < faits ? 'fait' : ''}"></i>`).join('')}</div>`,
  barres: (l) => `<div class="f-barres">${l.map((v) => `<i style="--l:${v}%"></i>`).join('')}</div>`,
  paliers: (l) => `<div class="f-paliers">${l.map((v) => `<i style="--l:${v}%"></i>`).join('')}</div>`,
  carte: (html) => `<div class="f-carte">${html}</div>`,
  // a zone with its numbered mark
  z: (n, html, style = '') => `<div class="f-z" style="${style}">${html}<b class="f-n">${n}</b></div>`,
  // a numbered mark placed by hand (for what is not a box: the bar, a layer)
  rep: (n, style) => `<b class="f-n" style="${style}">${n}</b>`,
  pile: (html, style = '') => `<div class="f-zone" style="${style}">${html}</div>`,
  ecran: (titre, sous, html, cls = '') => `<div class="f-ecran"><div class="f-cadre ${cls}">${html}</div><p>${titre}<small>${sous}</small></p></div>`,
  // a phone: [title, sub-title, html]
  tel: (titre, sous, html) => `<div class="f-ecran"><div class="f-cadre f-cadre--mobile">${html}</div><p>${titre}<small>${sous}</small></p></div>`,
  feuille: () => '<div class="f-feuille"><i></i><i style="width:60%"></i><i class="btn"></i><i></i></div>',
  plein: (n = 5) => `<div class="f-plein">${'<i></i>'.repeat(n)}<u></u></div>`,
  friseV: () => '<div class="f-frise-v"><i></i><i class="tirets"></i><i></i><i class="gris"></i><i class="gris"></i></div>',
  centre: () => '<i class="f-centre"></i>',
  // [name, children, kind of the node ('', 'partout', 'hors'), kind of the children ('', 'vue')]
  arbre: (noeuds) => `<div class="f-arbre">${noeuds.map(([nom, enfants, genre = '', sorte = '']) => `<div class="f-noeud"><b class="${genre}">${nom}</b><div class="f-enfants">${enfants.map((e) => `<span class="${sorte}">${e}</span>`).join('')}</div></div>`).join('')}</div>`,
  comptes: (liste) => `<div class="f-comptes">${liste.map(([n, mot]) => `<div><b>${n}</b><span>${mot}</span></div>`).join('')}</div>`,
  // An annotated sheet: one large desktop frame, one phone, the legend of the numbered zones.
  // def = { titre, but, bureau, classeBureau, mobile, zones: [[name, text]], regles: [text], entrees: [name], sorties: [name] }
  fiche: (def) => `<div class="f-planche"><h1>${def.titre}<small>${def.but}</small></h1>
    <div class="f-trois">
      <div><h2>Sur ordinateur</h2><div class="f-cadre ${def.classeBureau || ''}" style="--k:2">${def.bureau}</div></div>
      <div><h2>Sur téléphone</h2><div class="f-cadre f-cadre--mobile" style="--k:1.5">${def.mobile}</div></div>
      <div><h2>${def.regles ? 'Les zones' : 'Ce qu’on y voit, ce qu’on y fait'}</h2>
        <ol class="f-legende">${def.zones.map(([nom, texte]) => `<li><span><b>${nom}</b> ${texte}</span></li>`).join('')}</ol>
        ${def.regles ? `<h2>Les règles</h2><div class="f-note" style="display:grid;gap:8px;margin-bottom:26px">${def.regles.map((r) => `<p>${r}</p>`).join('')}</div>` : ''}
        ${def.entrees ? `<h2>On y arrive par</h2><div class="f-liens">${def.entrees.map((e) => `<span>${e}</span>`).join('')}</div>` : ''}
        ${def.sorties ? `<h2>On en repart vers</h2><div class="f-liens">${def.sorties.map((e) => `<span>${e}</span>`).join('')}</div>` : ''}
      </div>
    </div></div>`,
}
