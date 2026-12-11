/* Loaded only on the English root "/". Runs before render.
   - A remembered manual choice (EN/UA switch) always wins.
   - Otherwise, on the very first visit only, browsers whose preferred
     language is Ukrainian go to /uk. Crawlers and returning visitors stay.
   Deep links are never redirected: this script is not on any other page. */
(function () {
  function go() {
    location.replace('/uk' + location.search + location.hash);
  }
  try {
    var store = window.localStorage;
    var saved = store.getItem('theapp-lang');
    var seen = store.getItem('theapp-visited');
    store.setItem('theapp-visited', '1');

    if (saved === 'uk') return go();
    if (saved || seen) return;
    if (/bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless/i.test(navigator.userAgent)) return;

    var first = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (/^uk(-|$)/i.test(first)) go();
  } catch (e) {
    /* storage blocked: keep English */
  }
})();
