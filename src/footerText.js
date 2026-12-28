// Footer text for the app (App.jsx) and the static rules pages (scripts/rules-i18n.mjs).
// Plain crawlable links: product sections, the cleaning rules for the visitor's
// language, the four language versions, and share links that need no scripts.
export const SITE = 'https://softservecert.com'
export const CONTACT = 'daniel@softservecert.com'
export const HOME = { en: '/', es: '/es', fr: '/fr', de: '/de' }
export const RULES = {
  en: '/us-soft-serve-cleaning-rules',
  es: '/es/normas-limpieza-maquinas-helado-soft',
  fr: '/fr/regles-nettoyage-machines-glace-italienne',
  de: '/de/softeis-maschinen-reinigung-vorschriften',
}
export const EU_RULES_EN = '/eu-soft-serve-cleaning-rules'
export const CA_RULES_EN = '/ca-soft-serve-cleaning-rules'
export const CA_RULES_FR = '/fr-ca/regles-nettoyage-machines-creme-glacee-molle'
// Every cleaning-rules page, in footer order: [key, language of the page, path].
export const RULE_PAGES = [
  ['us', 'en', RULES.en],
  ['ca', 'en', CA_RULES_EN],
  ['qc', 'fr', CA_RULES_FR],
  ['eu', 'en', EU_RULES_EN],
  ['es', 'es', RULES.es],
  ['fr', 'fr', RULES.fr],
  ['de', 'de', RULES.de],
]
// Info pages ("More guides" in the footer): [key, path per language]. English is the
// fallback for languages without their own version.
export const GUIDE_PAGES = [
  ['checklist', { en: '/soft-serve-cleaning-checklist', es: '/es/lista-limpieza-soft-serve', fr: '/fr/liste-nettoyage-soft-serve', de: '/de/reinigungscheckliste-soft-serve' }],
  ['inspectors', { en: '/what-inspectors-look-for', es: '/es/que-buscan-los-inspectores', fr: '/fr/ce-que-recherchent-les-inspecteurs', de: '/de/was-inspektoren-pruefen' }],
  ['heat', { en: '/heat-treatment-soft-serve-machines', es: '/es/maquinas-tratamiento-termico', fr: '/fr/machines-traitement-thermique', de: '/de/waermebehandlungs-soft-serve-maschinen' }],
  ['yogurt', { en: '/soft-serve-vs-frozen-yogurt-cleaning', es: '/es/diferencias-soft-serve-yogurt-helado', fr: '/fr/differences-soft-serve-yaourt-glace', de: '/de/unterschiede-soft-serve-frozen-yogurt' }],
  ['verifyHow', { en: '/how-to-verify-certificate', es: '/es/como-verificar-certificado', fr: '/fr/comment-verifier-un-certificat', de: '/de/zertifikat-verifizieren' }],
  ['haccp', { en: '/haccp-soft-serve', es: '/es/haccp-soft-serve', fr: '/fr/haccp-soft-serve', de: '/de/haccp-soft-serve' }],
  ['iso', { en: '/iso-22000-soft-serve', es: '/es/iso-22000-soft-serve', fr: '/fr/iso-22000-soft-serve', de: '/de/iso-22000-soft-serve' }],
  ['iso22002', { en: '/iso-22002-soft-serve' }],
  ['codex', { en: '/codex-food-hygiene-soft-serve' }],
  ['nsf', { en: '/nsf-ansi-6-dispensing-freezers' }],
  ['uk', { en: '/uk-soft-serve-cleaning' }],
  ['au', { en: '/au-soft-serve-cleaning' }],
]
/** Footer guide links for a language: [key, path, language of the page]. */
export function guidePagesFor(lang) {
  return GUIDE_PAGES.map(([key, paths]) => [key, paths[lang] || paths.en, paths[lang] ? lang : 'en'])
}

export const LANG_NAMES = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch' }

export const FOOTER_TEXT = {
  en: {
    tagline: 'SoftServeCert makes numbered cleaning certificates, with a QR code anyone can check, for soft-serve and frozen-yogurt machine technicians.',
    product: 'Product', generator: 'Generator', pricing: 'Pricing', faq: 'FAQ', verify: 'Verify a certificate',
    rules: 'Cleaning rules', rulesLinks: { us: 'United States, by state', ca: 'Canada, by province', qc: 'Quebec and Canada (in French)', eu: 'European Union (EU law)', es: 'Spain (in Spanish)', fr: 'France (in French)', de: 'Germany (in German)' },
    guides: 'More guides', guideLinks: { checklist: 'Cleaning checklist', inspectors: 'What inspectors look for', heat: 'Heat-treatment machines', yogurt: 'Soft-serve vs frozen yogurt', verifyHow: 'How to verify a certificate', haccp: 'HACCP and soft-serve', iso: 'ISO 22000 and soft-serve', iso22002: 'ISO 22002', codex: 'Codex CXC 1-1969', nsf: 'NSF/ANSI 6', uk: 'United Kingdom rules', au: 'Australia rules' },
    language: 'Language',
    share: 'Share SoftServeCert', shareText: 'SoftServeCert: cleaning certificates for soft-serve machine technicians',
    email: 'Email', copy: 'Copy link', copied: 'Link copied',
    disclaimer: 'Not affiliated with the FDA or any health department. Certificates are service records, not official permits.',
    about: 'About',
    contact: 'Contact',
    privacy: 'Privacy',
    terms: 'Terms',
  },
  es: {
    tagline: 'SoftServeCert crea registros de higiene numerados, con un código QR que cualquiera puede comprobar, para técnicos de máquinas de helado soft y de yogur helado.',
    product: 'Producto', generator: 'Generador', pricing: 'Precios', faq: 'Preguntas frecuentes', verify: 'Comprobar un certificado',
    rules: 'Normas de limpieza', rulesLinks: { us: 'Estados Unidos, por estado (en inglés)', ca: 'Canadá, por provincia (en inglés)', qc: 'Quebec y Canadá (en francés)', eu: 'Unión Europea (en inglés)', es: 'España, con fuentes oficiales', fr: 'Francia (en francés)', de: 'Alemania (en alemán)' },
    guides: 'Más guías', guideLinks: { checklist: 'Lista de limpieza', inspectors: 'Qué buscan los inspectores', heat: 'Máquinas de tratamiento térmico', yogurt: 'Helado soft y yogur helado', verifyHow: 'Cómo verificar un certificado', haccp: 'APPCC (HACCP)', iso: 'ISO 22000', iso22002: 'ISO 22002 (en inglés)', codex: 'Codex CXC 1-1969 (en inglés)', nsf: 'NSF/ANSI 6 (en inglés)', uk: 'Reino Unido (en inglés)', au: 'Australia (en inglés)' },
    language: 'Idioma',
    share: 'Compartir SoftServeCert', shareText: 'SoftServeCert: registros de limpieza para técnicos de máquinas de helado soft',
    email: 'Correo', copy: 'Copiar enlace', copied: 'Enlace copiado',
    disclaimer: 'Sin vínculo con ninguna autoridad sanitaria. Los registros documentan el servicio; no son permisos oficiales.',
    about: 'Quiénes somos',
    contact: 'Contacto',
    privacy: 'Privacidad',
    terms: 'Condiciones',
  },
  fr: {
    tagline: 'SoftServeCert crée des enregistrements d’hygiène numérotés, avec un QR code que chacun peut vérifier, pour les techniciens des machines à glace à l’italienne et à yaourt glacé.',
    product: 'Produit', generator: 'Générateur', pricing: 'Tarifs', faq: 'Questions fréquentes', verify: 'Vérifier un certificat',
    rules: 'Règles de nettoyage', rulesLinks: { us: 'États-Unis, par État (en anglais)', ca: 'Canada, par province (en anglais)', qc: 'Québec et Canada', eu: 'Union européenne (en anglais)', es: 'Espagne (en espagnol)', fr: 'France, avec les sources officielles', de: 'Allemagne (en allemand)' },
    guides: 'Autres guides', guideLinks: { checklist: 'Liste de nettoyage', inspectors: 'Ce que vérifient les inspecteurs', heat: 'Machines à traitement thermique', yogurt: 'Glace italienne et yaourt glacé', verifyHow: 'Vérifier un certificat', haccp: 'HACCP', iso: 'ISO 22000', iso22002: 'ISO 22002 (en anglais)', codex: 'Codex CXC 1-1969 (en anglais)', nsf: 'NSF/ANSI 6 (en anglais)', uk: 'Royaume-Uni (en anglais)', au: 'Australie (en anglais)' },
    language: 'Langue',
    share: 'Partager SoftServeCert', shareText: 'SoftServeCert : enregistrements de nettoyage pour les techniciens de machines à glace italienne',
    email: 'E-mail', copy: 'Copier le lien', copied: 'Lien copié',
    disclaimer: 'Sans lien avec une autorité sanitaire. Les enregistrements attestent l’intervention ; ce ne sont pas des autorisations officielles.',
    about: 'À propos',
    contact: 'Contact',
    privacy: 'Confidentialité',
    terms: 'Conditions',
  },
  de: {
    tagline: 'SoftServeCert erstellt nummerierte Hygienenachweise mit QR-Code zur Prüfung, für Techniker, die Softeis- und Frozen-Yogurt-Maschinen reinigen.',
    product: 'Produkt', generator: 'Generator', pricing: 'Preise', faq: 'Häufige Fragen', verify: 'Bescheinigung prüfen',
    rules: 'Reinigungsvorschriften', rulesLinks: { us: 'USA, nach Bundesstaat (auf Englisch)', ca: 'Kanada, nach Provinz (auf Englisch)', qc: 'Quebec und Kanada (auf Französisch)', eu: 'Europäische Union (auf Englisch)', es: 'Spanien (auf Spanisch)', fr: 'Frankreich (auf Französisch)', de: 'Deutschland, mit amtlichen Quellen' },
    guides: 'Weitere Ratgeber', guideLinks: { checklist: 'Reinigungscheckliste', inspectors: 'Was Kontrolleure prüfen', heat: 'Maschinen mit Wärmebehandlung', yogurt: 'Softeis und Frozen Yogurt', verifyHow: 'Nachweis prüfen', haccp: 'HACCP', iso: 'ISO 22000', iso22002: 'ISO 22002 (auf Englisch)', codex: 'Codex CXC 1-1969 (auf Englisch)', nsf: 'NSF/ANSI 6 (auf Englisch)', uk: 'Vereinigtes Königreich (auf Englisch)', au: 'Australien (auf Englisch)' },
    language: 'Sprache',
    share: 'SoftServeCert teilen', shareText: 'SoftServeCert: Reinigungsnachweise für Techniker von Softeismaschinen',
    email: 'E-Mail', copy: 'Link kopieren', copied: 'Link kopiert',
    disclaimer: 'Keine Verbindung zu einer Behörde. Die Nachweise belegen die Leistung; sie sind keine amtlichen Genehmigungen.',
    about: 'Über uns',
    contact: 'Kontakt',
    privacy: 'Datenschutz',
    terms: 'AGB',
  },
}

// Share icons: Facebook, X and WhatsApp from Simple Icons 16.41 (CC0); LinkedIn, email
// and link drawn here. [brand colour, SVG markup for a 24x24 viewBox].
export const SHARE_ICONS = {
  "facebook": [
    "#0866FF",
    "<path fill=\"currentColor\" d=\"M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z\"/>"
  ],
  "linkedin": [
    "#0A66C2",
    "<rect width=\"24\" height=\"24\" rx=\"3\" fill=\"currentColor\"/><circle cx=\"6.6\" cy=\"6.7\" r=\"1.9\" fill=\"#fff\"/><rect x=\"4.9\" y=\"9.6\" width=\"3.4\" height=\"9.6\" fill=\"#fff\"/><path fill=\"#fff\" d=\"M10.4 9.6h3.2v1.5c.5-.9 1.7-1.8 3.4-1.8 3.5 0 4.1 2.3 4.1 5.2v4.7h-3.4v-4.2c0-1.1 0-2.6-1.6-2.6s-1.9 1.2-1.9 2.5v4.3h-3.4z\"/>"
  ],
  "x": [
    "#000000",
    "<path fill=\"currentColor\" d=\"M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z\"/>"
  ],
  "whatsapp": [
    "#25D366",
    "<path fill=\"currentColor\" d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z\"/>"
  ],
  "email": [
    "#2b3a8c",
    "<rect x=\"2.5\" y=\"5\" width=\"19\" height=\"14\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"m3.5 6.5 8.5 6.5 8.5-6.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"
  ],
  "copy": [
    "#2b3a8c",
    "<path d=\"M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4L12 18.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>"
  ]
}

/** Inline SVG markup for a share icon. */
export function shareIconSvg(key) {
  const [color, inner] = SHARE_ICONS[key]
  return `<svg class="share-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" style="color:${color}">${inner}</svg>`
}

/** Share targets for a page URL; all plain links, no third-party scripts. */
export function shareLinks(lang, url = SITE + (HOME[lang] === '/' ? '/' : HOME[lang])) {
  const f = FOOTER_TEXT[lang]
  const u = encodeURIComponent(url)
  const text = encodeURIComponent(f.shareText)
  return [
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`, 'facebook'],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, 'linkedin'],
    ['X', `https://x.com/intent/post?url=${u}&text=${text}`, 'x'],
    ['WhatsApp', `https://wa.me/?text=${text}%20${u}`, 'whatsapp'],
    [f.email, `mailto:?subject=${text}&body=${u}`, 'email'],
  ]
}

/** Rules pages for a footer: the visitor's own country first, then the rest. */
export function rulePagesFor(lang) {
  const own = lang === 'en' ? 'us' : lang
  return [...RULE_PAGES.filter(([k]) => k === own), ...RULE_PAGES.filter(([k]) => k !== own)]
}
