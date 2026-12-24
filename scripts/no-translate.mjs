// Chrome can translate a page back to the browser's own language as soon as it loads,
// so picking "Deutsch" looked like it did nothing and the DE label became "OF".
// If the visitor picked this page's language on the site (saved as 'ssc-lang'), mark
// the page as not to be translated. Everyone else, such as an Italian visitor or
// someone coming from a search result, can still have it translated.
const SCRIPT = `<script>try{var h=document.documentElement;if(localStorage.getItem('ssc-lang')===h.lang){h.setAttribute('translate','no');var m=document.createElement('meta');m.name='google';m.content='notranslate';document.head.appendChild(m)}}catch(e){}</script>`

/** Adds the check at the top of <head>, before the browser looks at the text. */
export function withNoTranslate(html) {
  return html.replace(/<head>/, () => `<head>\n    ${SCRIPT}`)
}
