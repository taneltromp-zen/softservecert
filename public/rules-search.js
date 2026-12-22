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
    { labels: { en: 'What inspectors look for', es: 'Qué buscan los inspectores', fr: 'Ce que recherchent les inspecteurs', de: 'Was Inspektoren prüfen' }, aliases: ['inspectors', 'inspectores', 'inspecteurs', 'inspektoren'], paths: { en: '/what-inspectors-look-for', es: '/es/que-buscan-los-inspectores', fr: '/fr/ce-que-recherchent-les-inspecteurs', de: '/de/was-inspektoren-pruefen' } },
    { labels: { en: 'How to verify a certificate', es: 'Cómo verificar un certificado', fr: 'Comment vérifier un certificat', de: 'Zertifikat verifizieren' }, aliases: ['verify', 'verificar', 'vérifier', 'verifizieren', 'qr'], paths: { en: '/how-to-verify-certificate', es: '/es/como-verificar-certificado', fr: '/fr/comment-verifier-un-certificat', de: '/de/zertifikat-verifizieren' } },
    { labels: { en: 'Soft-serve vs frozen yogurt', es: 'Soft-serve vs yogur helado', fr: 'Soft-serve vs yaourt glacé', de: 'Soft-Serve vs Frozen Yogurt' }, aliases: ['yogurt', 'yogur', 'yaourt'], paths: { en: '/soft-serve-vs-frozen-yogurt-cleaning', es: '/es/diferencias-soft-serve-yogurt-helado', fr: '/fr/differences-soft-serve-yaourt-glace', de: '/de/unterschiede-soft-serve-frozen-yogurt' } },
    { labels: { en: 'Heat-treatment machines', es: 'Máquinas de tratamiento térmico', fr: 'Machines à traitement thermique', de: 'Wärmebehandlungsmaschinen' }, aliases: ['heat', 'térmico', 'thermique', 'wärme', '14 day', '14-day'], paths: { en: '/heat-treatment-soft-serve-machines', es: '/es/maquinas-tratamiento-termico', fr: '/fr/machines-traitement-thermique', de: '/de/waermebehandlungs-soft-serve-maschinen' } },
    { labels: { en: 'HACCP principles', es: 'Principios HACCP', fr: 'Principes HACCP', de: 'HACCP-Grundsätze' }, aliases: ['haccp'], paths: { en: '/haccp-soft-serve', es: '/es/haccp-soft-serve', fr: '/fr/haccp-soft-serve', de: '/de/haccp-soft-serve' } },
    { labels: { en: 'ISO 22000', es: 'ISO 22000', fr: 'ISO 22000', de: 'ISO 22000' }, aliases: ['iso', '22000'], paths: { en: '/iso-22000-soft-serve', es: '/es/iso-22000-soft-serve', fr: '/fr/iso-22000-soft-serve', de: '/de/iso-22000-soft-serve' } },
    { labels: { en: 'Australia', es: 'Australia', fr: 'Australie', de: 'Australien' }, aliases: ['au', 'oz', 'fsanz'], paths: { en: '/au-soft-serve-cleaning' } },
    { labels: { en: 'ISO 22002 prerequisite programmes', es: 'ISO 22002 programas de prerrequisitos', fr: 'ISO 22002 programmes prérequis', de: 'ISO 22002 Präventivprogramme' }, aliases: ['iso 22002', 'prp', 'prps', '22002'], paths: { en: '/iso-22002-soft-serve' } },
    { labels: { en: 'Codex CXC 1-1969', es: 'Codex CXC 1-1969', fr: 'Codex CXC 1-1969', de: 'Codex CXC 1-1969' }, aliases: ['codex', 'cxc', 'food hygiene'], paths: { en: '/codex-food-hygiene-soft-serve' } },
    { labels: { en: 'NSF/ANSI 6 dispensing freezers', es: 'NSF/ANSI 6 congeladores dispensadores', fr: 'NSF/ANSI 6 congélateurs distributeurs', de: 'NSF/ANSI 6 Spendergefriergeräte' }, aliases: ['nsf', 'ansi 6', 'dispensing freezer'], paths: { en: '/nsf-ansi-6-dispensing-freezers' } }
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

  function match(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return items;
    return items.map(function (item) {
      var targets = [labelOf(item)].concat(Object.keys(item.labels).map(function (k) { return item.labels[k]; })).concat(item.aliases);
      var best = Infinity;
      targets.forEach(function (t) {
        var tl = (t || '').toLowerCase();
        var s = tl.indexOf(q) !== -1 ? 0 : lev(q, tl.slice(0, Math.max(q.length, 4)));
        if (s < best) best = s;
      });
      return { item: item, score: best };
    }).filter(function (x) { return x.score <= 2; }).sort(function (a, b) { return a.score - b.score; }).map(function (x) { return x.item; });
  }

  var label = lang === 'es' ? 'Buscar normas y temas' : lang === 'fr' ? 'Rechercher règles et sujets' : lang === 'de' ? 'Regeln und Themen suchen' : 'Search rules and topics';
  var ph = lang === 'es' ? 'País o tema…' : lang === 'fr' ? 'Pays ou sujet…' : lang === 'de' ? 'Land oder Thema…' : 'Country or topic…';

  var box = document.createElement('div');
  box.className = 'rules-search';
  box.innerHTML = '<label for="rules-country">' + label + '</label><input id="rules-country" type="search" placeholder="' + ph + '" autocomplete="off"><ul class="rules-results" role="listbox"></ul><p class="rules-empty" hidden>No match</p>';

  var brand = document.querySelector('.brand');
  if (brand && brand.parentNode) brand.parentNode.insertBefore(box, brand.nextSibling);
  else document.body.insertBefore(box, document.body.firstChild);

  var input = box.querySelector('input');
  var list = box.querySelector('.rules-results');
  var empty = box.querySelector('.rules-empty');

  function render() {
    var ms = match(input.value);
    list.innerHTML = ms.map(function (item) {
      return '<li><a href="' + pathOf(item) + '">' + labelOf(item) + '</a></li>';
    }).join('');
    empty.hidden = !input.value || ms.length > 0;
  }
  input.addEventListener('input', render);
  render();
})();
