// Counts page views with Vercel Web Analytics (no cookies). Loaded by every public page;
// scripts/visit-count.mjs adds the tag during the build.
(function () {
  // Only the live site: tests, local runs and preview deployments are not visitors.
  if (!/^(www\.)?softservecert\.com$/.test(location.hostname)) return;

  // The address can hold a certificate's verification code (/verify?id=…&code=…), or a sign-in
  // token after the #. Send the page and the ad tags (utm_…) only.
  function cleanUrl(address) {
    var url = new URL(address);
    var kept = new URLSearchParams();
    url.searchParams.forEach(function (value, key) {
      if (/^utm_(source|medium|campaign|content|term)$/.test(key)) kept.append(key, value);
    });
    url.search = kept.toString();
    url.hash = '';
    return url.href;
  }

  // Queued before the counter loads, so it already applies to the first page view.
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.va('beforeSend', function (event) {
    return Object.assign({}, event, { url: cleanUrl(event.url) });
  });

  var script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.defer = true;
  document.head.appendChild(script);
})();
