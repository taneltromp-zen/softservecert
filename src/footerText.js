// Footer text for the app (App.jsx) and the static rules pages (scripts/rules-i18n.mjs).
// Plain crawlable links: product sections, the cleaning rules for the visitor's
// language, the four language versions, and share links that need no scripts.
export const SITE = 'https://softservecert.vercel.app'
export const HOME = { en: '/', es: '/es', fr: '/fr', de: '/de' }
export const RULES = {
  en: '/soft-serve-cleaning-rules',
  es: '/es/normas-limpieza-maquinas-helado-soft',
  fr: '/fr/regles-nettoyage-machines-glace-italienne',
  de: '/de/softeis-maschinen-reinigung-vorschriften',
}
export const LANG_NAMES = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch' }

export const FOOTER_TEXT = {
  en: {
    tagline: 'SoftServeCert makes numbered cleaning certificates, with a QR code anyone can check, for soft-serve and frozen-yogurt machine technicians.',
    product: 'Product', generator: 'Generator', pricing: 'Pricing', faq: 'FAQ', verify: 'Verify a certificate',
    rules: 'Cleaning rules', rulesLink: 'Rules by US state, with sources',
    language: 'Language',
    share: 'Share SoftServeCert', shareText: 'SoftServeCert: cleaning certificates for soft-serve machine technicians',
    email: 'Email', copy: 'Copy link', copied: 'Link copied',
    disclaimer: 'Not affiliated with the FDA or any health department. Certificates are service records, not official permits.',
  },
  es: {
    tagline: 'SoftServeCert crea registros de higiene numerados, con un código QR que cualquiera puede comprobar, para técnicos de máquinas de helado soft y de yogur helado.',
    product: 'Producto', generator: 'Generador', pricing: 'Precios', faq: 'Preguntas frecuentes', verify: 'Comprobar un certificado',
    rules: 'Normas de limpieza', rulesLink: 'Normas en España, con fuentes oficiales',
    language: 'Idioma',
    share: 'Compartir SoftServeCert', shareText: 'SoftServeCert: registros de limpieza para técnicos de máquinas de helado soft',
    email: 'Correo', copy: 'Copiar enlace', copied: 'Enlace copiado',
    disclaimer: 'Sin vínculo con ninguna autoridad sanitaria. Los registros documentan el servicio; no son permisos oficiales.',
  },
  fr: {
    tagline: 'SoftServeCert crée des enregistrements d’hygiène numérotés, avec un QR code que chacun peut vérifier, pour les techniciens des machines à glace à l’italienne et à frozen yogurt.',
    product: 'Produit', generator: 'Générateur', pricing: 'Tarifs', faq: 'Questions fréquentes', verify: 'Vérifier un certificat',
    rules: 'Règles de nettoyage', rulesLink: 'Règles en France, avec les sources officielles',
    language: 'Langue',
    share: 'Partager SoftServeCert', shareText: 'SoftServeCert : enregistrements de nettoyage pour les techniciens de machines à glace italienne',
    email: 'E-mail', copy: 'Copier le lien', copied: 'Lien copié',
    disclaimer: 'Sans lien avec une autorité sanitaire. Les enregistrements attestent l’intervention ; ce ne sont pas des autorisations officielles.',
  },
  de: {
    tagline: 'SoftServeCert erstellt nummerierte Hygienenachweise mit QR-Code zur Prüfung für Reinigungstechniker von Softeis- und Frozen-Yogurt-Maschinen.',
    product: 'Produkt', generator: 'Generator', pricing: 'Preise', faq: 'Häufige Fragen', verify: 'Bescheinigung prüfen',
    rules: 'Reinigungsvorschriften', rulesLink: 'Vorschriften in Deutschland, mit amtlichen Quellen',
    language: 'Sprache',
    share: 'SoftServeCert teilen', shareText: 'SoftServeCert: Reinigungsnachweise für Techniker von Softeismaschinen',
    email: 'E-Mail', copy: 'Link kopieren', copied: 'Link kopiert',
    disclaimer: 'Keine Verbindung zu einer Behörde. Die Nachweise belegen die Leistung; sie sind keine amtlichen Genehmigungen.',
  },
}

/** Share targets for a page URL; all plain links, no third-party scripts. */
export function shareLinks(lang, url = SITE + (HOME[lang] === '/' ? '/' : HOME[lang])) {
  const f = FOOTER_TEXT[lang]
  const u = encodeURIComponent(url)
  const text = encodeURIComponent(f.shareText)
  return [
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['X', `https://x.com/intent/post?url=${u}&text=${text}`],
    ['WhatsApp', `https://wa.me/?text=${text}%20${u}`],
    [f.email, `mailto:?subject=${text}&body=${u}`],
  ]
}
