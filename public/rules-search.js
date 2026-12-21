// Country rules search for static info pages.
(function () {

  var style = document.createElement('style');
  style.textContent = '.rules-search{display:flex;flex-direction:column;gap:4px;margin:0 0 20px;max-width:320px}.rules-search label{font-size:.85rem;font-weight:600}.rules-search input{min-height:40px;padding:0 10px;border:1px solid var(--rule,#c3ccd1);border-radius:4px;background:#fff;font:500 .95rem var(--sans,system-ui)}.rules-results{list-style:none;margin:4px 0 0;padding:0;background:#fff;border:1px solid var(--rule,#c3ccd1);border-radius:4px;max-height:220px;overflow:auto}.rules-results a{display:block;padding:8px 12px;color:inherit;text-decoration:none}.rules-results a:hover{background:#e7ebed}.rules-empty{margin:4px 0 0;font-size:.85rem;color:#55626a}';
  document.head.appendChild(style);

  var countries = [
    { label: 'United States', aliases: ['usa', 'us', 'america', 'estados unidos', 'états-unis', 'vereinigte staaten'], path: '/us-soft-serve-cleaning-rules' },
    { label: 'Canada', aliases: ['canadá', 'kanada'], path: '/ca-soft-serve-cleaning' },
    { label: 'United Kingdom', aliases: ['uk', 'britain', 'england', 'reino unido', 'royaume-uni', 'vereinigtes königreich'], path: '/uk-soft-serve-cleaning' },
    { label: 'España', aliases: ['spain', 'espagne', 'spanien', 'españa'], path: '/es/normas-limpieza-maquinas-helado-soft' },
    { label: 'France', aliases: ['francia', 'frankreich', 'frança'], path: '/fr/regles-nettoyage-machines-glace-italienne' },
    { label: 'Deutschland', aliases: ['germany', 'alemania', 'allemagne'], path: '/de/softeis-maschinen-reinigung-vorschriften' },
    { label: 'European Union', aliases: ['eu', 'unión europea', 'union européenne', 'europäische union'], path: '/eu-soft-serve-cleaning-rules' }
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

  function match(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return countries;
    return countries.map(function (c) {
      var targets = [c.label].concat(c.aliases);
      var best = Infinity;
      targets.forEach(function (t) {
        var tl = t.toLowerCase();
        var s = tl.indexOf(q) !== -1 ? 0 : lev(q, tl.slice(0, Math.max(q.length, 4)));
        if (s < best) best = s;
      });
      return { c: c, score: best };
    }).filter(function (x) { return x.score <= 2; }).sort(function (a, b) { return a.score - b.score; }).map(function (x) { return x.c; });
  }

  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var label = lang === 'es' ? 'Normas por país' : lang === 'fr' ? 'Règles par pays' : lang === 'de' ? 'Regeln nach Land' : 'Rules by country';
  var ph = lang === 'es' ? 'Buscar país…' : lang === 'fr' ? 'Rechercher un pays…' : lang === 'de' ? 'Land suchen…' : 'Search country…';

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
    list.innerHTML = ms.map(function (c) { return '<li><a href="' + c.path + '">' + c.label + '</a></li>'; }).join('');
    empty.hidden = !input.value || ms.length > 0;
  }
  input.addEventListener('input', render);
  render();
})();
