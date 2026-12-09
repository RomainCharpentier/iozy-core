// Mockup kit of IozyCore: the shell (bar, tabs, backdrop), the tones of the cover, the palette,
// the preview panel, the toast and the state switcher. A mockup page calls Iozy.page({...}).
// Plain script, no build, works from the disk. Nothing here is product code.
;(function () {
  const D = window.IOZY_DATA
  const ICONS = window.IOZY_ICONS || {}
  const params = new URLSearchParams(location.search)
  const root = document.documentElement
  const base = document.currentScript.src.replace(/kit\/kit\.js.*$/, '')
  const theme = params.get('theme') === 'clair' ? 'light' : 'dark'
  root.dataset.theme = theme
  if (params.has('nu')) root.dataset.nu = ''
  const mobile = window.matchMedia('(max-width: 1023px)').matches

  // ---- small helpers ----
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const icon = (name, size = 20, cls = '') =>
    `<svg class="m-icone ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
  const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  const today = new Date(D.today + 'T12:00:00')
  const parse = (iso) => new Date((iso.length === 7 ? iso + '-15' : iso) + 'T12:00:00')
  const fmt = {
    eur: (n) => n.toFixed(2).replace('.', ',') + ' €',
    // "27 nov.", with the year when it is not this one; "mars 2027" when only the month is known
    date(iso, long) {
      const d = parse(iso)
      const names = long ? MOIS_LONGS : MOIS
      const year = d.getFullYear() !== today.getFullYear() ? ' ' + d.getFullYear() : ''
      if (iso.length === 7) return names[d.getMonth()] + ' ' + d.getFullYear()
      return (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + names[d.getMonth()] + year
    },
    jours: (iso) => Math.round((parse(iso) - today) / 86400000),
    dans(iso) {
      const j = fmt.jours(iso)
      if (j === 0) return "aujourd'hui"
      if (j === 1) return 'demain'
      if (j === -1) return 'hier'
      return j > 0 ? (j < 60 ? `dans ${j} jours` : `dans ${Math.round(j / 30)} mois`) : `il y a ${-j} jours`
    },
    pluriel: (n, mot, pl) => `${n} ${n > 1 ? pl || mot + 's' : mot}`,
  }
  // The same "random" order all day: the wall changes every morning, not at every visit.
  function melange(list, seed = 20261203) {
    const a = list.slice()
    let s = seed
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  // ---- the collection ----
  const TYPES = { manga: ['Manga', 'book-open'], game: ['Jeu vidéo', 'gamepad-2'], board: ['Jeu de société', 'dices'] }
  const work = (id) => D.works.find((w) => w.id === id) || D.ideas.find((w) => w.id === id)
  const chezMoi = (w) => (w.series ? w.series.owned.length > 0 : !!w.owned)
  const envie = (w) => (w.series ? w.series.owned.length === 0 && w.series.wished.length > 0 : !!w.wished)
  // The newcomer of the test data (Nico): what the account holds once its first steps are done.
  // Twelve ticks in the catalogue (16 objects), then a shelf photo (19 more).
  const nouveau = (() => {
    const n = D.newcomer
    const volumes = { ...n.ticked.volumes, ...n.photo }
    const compter = (v) => Object.values(v).reduce((s, t) => s + t.length, 0)
    return { ...n, volumes, titres: [...n.ticked.singles, ...Object.keys(volumes)], coches: n.ticked.singles.length + compter(n.ticked.volumes), objets: n.ticked.singles.length + compter(volumes) }
  })()
  // Which account a mockup shows: Camille by default, the newcomer when a page says so (D.me), with or without objects.
  const compte = () => (D.me.name !== nouveau.name ? 'camille' : D.me.vide ? '' : 'nico')
  // Where a series stands: what is owned, what is out, the next one to get, what is announced.
  function suite(w) {
    const s = w.series
    const owned = new Set(s.owned)
    let prochain = null
    for (let n = 1; n <= s.released; n++) if (!owned.has(n)) { prochain = n; break }
    const manquants = s.released - s.owned.filter((n) => n <= s.released).length
    return {
      possedes: s.owned.length, sortis: s.released, total: s.total, prochain, manquants,
      nouveau: D.releases.find((r) => r.work === w.id && r.state === 'out'),
      aVenir: D.releases.find((r) => r.work === w.id && r.state === 'coming'),
      aJour: manquants === 0, complet: s.done && manquants === 0, intention: s.intent,
    }
  }
  // One short sentence that says where an object stands, by its nature (a series or a single object).
  function phrase(w) {
    if (!w.series) return w.owned ? TYPES[w.type][0] + (w.platform ? ' · ' + w.platform : '') : w.wished ? 'Envie' : TYPES[w.type] ? TYPES[w.type][0] : ''
    const s = suite(w)
    if (!s.possedes) return 'Envie · tome 1'
    const n = fmt.pluriel(s.possedes, 'tome')
    if (s.complet) return `${n} · série complète`
    if (s.nouveau) return `${n} · le ${s.nouveau.volume} est sorti`
    if (s.aJour) return `${n} · à jour`
    if (s.intention === 'paused') return `${s.possedes} sur ${s.sortis} · en pause`
    if (s.intention === 'asis') return `${n} · telle quelle`
    return `${s.possedes} sur ${s.sortis} · prochain : tome ${s.prochain}`
  }

  // ---- covers ----
  const local = (file) => base + 'couvertures/' + file
  // The cover comes from the local cache; without the cache (a fresh clone), from its source.
  const img = (w, cls = 'm-jaquette', attrs = '') =>
    `<img class="${cls}" src="${local(w.cover.file)}" data-ailleurs="${w.cover.src}" alt="${esc(w.title)}" onerror="Iozy.secours(this)" ${attrs}>`
  const imgTome = (w, n, cls = 'm-jaquette', attrs = '') => {
    const f = w.series && w.series.volumeCovers[n]
    return f ? `<img class="${cls}" src="${local(f)}" data-ailleurs="${w.cover.src}" alt="${esc(w.title)}, tome ${n}" onerror="Iozy.secours(this)" ${attrs}>` : img(w, cls, attrs)
  }
  function secours(el) {
    if (el.dataset.ailleurs && el.src !== el.dataset.ailleurs) el.src = el.dataset.ailleurs
  }
  const fondDos = (w, n) => {
    const f = w.series && w.series.volumeCovers[n]
    return `background-image:url('${local(f || w.cover.file)}'),url('${w.cover.src}');background-position:${18 + ((n * 37) % 56)}% 50%`
  }
  // The spines of a series on a shelf: owned, wanted, the next one to get, missing, announced.
  // opts: h (height), w (spine width), chiffres (print the numbers), max (fold a long series)
  function dos(w, opts = {}) {
    const s = suite(w)
    const owned = new Set(w.series.owned)
    const wished = new Set(w.series.wished)
    const fin = Math.max(s.sortis, s.aVenir ? s.aVenir.volume : 0)
    const max = opts.max || 400
    let debut = 1
    let plus = 0
    if (fin > max) {
      // keep the end of what is owned and what comes right after it
      debut = Math.max(1, Math.min(s.possedes - Math.floor(max / 2), fin - max + 1))
      plus = fin - (debut + max - 1)
    }
    const dernier = Math.min(fin, debut + max - 1)
    let html = ''
    for (let n = debut; n <= dernier; n++) {
      const b = opts.chiffres ? `<b>${n}</b>` : ''
      const tag = opts.boutons ? 'button' : 'span'
      if (owned.has(n)) html += `<${tag} class="m-dos" data-tome="${n}" style="${fondDos(w, n)}" title="Tome ${n}">${b}</${tag}>`
      else if (wished.has(n)) html += `<${tag} class="m-dos m-dos--voulu" data-tome="${n}" title="Tome ${n}, mis de côté">${b}</${tag}>`
      else if (n > s.sortis) html += `<${tag} class="m-dos m-dos--a-venir" data-tome="${n}" title="Tome ${n}, annoncé">${b}</${tag}>`
      else if (n === s.prochain && s.intention === 'continue') html += `<${tag} class="m-dos m-dos--prochain" data-tome="${n}" title="Tome ${n}, le prochain">${b}</${tag}>`
      else html += `<${tag} class="m-dos m-dos--manque" data-tome="${n}" title="Tome ${n}">${b}</${tag}>`
    }
    const reste = plus > 0 ? `<span class="t-mention t-discret" style="align-self:center;margin-left:8px;white-space:nowrap">+ ${plus}</span>` : ''
    const avant = debut > 1 ? `<span class="t-mention t-discret" style="align-self:center;margin-right:8px;white-space:nowrap">1 à ${debut - 1}</span>` : ''
    return avant + html + reste
  }

  // A shelf for one work: its cover standing in front, then its spines (series only).
  function etagere(w, opts = {}) {
    const h = opts.h || 190
    const u = `var(--u-${w.type})`
    const face = `<button class="m-face" data-id="${w.id}" title="${esc(w.title)}">${img(w, '')}</button>`
    return `<div class="m-etagere" style="--h:${h}px;--w:${opts.w || 15}px;--u:${u}">${face}${w.series ? dos(w, opts) : ''}</div>`
  }
  // Choose, then act. A click chooses, a click with Shift chooses everything in between;
  // `quand(list)` is called with the chosen elements each time the choice changes.
  function selection(conteneur, selecteur, quand) {
    let dernier = null
    const tous = () => [...conteneur.querySelectorAll(selecteur)]
    const dire = () => quand(tous().filter((e) => e.getAttribute('aria-pressed') === 'true'))
    conteneur.addEventListener('click', (e) => {
      const el = e.target.closest(selecteur)
      if (!el) return
      const liste = tous()
      if (e.shiftKey && dernier && liste.includes(dernier)) {
        const [a, b] = [liste.indexOf(dernier), liste.indexOf(el)].sort((x, y) => x - y)
        liste.slice(a, b + 1).forEach((x) => x.setAttribute('aria-pressed', 'true'))
      } else el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true')
      dernier = el
      dire()
    })
    return { tous, dire, vider() { tous().forEach((e) => e.setAttribute('aria-pressed', 'false')); dire() } }
  }
  // The action bar: shown while something is chosen. `html` is its content; an empty string hides it.
  function actions(html) {
    const old = calques().querySelector('.m-actions')
    if (old) old.remove()
    if (html) calques().insertAdjacentHTML('beforeend', `<div class="m-actions iozy-verre iozy-verre--fort" role="toolbar" aria-label="Agir sur ce qui est choisi">${html}</div>`)
    return calques().querySelector('.m-actions')
  }

  // ---- the tones of the cover ----
  function teinte(w) {
    const t = w && w.cover[theme]
    root.style.setProperty('--teinte-sombre', t ? t.deep : '')
    root.style.setProperty('--teinte-vive', t ? t.vivid : '')
    const fond = document.querySelector('.m-fond')
    if (fond) fond.innerHTML = w ? img(w, '') : ''
  }

  // ---- links between mockups (they keep the theme and the bare mode) ----
  function url(file, extra = {}) {
    const q = new URLSearchParams()
    if (theme === 'light') q.set('theme', 'clair')
    if (params.has('nu')) q.set('nu', '1')
    for (const [k, v] of Object.entries(extra)) q.set(k, v)
    const s = q.toString()
    return base + 'haute-fidelite/' + file + (s ? (file.includes('?') ? '&' : '?') + s : '')
  }
  const ici = (change) => {
    const q = new URLSearchParams(location.search)
    for (const [k, v] of Object.entries(change)) v === null ? q.delete(k) : q.set(k, v)
    const s = q.toString()
    return location.pathname.split('/').pop() + (s ? '?' + s : '')
  }

  // ---- the shell ----
  const NAV = [
    ['accueil', 'Accueil', 'accueil.html', 'house'],
    ['collection', 'Collection', 'collection.html', 'library'],
    ['sorties', 'Sorties', 'sorties.html', 'calendar-days'],
    ['acheter', 'À acheter', 'a-acheter.html', 'shopping-bag'],
    ['partager', 'Partager', 'partager.html', 'share-2'],
  ]
  function coque(def) {
    const sorties = D.releases.filter((r) => r.state === 'out').length
    const compte = (id) => (id === 'sorties' && sorties && !def.sansCompte ? `<span class="m-barre__compte">${sorties}</span>` : '')
    const liens = NAV.map(([id, nom, file]) => `<a class="iozy-barre__lien" href="${url(file)}" ${def.courant === id ? 'aria-current="page"' : ''}>${nom}${compte(id)}</a>`).join('')
    const barre = `<header class="iozy-barre iozy-barre--eclatee m-barre">
      <div class="iozy-barre__pilule iozy-verre">
        <a class="iozy-barre__marque m-barre__marque" href="${url('accueil.html')}">Iozy <span>Core</span>${icon('chevron-down', 16, 't-dim')}</a>
        <nav class="iozy-barre__nav" aria-label="Destinations">${liens}</nav>
      </div>
      <div class="iozy-barre__espace"></div>
      <button class="iozy-recherche iozy-verre m-recherche" data-palette>${icon('search', 18)}<span>${def.horsLigne ? 'Chercher chez toi' : 'Chercher ou ajouter'}</span><kbd class="m-kbd">Ctrl K</kbd></button>
      <div class="m-raccourcis iozy-verre">
        <button class="m-raccourcis__bouton" aria-label="Changer de thème" title="Changer de thème" data-theme-bascule>${icon(theme === 'dark' ? 'moon' : 'sun', 18)}</button>
        ${def.membre ? '' : `<a class="m-raccourcis__bouton" href="${url('administration.html')}" aria-label="Administration" title="Administration" ${def.courant === 'administration' ? 'aria-current="page"' : ''}>${icon('wrench', 17)}</a>`}
        <button class="m-raccourcis__bouton" aria-label="Se déconnecter" title="Se déconnecter" data-sortie>${icon('log-out', 17)}</button>
      </div>
      <a class="iozy-avatar" href="${url('profil.html')}" ${def.courant === 'profil' ? 'aria-current="page"' : ''} aria-label="Profil de ${esc(D.me.name)}">${D.me.initials}</a>
    </header>`
    const onglet = ([id, nom, file, ic]) => `<a class="iozy-onglets__onglet" href="${url(file)}" ${def.courant === id ? 'aria-current="page"' : ''}>${icon(ic, 20)}<span>${id === 'acheter' ? 'Achats' : nom}</span></a>`
    const onglets = `<nav class="iozy-onglets iozy-verre iozy-verre--fort m-onglets" aria-label="Destinations">
      ${onglet(NAV[0])}${onglet(NAV[1])}
      <button class="m-onglets__centre" data-palette aria-label="Chercher, scanner, ajouter">${icon('scan-barcode', 24)}</button>
      ${onglet(NAV[2])}${onglet(NAV[3])}
    </nav>`
    return { barre, onglets }
  }

  // ---- layers: preview panel, toast ----
  const calques = () => document.getElementById('m-calques')
  // On a wide screen the panel takes the place of the column of the screen (the figure gives way
  // to what was chosen): nothing covers the objects. Elsewhere it is a sheet over the page.
  const volet = {
    ouvrir(html) {
      volet.fermer()
      const col = !mobile && document.querySelector('.m-destination__colonne')
      const hote = col || calques()
      if (col) col.dataset.volet = ''
      hote.insertAdjacentHTML('beforeend', `<aside class="m-volet ${col ? 'm-volet--colonne' : 'iozy-verre iozy-verre--fort'}" role="dialog" aria-label="Aperçu">${html}</aside>`)
      const el = hote.querySelector('.m-volet')
      el.addEventListener('click', (e) => { if (e.target.closest('[data-fermer]')) volet.fermer() })
      return el
    },
    fermer() {
      const el = document.querySelector('.m-volet')
      if (!el) return
      const col = el.closest('.m-destination__colonne')
      if (col) delete col.dataset.volet
      el.remove()
      document.dispatchEvent(new CustomEvent('iozy:volet-ferme'))
    },
  }
  function toast(texte, annuler) {
    const old = calques().querySelector('.m-toast')
    if (old) old.remove()
    calques().insertAdjacentHTML('beforeend', `<div class="m-toast iozy-verre iozy-verre--fort" role="status">${icon('circle-check', 18)}<span>${texte}</span>${annuler === false ? '' : '<button class="iozy-btn m-btn--petit m-btn--verre" data-annuler>Annuler</button>'}</div>`)
    const el = calques().querySelector('.m-toast')
    el.addEventListener('click', (e) => { if (e.target.closest('[data-annuler]')) { el.remove(); if (typeof annuler === 'function') annuler() } })
    if (!params.has('fige')) setTimeout(() => el.remove(), 6000)
  }

  // The inside of the preview panel for a work: the same in every screen.
  function voletOeuvre(w, opts = {}) {
    const s = w.series ? suite(w) : null
    const sur = [TYPES[w.type] ? TYPES[w.type][0] : '', w.publisher || w.platform || (w.players ? w.players + ' joueurs' : '')].filter(Boolean).join(' · ')
    let etat = ''
    let gestes = ''
    if (s) {
      const n = fmt.pluriel(s.possedes, 'tome')
      const suiteHtml = `<div class="m-etagere" style="--h:${opts.h || 96}px;--w:${s.sortis > 30 ? 9 : 13}px;margin:6px 0 14px">${dos(w, { max: opts.max || 26 })}</div>`
      if (s.nouveau) etat = `${suiteHtml}<p class="t-section">${n} chez toi.<br><span class="t-vive">Le ${s.nouveau.volume} est sorti le ${fmt.date(s.nouveau.date, true)}.</span></p>`
      else if (!s.possedes) etat = `${suiteHtml}<p class="t-section">Pas encore chez toi.<br><span class="t-vive">Le tome 1 est de côté.</span></p>`
      else if (s.complet) etat = `${suiteHtml}<p class="t-section">${n} chez toi.<br><span class="t-vive">Série complète.</span></p>`
      else if (s.aJour) etat = `${suiteHtml}<p class="t-section">${n} chez toi.<br><span class="t-vive">Tu es à jour.</span></p>`
      else etat = `${suiteHtml}<p class="t-section">${s.possedes} tomes sur ${s.sortis}.<br><span class="t-vive">${s.intention === 'paused' ? 'En pause.' : s.intention === 'asis' ? 'Gardée telle quelle.' : `Le prochain : tome ${s.prochain}.`}</span></p>`
      const cible = s.nouveau ? s.nouveau.volume : s.prochain
      if (cible && s.intention === 'continue')
        gestes = `<button class="iozy-btn iozy-btn--lg m-btn--primaire" data-geste="avoir" data-oeuvre="${w.id}" data-tome="${cible}">${icon('check', 18)}J'ai le tome ${cible}</button>
          <button class="iozy-btn m-btn--verre" data-geste="envie" data-oeuvre="${w.id}" data-tome="${cible}">${icon('bookmark', 18)}Le mettre de côté</button>`
      else if (cible) gestes = `<button class="iozy-btn m-btn--verre" data-geste="reprendre" data-oeuvre="${w.id}">${icon('play', 18)}Reprendre cette série</button>`
    } else {
      etat = `<p class="t-section">${w.owned ? 'Chez toi.' : w.wished ? 'Une envie.' : 'Pas chez toi.'}${w.rank ? ` <span class="m-rang-lettre" data-r="${w.rank}" style="vertical-align:3px;margin-left:6px">${w.rank}</span>` : ''}</p>`
      if (!w.owned) gestes = `<button class="iozy-btn iozy-btn--lg m-btn--primaire" data-geste="avoir" data-oeuvre="${w.id}">${icon('check', 18)}Je l'ai</button>${w.wished ? '' : `<button class="iozy-btn m-btn--verre" data-geste="envie" data-oeuvre="${w.id}">${icon('bookmark', 18)}Le mettre de côté</button>`}`
    }
    const faits = []
    if (s && s.aVenir) faits.push(['Prochaine sortie', `tome ${s.aVenir.volume}, ${s.aVenir.precision === 'month' ? 'en ' : 'le '}${fmt.date(s.aVenir.date, true)}`])
    if (w.series && w.series.price) faits.push(['Prix neuf', fmt.eur(w.series.price) + ' le tome'])
    if (!w.series && w.price) faits.push(['Prix neuf', fmt.eur(w.price)])
    if (w.series && w.rank) faits.push(['Ton rang', `<span class="m-rang-lettre" data-r="${w.rank}">${w.rank}</span>`])
    if (w.reason) faits.push(['Pourquoi cette idée', esc(w.reason)])
    if (opts.faits) faits.push(...opts.faits)
    const lignes = faits.map(([k, v]) => `<div class="m-ligne-flex t-secondaire" style="justify-content:space-between"><span class="t-dim">${k}</span><span class="t-fort">${v}</span></div>`).join('')
    return `<div class="m-volet__tete">
        ${img(w, 'm-jaquette', 'style="width:104px"')}
        <div><p class="t-sur t-dim" style="margin-bottom:8px">${sur}</p><h2>${esc(w.title)}</h2><p class="t-secondaire t-dim" style="margin-top:6px">${esc(w.by || '')}</p></div>
        <button class="iozy-btn m-btn--discret m-btn--icone m-volet__fermer" data-fermer aria-label="Fermer l'aperçu">${icon('x', 20)}</button>
      </div>
      <div>${etat}</div>
      ${lignes ? `<hr><div class="m-pile" style="--gap:10px">${lignes}</div>` : ''}
      ${opts.apres || ''}
      <div class="m-volet__actions">${opts.gestes !== undefined ? opts.gestes : gestes}
        <a class="iozy-btn m-btn--discret" href="${url('fiche.html', { id: w.id })}">Ouvrir la fiche${icon('arrow-right', 16)}</a>
      </div>`
  }

  // ---- the palette: search, answers, gestures ----
  const GESTES = [
    ['scan-barcode', 'Scanner un code-barres', 'En boutique : sais tout de suite si tu l’as', 'boutique.html'],
    ['camera', 'Ajouter depuis une photo d’étagère', 'Reconnaît les dos, tu valides avant l’ajout', 'premiers-pas.html?etat=photo'],
    ['clipboard-paste', 'Analyser une annonce', 'Colle le texte d’un lot : ce qui t’intéresse, à quel prix', 'analyse.html'],
    ['library', 'Parcourir le catalogue', 'Tout ce que l’installation connaît déjà', 'collection.html?etat=catalogue'],
  ]
  // Under 1024 px "Partager" has no place in the thumb capsule: it is reached from here and from the profile.
  const GESTE_PARTAGER = ['share-2', 'Partager ma collection', 'Ton lien, ce qu’il montre, ta liste de cadeaux', 'partager.html']
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim()
  const palette = {
    lignes: [],
    index: 0,
    ouvrir(q = '') {
      palette.fermer()
      calques().insertAdjacentHTML('beforeend', `<div class="m-palette" role="dialog" aria-label="Chercher ou ajouter"><div class="m-palette__boite iozy-verre iozy-verre--fort">
        <label class="m-palette__champ">${icon('search', 22)}<input type="text" placeholder="Un titre, un code-barres, « frieren 14 »…" value="${esc(q === 'vide' ? '' : q === 'panne' ? 'vinland' : q)}" autocomplete="off" spellcheck="false">${mobile ? `<button class="iozy-btn m-btn--primaire" data-href="${url('boutique.html')}">${icon('scan-barcode', 18)}Scanner</button>` : '<kbd class="m-kbd">Échap</kbd>'}</label>
        <div class="m-palette__corps"><div class="m-palette__liste"></div><div class="m-palette__apercu"></div></div>
        <div class="m-palette__pied"><span><kbd class="m-kbd">↑</kbd><kbd class="m-kbd">↓</kbd> choisir</span><span><kbd class="m-kbd">Entrée</kbd> ouvrir</span><span><kbd class="m-kbd">Ctrl</kbd><kbd class="m-kbd">Entrée</kbd> ajouter</span><span class="m-pousse">${compte() === 'camille' ? `${D.works.filter(chezMoi).length} œuvres chez toi · ` : compte() ? `${nouveau.titres.length} œuvres chez toi · ` : ''}${D.works.length + D.ideas.length} dans le catalogue commun</span></div>
      </div></div>`)
      const el = calques().querySelector('.m-palette')
      const input = el.querySelector('input')
      palette.panne = q === 'panne' || params.get('palette') === 'panne'
      input.addEventListener('input', () => palette.chercher(input.value))
      el.addEventListener('click', (e) => {
        if (e.target === el) return palette.fermer()
        const l = e.target.closest('[data-i]')
        if (l) palette.agir(+l.dataset.i)
        const h = e.target.closest('[data-href]')
        if (h) location.href = h.dataset.href
      })
      el.addEventListener('mousemove', (e) => {
        const l = e.target.closest('[data-i]')
        if (l && +l.dataset.i !== palette.index) { palette.index = +l.dataset.i; palette.peindre() }
      })
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          palette.index = (palette.index + (e.key === 'ArrowDown' ? 1 : -1) + palette.lignes.length) % palette.lignes.length
          palette.peindre()
        } else if (e.key === 'Enter') palette.agir(palette.index, e.ctrlKey)
      })
      palette.chercher(input.value, q === 'panne' ? 'vinland' : null)
      if (!params.has('nu')) input.focus()
    },
    fermer() {
      const el = calques() && calques().querySelector('.m-palette')
      if (el) el.remove()
    },
    chercher(texte, forcer) {
      const q = norm(forcer || texte)
      const L = []
      if (!q) {
        L.push({ titre: 'Gestes' })
        for (const [ic, nom, aide, file] of mobile ? [...GESTES, GESTE_PARTAGER] : GESTES) L.push({ icone: ic, nom, aide, href: url(file, file.startsWith('premiers-pas') && compte() ? { deja: compte() } : {}) })
        L.push({ titre: 'Repris récemment' })
        for (const id of ['blue-period', 'grand-theft-auto-vi', 'dandadan']) L.push({ oeuvre: work(id) })
      } else {
        // "frieren 14": a title and a number is a question about one volume, and a gesture
        const m = q.match(/^(.*?)\s+(\d{1,3})$/)
        const mots = (m ? m[1] : q).split(' ')
        const colle = (w) => mots.every((x) => norm(w.title + ' ' + (w.by || '')).includes(x))
        const chezToi = D.works.filter((w) => colle(w))
        const idees = D.ideas.filter((w) => colle(w))
        if (/^(budget|enveloppe|reste)/.test(q)) {
          L.push({ titre: 'Réponse' })
          L.push({ icone: 'wallet', nom: `Il te reste ${fmt.eur(D.budget.envelope - D.budget.spent)} en ${D.budget.month}`, aide: `${fmt.eur(D.budget.spent)} dépensés sur une enveloppe de ${D.budget.envelope} €`, href: url('a-acheter.html') })
        }
        if (m && chezToi[0] && chezToi[0].series) {
          const w = chezToi[0]
          const n = +m[2]
          const a = w.series.owned.includes(n)
          L.push({ titre: a || n > w.series.released ? 'Réponse' : 'Un geste' })
          if (a) L.push({ icone: 'circle-check', nom: `Oui, tu as le tome ${n} de ${w.title}`, aide: phrase(w), oeuvre: w, reponse: true })
          else if (n > w.series.released) L.push({ icone: 'clock', nom: `Le tome ${n} de ${w.title} n’est pas encore sorti`, aide: phrase(w), oeuvre: w, reponse: true })
          else {
            L.push({ icone: 'plus', nom: `Ajouter le tome ${n} de ${w.title} à ta collection`, aide: `Tu ne l’as pas · ${fmt.eur(w.series.price)} neuf`, oeuvre: w, geste: ['avoir', n], touche: 'Entrée' })
            L.push({ icone: 'bookmark', nom: `Mettre le tome ${n} de côté`, aide: 'Il ira dans « À acheter »', oeuvre: w, geste: ['envie', n] })
          }
        }
        if (chezToi.length) { L.push({ titre: 'Chez toi' }); for (const w of chezToi.slice(0, 5)) L.push({ oeuvre: w }) }
        if (idees.length) { L.push({ titre: 'Dans le catalogue de l’installation' }); for (const w of idees.slice(0, 4)) L.push({ oeuvre: w, catalogue: true }) }
        if (palette.panne) L.push({ avis: '<b>Une source ne répond pas.</b>Tu vois ce que l’installation connaît déjà. La recherche « ailleurs » reprendra seule.' })
        else if (!chezToi.length && !idees.length) {
          L.push({ titre: 'Rien chez toi, ni dans le catalogue' })
          L.push({ icone: 'search', nom: `Chercher « ${esc(texte.trim())} » ailleurs`, aide: 'Mangas, jeux vidéo, jeux de société : trois sources', touche: 'Entrée' })
          L.push({ icone: 'pencil', nom: 'Créer la fiche à la main', aide: 'Un titre et une image suffisent' })
        } else L.push({ titre: 'Ailleurs' }, { icone: 'search', nom: `Chercher « ${esc(texte.trim())} » hors du catalogue`, aide: 'Mangas, jeux vidéo, jeux de société' })
      }
      palette.lignes = L
      palette.index = L.findIndex((l) => !l.titre && !l.avis)
      palette.peindre()
    },
    peindre() {
      const el = calques().querySelector('.m-palette')
      if (!el) return
      el.querySelector('.m-palette__liste').innerHTML = palette.lignes.map((l, i) => {
        if (l.titre) return `<p class="m-palette__titre t-sur">${l.titre}</p>`
        if (l.avis) return `<div class="m-avis m-avis--attention m-palette__avis">${icon('unplug', 18)}<div>${l.avis}</div></div>`
        const sel = i === palette.index ? 'aria-selected="true"' : ''
        const tete = l.icone ? `<i class="m-palette__pastille">${icon(l.icone, 22)}</i>` : img(l.oeuvre, '')
        const nom = l.nom || esc(l.oeuvre.title)
        const aide = l.aide || (l.catalogue ? 'Pas chez toi · ' + (TYPES[l.oeuvre.type] ? TYPES[l.oeuvre.type][0] : '') : phrase(l.oeuvre))
        return `<button class="m-palette__ligne" data-i="${i}" ${sel}>${tete}<span>${nom}<small>${aide}</small></span>${l.touche && sel ? `<kbd class="m-kbd">${l.touche}</kbd>` : ''}</button>`
      }).join('')
      const l = palette.lignes[palette.index]
      const ap = el.querySelector('.m-palette__apercu')
      if (l && l.oeuvre) {
        const w = l.oeuvre
        ap.innerHTML = `${img(w, 'm-jaquette')}<div><p class="t-section">${esc(w.title)}</p><p class="t-secondaire t-dim">${esc(w.by || '')}</p></div>
          ${w.series && chezMoi(w) ? `<div class="m-etagere" style="--h:64px;--w:8px;margin:0 0 12px">${dos(w, { max: 26 })}</div>` : ''}
          <p class="t-secondaire">${l.catalogue ? esc(w.reason || 'Pas encore chez toi.') : phrase(w)}</p>
          <div class="m-pile m-pousse" style="--gap:8px;margin-top:auto;width:100%">${l.catalogue ? `<button class="iozy-btn m-btn--primaire">${icon('plus', 18)}Ajouter à ma collection</button><button class="iozy-btn m-btn--verre">${icon('bookmark', 18)}Mettre de côté</button>` : `<a class="iozy-btn m-btn--verre" href="${url('fiche.html', { id: w.id })}">Ouvrir la fiche</a>`}</div>`
      } else if (l) ap.innerHTML = `<i class="t-vive">${icon(l.icone || 'search', 40)}</i><p class="t-section">${l.nom}</p><p class="t-secondaire t-dim">${l.aide || ''}</p>`
      else ap.innerHTML = ''
    },
    agir(i, ctrl) {
      const l = palette.lignes[i]
      if (!l) return
      if (l.geste) { palette.fermer(); return geste(l.geste[0], l.oeuvre, l.geste[1]) }
      if (l.href) return (location.href = l.href)
      if (l.oeuvre && !l.reponse) location.href = url('fiche.html', { id: l.oeuvre.id })
    },
  }

  // ---- gestures: they change the data in memory, say it, and can be undone ----
  let redessiner = () => {}
  function geste(nom, w, n) {
    const s = w.series
    const avant = JSON.stringify({ o: s ? s.owned : w.owned, w: s ? s.wished : w.wished, i: s && s.intent })
    const quoi = s && n ? `${w.title}, tome ${n}` : w.title
    let texte = ''
    if (nom === 'avoir') {
      if (s) { if (!s.owned.includes(n)) s.owned.push(n); s.wished = s.wished.filter((x) => x !== n) } else { w.owned = true; w.wished = false }
      const r = D.releases.find((x) => x.work === w.id && x.volume === (n || null) && x.state === 'out')
      if (r) r.state = 'arrived'
      texte = `${quoi} : ajouté à ta collection`
    } else if (nom === 'envie') {
      if (s) { if (!s.wished.includes(n)) s.wished.push(n) } else w.wished = true
      texte = `${quoi} : mis de côté`
    } else if (nom === 'reprendre') { s.intent = 'continue'; texte = `${w.title} : série reprise` }
    volet.fermer()
    redessiner()
    toast(texte, () => {
      const b = JSON.parse(avant)
      if (s) { s.owned = b.o; s.wished = b.w; s.intent = b.i } else { w.owned = b.o; w.wished = b.w }
      redessiner()
    })
  }

  // ---- a mockup page ----
  function page(def) {
    const etats = def.etats || [['normal', 'Normal']]
    const etat = etats.some(([id]) => id === params.get('etat')) ? params.get('etat') : etats[0][0]
    const nomEtat = (etats.find(([id]) => id === etat) || [])[1]
    document.title = `${def.titre} · ${nomEtat} · maquette IozyCore`
    const opt = typeof def.options === 'function' ? def.options(etat) : def.options || {}
    const c = def.coque === false ? { barre: '', onglets: '' } : coque({ ...def, ...opt })
    const lienEtat = ([id, nom]) => `<a href="${ici({ etat: id, palette: null })}" ${id === etat && !params.has('palette') ? 'aria-current="true"' : ''}>${nom}</a>`
    const outils = `<details class="m-etats"><summary>${icon('layers', 14)}Maquette · ${esc(def.titre)}</summary><div>
      <p>États de cet écran</p>${etats.map(lienEtat).join('')}
      ${def.coque === false ? '' : `<p>La palette</p>${[['vide', 'Vide : gestes et récents'], ['hades', 'Résultats'], ['frieren 14', 'Une question, un geste'], ['budget', 'Une réponse calculée'], ['zelda wind', 'Rien trouvé'], ['panne', 'Une source en panne']].map(([q, nom]) => `<a href="${ici({ palette: q })}" ${params.get('palette') === q ? 'aria-current="true"' : ''}>${nom}</a>`).join('')}`}
      <p>Affichage</p><a href="${ici({ theme: theme === 'dark' ? 'clair' : null })}">Passer en thème ${theme === 'dark' ? 'clair' : 'sombre'}</a>
      <a href="${base}index.html">Retour à la galerie</a></div></details>`
    document.body.insertAdjacentHTML('afterbegin', `<div class="m-fond"></div>${c.barre}<main id="ecran" class="m-page"></main>${c.onglets}<div id="m-calques"></div>${outils}`)
    const ecran = document.getElementById('ecran')
    redessiner = () => {
      const t = typeof def.teinte === 'function' ? def.teinte(etat) : def.teinte
      teinte(t ? work(t) : null)
      ecran.innerHTML = def.rendre(etat)
      if (def.apres) def.apres(etat, ecran)
    }
    redessiner()
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-palette]')) palette.ouvrir('')
      if (e.target.closest('[data-theme-bascule]')) location.href = ici({ theme: theme === 'dark' ? 'clair' : null })
      // Leaving asks for a second gesture: one press never signs out on its own.
      if (e.target.closest('[data-sortie]')) toast('Tu quittes IozyCore dans quelques secondes.', 'Rester')
      const g = e.target.closest('[data-geste]')
      if (g && g.dataset.oeuvre) geste(g.dataset.geste, work(g.dataset.oeuvre), g.dataset.tome ? +g.dataset.tome : undefined)
    })
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.ouvrir('') }
      if (e.key === 'Escape') { if (calques().querySelector('.m-palette')) palette.fermer(); else volet.fermer() }
    })
    if (params.has('palette')) palette.ouvrir(params.get('palette'))
  }

  window.Iozy = {
    data: D, params, theme, mobile, base, esc, icon, fmt, melange, TYPES, work, chezMoi, envie, nouveau, compte, suite, phrase, img, imgTome, secours, fondDos, dos,
    etagere, selection, actions, teinte, url, ici, volet, toast, voletOeuvre, palette, geste, page,
    redessiner: () => redessiner(),
  }
})()
