// Country and topic search for static info pages.
// Results prefer the language of the current page.
(function () {
  var items = [
    // Country rules (canonical language for that country)
    { labels: { en: 'United States', es: 'Estados Unidos', fr: 'États-Unis', de: 'Vereinigte Staaten' }, aliases: ['usa', 'us', 'america'], paths: { en: '/us-soft-serve-cleaning-rules' } },
    { labels: { en: 'Canada', es: 'Canadá', fr: 'Canada', de: 'Kanada' }, aliases: ['canadá', 'kanada', 'quebec', 'québec', 'ontario'], paths: { en: '/ca-soft-serve-cleaning-rules', fr: '/fr-ca/regles-nettoyage-machines-creme-glacee-molle' } },
    { labels: { en: 'United Kingdom', es: 'Reino Unido', fr: 'Royaume-Uni', de: 'Vereinigtes Königreich' }, aliases: ['uk', 'britain', 'england'], paths: { en: '/uk-soft-serve-cleaning' } },
    { labels: { en: 'Spain', es: 'España', fr: 'Espagne', de: 'Spanien' }, aliases: ['españa', 'spain'], paths: { en: '/es/normas-limpieza-maquinas-helado-soft', es: '/es/normas-limpieza-maquinas-helado-soft' } },
    { labels: { en: 'France', es: 'Francia', fr: 'France', de: 'Frankreich' }, aliases: ['francia', 'frankreich'], paths: { en: '/fr/regles-nettoyage-machines-glace-italienne', fr: '/fr/regles-nettoyage-machines-glace-italienne' } },
    { labels: { en: 'Germany', es: 'Alemania', fr: 'Allemagne', de: 'Deutschland' }, aliases: ['alemania', 'allemagne', 'deutschland'], paths: { en: '/de/softeis-maschinen-reinigung-vorschriften', de: '/de/softeis-maschinen-reinigung-vorschriften' } },
    { labels: { en: 'European Union', es: 'Unión Europea', fr: 'Union européenne', de: 'Europäische Union' }, aliases: ['eu'], paths: { en: '/eu-soft-serve-cleaning-rules' } },
    // Topic pages with language variants
    { labels: { en: 'Cleaning checklist', es: 'Lista de limpieza', fr: 'Liste de nettoyage', de: 'Reinigungscheckliste' }, aliases: ['checklist', 'checkliste', 'lista'], paths: { en: '/soft-serve-cleaning-checklist', es: '/es/lista-limpieza-soft-serve', fr: '/fr/liste-nettoyage-soft-serve', de: '/de/reinigungscheckliste-soft-serve' } },
    { labels: { en: 'What inspectors look for', es: 'Qué buscan los inspectores', fr: 'Ce que vérifient les inspecteurs', de: 'Was Kontrolleure prüfen' }, aliases: ['inspectors', 'inspectores', 'inspecteurs', 'inspektoren'], paths: { en: '/what-inspectors-look-for', es: '/es/que-buscan-los-inspectores', fr: '/fr/ce-que-recherchent-les-inspecteurs', de: '/de/was-inspektoren-pruefen' } },
    { labels: { en: 'How to verify a certificate', es: 'Cómo verificar un certificado', fr: 'Comment vérifier un certificat', de: 'Bescheinigung prüfen' }, aliases: ['zertifikat', 'verify', 'verificar', 'vérifier', 'verifizieren', 'qr'], paths: { en: '/how-to-verify-certificate', es: '/es/como-verificar-certificado', fr: '/fr/comment-verifier-un-certificat', de: '/de/zertifikat-verifizieren' } },
    { labels: { en: 'Soft-serve vs frozen yogurt', es: 'Helado soft y yogur helado', fr: 'Glace à l’italienne et yaourt glacé', de: 'Softeis und Frozen Yogurt' }, aliases: ['yogurt', 'yogur', 'yaourt'], paths: { en: '/soft-serve-vs-frozen-yogurt-cleaning', es: '/es/diferencias-soft-serve-yogurt-helado', fr: '/fr/differences-soft-serve-yaourt-glace', de: '/de/unterschiede-soft-serve-frozen-yogurt' } },
    { labels: { en: 'Heat-treatment machines', es: 'Máquinas de tratamiento térmico', fr: 'Machines à traitement thermique', de: 'Maschinen mit Wärmebehandlung' }, aliases: ['heat', 'térmico', 'thermique', 'wärme', '14 day', '14-day'], paths: { en: '/heat-treatment-soft-serve-machines', es: '/es/maquinas-tratamiento-termico', fr: '/fr/machines-traitement-thermique', de: '/de/waermebehandlungs-soft-serve-maschinen' } },
    { labels: { en: 'HACCP principles', es: 'Principios HACCP', fr: 'Principes HACCP', de: 'HACCP-Grundsätze' }, aliases: ['haccp'], paths: { en: '/haccp-soft-serve', es: '/es/haccp-soft-serve', fr: '/fr/haccp-soft-serve', de: '/de/haccp-soft-serve' } },
    { labels: { en: 'ISO 22000', es: 'ISO 22000', fr: 'ISO 22000', de: 'ISO 22000' }, aliases: ['iso', '22000'], paths: { en: '/iso-22000-soft-serve', es: '/es/iso-22000-soft-serve', fr: '/fr/iso-22000-soft-serve', de: '/de/iso-22000-soft-serve' } },
    { labels: { en: 'Australia', es: 'Australia', fr: 'Australie', de: 'Australien' }, aliases: ['au', 'oz', 'fsanz'], paths: { en: '/au-soft-serve-cleaning' } },
    { labels: { en: 'ISO 22002 prerequisite programmes', es: 'ISO 22002: programas de prerrequisitos', fr: 'ISO 22002 : programmes prérequis', de: 'ISO 22002: Präventivprogramme' }, aliases: ['iso 22002', 'prp', 'prps', '22002'], paths: { en: '/iso-22002-soft-serve' } },
    { labels: { en: 'Codex CXC 1-1969', es: 'Codex CXC 1-1969', fr: 'Codex CXC 1-1969', de: 'Codex CXC 1-1969' }, aliases: ['codex', 'cxc', 'food hygiene'], paths: { en: '/codex-food-hygiene-soft-serve' } },
    { labels: { en: 'NSF/ANSI 6 dispensing freezers', es: 'NSF/ANSI 6: máquinas dispensadoras de helado', fr: 'NSF/ANSI 6 : distributeurs de produits glacés', de: 'NSF/ANSI 6: Ausgabegeräte für Speiseeis' }, aliases: ['nsf', 'ansi 6', 'dispensing freezer'], paths: { en: '/nsf-ansi-6-dispensing-freezers' } }
  ];

  function lev(a, b) {
    var m = a.length, n = b.length, dp = [];
    for (var i = 0; i <= m; i++) { dp[i] = [i]; }
    for (var j = 1; j <= n; j++) dp[0][j] = j;
    for (var i = 1; i <= m; i++) {
      for (var j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  if (['en', 'es', 'fr', 'de'].indexOf(lang) === -1) lang = 'en';

  function labelOf(item) { return item.labels[lang] || item.labels.en; }
  function pathOf(item) { return item.paths[lang] || item.paths.en; }

  function score(item, q) {
    var targets = [labelOf(item)].concat(Object.keys(item.labels).map(function (k) { return item.labels[k]; })).concat(item.aliases);
    var best = Infinity;
    targets.forEach(function (t) {
      var tl = (t || '').toLowerCase();
      var s = (tl.indexOf(q) === 0 || tl.indexOf(' ' + q) !== -1) ? 0 : tl.indexOf(q) !== -1 ? 1 : 2 + lev(q, tl.slice(0, Math.max(q.length, 4)));
      if (s < best) best = s;
    });
    return best;
  }

  // Spelling mistakes (up to 2 letters off) count only when nothing contains the text.
  function match(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return items;
    var scored = items.map(function (item) { return { item: item, score: score(item, q) }; });
    // Words that start with the text, then text inside a word, then near spellings.
    var starts = scored.filter(function (x) { return x.score === 0; });
    var inside = scored.filter(function (x) { return x.score === 1; });
    var pool = starts.length ? starts : inside.length ? inside : (q.length >= 3 ? scored.filter(function (x) { return x.score <= 4; }) : []);
    return pool.sort(function (a, b) { return a.score - b.score; }).map(function (x) { return x.item; });
  }

  var text = {
    en: ['Search rules and guides', 'Country or topic, e.g. Canada', 'No match. Try a country name.'],
    es: ['Buscar normas y guías', 'País o tema, p. ej. Canadá', 'Sin resultados. Pruebe con un país.'],
    fr: ['Rechercher règles et guides', 'Pays ou sujet, p. ex. Canada', 'Aucun résultat. Essayez un pays.'],
    de: ['Regeln und Ratgeber suchen', 'Land oder Thema, z. B. Kanada', 'Kein Treffer. Versuchen Sie ein Land.'],
  }[lang];

  // Styles live here so the box looks the same on every page, whatever stylesheet it has.
  var css = ''
    + '.rules-search{position:relative;max-width:480px;margin:0 0 24px;font-family:"Public Sans",system-ui,sans-serif}'
    + '.rules-search label{display:block;margin:0 0 6px;font:600 .78rem/1.2 "Public Sans",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#55626a}'
    + '.rules-search-field{position:relative}'
    + '.rules-search-field svg{position:absolute;left:12px;top:50%;width:18px;height:18px;margin-top:-9px;color:#55626a;pointer-events:none}'
    + '.rules-search input{box-sizing:border-box;width:100%;min-height:44px;margin:0;padding:10px 12px 10px 40px;border:1px solid #a9b4ba;border-radius:4px;background:#fbfcfc;color:#1a2024;font:inherit;font-size:1rem;-webkit-appearance:none;appearance:none}'
    + '.rules-search input::placeholder{color:#7a868d}'
    + '.rules-search input:hover{border-color:#55626a}'
    + '.rules-search input:focus{outline:3px solid rgba(43,58,140,.35);outline-offset:0;border-color:#2b3a8c;background:#fff}'
    + '.rules-search input::-webkit-search-cancel-button{cursor:pointer}'
    + '.rules-results{position:absolute;z-index:20;left:0;right:0;top:100%;margin:4px 0 0;padding:4px 0;list-style:none;background:#fff;border:1px solid #c3ccd1;border-radius:4px;box-shadow:0 8px 24px rgba(26,32,36,.12);max-height:min(320px,60vh);overflow:auto}'
    + '.rules-results[hidden]{display:none}'
    + '.rules-results li{margin:0;padding:0}'
    + '.rules-results a{display:block;padding:9px 14px;color:#1a2024;text-decoration:none;line-height:1.35}'
    + '.rules-results a:hover,.rules-results a.is-active{background:#e7ebed;color:#2b3a8c}'
    + '.rules-empty{margin:0;padding:9px 14px;color:#55626a;font-size:.9rem}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var box = document.createElement('div');
  box.className = 'rules-search';
  box.setAttribute('role', 'search');
  box.innerHTML = '<label for="rules-country">' + text[0] + '</label>'
    + '<div class="rules-search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    + '<input id="rules-country" type="search" placeholder="' + text[1] + '" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="rules-results"></div>'
    + '<ul class="rules-results" id="rules-results" role="listbox" hidden></ul>';

  // Placement: a [data-rules-search] slot if the page has one, else under the logo.
  var slot = document.querySelector('[data-rules-search]');
  var brand = document.querySelector('.brand');
  if (slot) slot.appendChild(box);
  else if (brand && brand.parentNode) brand.parentNode.insertBefore(box, brand.nextSibling);
  else document.body.insertBefore(box, document.body.firstChild);

  var input = box.querySelector('input');
  var list = box.querySelector('.rules-results');
  var active = -1;

  function open(show) {
    list.hidden = !show;
    input.setAttribute('aria-expanded', show ? 'true' : 'false');
  }
  function setActive(i) {
    var links = list.querySelectorAll('a');
    active = Math.max(-1, Math.min(i, links.length - 1));
    for (var k = 0; k < links.length; k++) links[k].classList.toggle('is-active', k === active);
    if (active >= 0) { links[active].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', links[active].id); }
    else input.removeAttribute('aria-activedescendant');
  }
  function render() {
    var ms = match(input.value);
    list.innerHTML = ms.length
      ? ms.map(function (item, i) { return '<li role="presentation"><a role="option" id="rules-opt-' + i + '" href="' + pathOf(item) + '">' + labelOf(item) + '</a></li>'; }).join('')
      : '<li role="presentation"><p class="rules-empty">' + text[2] + '</p></li>';
    active = -1;
    open(true);
  }
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('keydown', function (e) {
    var links = list.querySelectorAll('a');
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) render(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { var target = links[active >= 0 ? active : 0]; if (target && input.value.trim()) { e.preventDefault(); location.href = target.getAttribute('href'); } }
    else if (e.key === 'Escape') { e.preventDefault(); open(false); }
  });
  document.addEventListener('click', function (e) { if (!box.contains(e.target)) open(false); });
  box.addEventListener('focusout', function () { setTimeout(function () { if (!box.contains(document.activeElement)) open(false); }, 0); });
})();
