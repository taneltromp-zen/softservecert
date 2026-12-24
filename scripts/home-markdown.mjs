// The English home page as Markdown: headline, intro and FAQ from the site's own
// text, then the page list from llms.txt.
export function homeMarkdown(t, llms) {
  const faq = []
  for (let i = 1; t[`faq${i}q`]; i++) faq.push(`### ${t[`faq${i}q`]}\n\n${t[`faq${i}a`]}`)
  const pages = llms.slice(llms.indexOf('## When to use SoftServeCert')).trim()
  return `# ${t.heroTitle}\n\n${t.heroLead}\n\n[Make a certificate](https://softservecert.com/#generator) · [Verify a certificate](https://softservecert.com/verify)\n\n## ${t.faqTitle}\n\n${faq.join('\n\n')}\n\n${pages}\n`
}
