// Builds the Canada cleaning-rules pages: one in English, one in French for
// Quebec. Sources checked on 2026-12-21 (see docs/CA-REGULATIONS.md). Key finding:
// no federal rule for shops, and no province checked sets a cleaning interval in
// law. Only Quebec's food inspection agency (MAPAQ) gives numbers, as guidance
// for machines without a manufacturer's frequency. Never write "daily by law".
import { SITE, esc } from './rules-i18n.mjs'
import { renderPage } from './eu-rules-pages.mjs'
import { CA_RULES_EN, CA_RULES_FR } from '../src/footerText.js'

export { CA_RULES_EN, CA_RULES_FR }

const PUBLISHED = '2026-12-21'
const UPDATED = '2026-12-21'

const CFIA_LICENCE = 'https://inspection.canada.ca/en/food-licences/food-business-activities'
const ON_493 = 'https://www.ontario.ca/laws/regulation/170493'
const QC_MAPAQ = 'https://www.quebec.ca/sante/alimentation/salubrite-aliments-prevention-risques/etablissements-alimentaires/precautions-aliments-dangereux/creme-glacee-molle'
const BC_210 = 'https://free.bcpublications.ca/civix/document/id/complete/statreg/210_99'
const NS_CODE = 'https://www.novascotia.ca/sites/default/files/documents/1-4220/nova-scotia-food-retail-food-services-code-en.pdf'

const a = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`

const ALTERNATES = [
  `<link rel="alternate" hreflang="en-CA" href="${SITE}${CA_RULES_EN}" />`,
  `<link rel="alternate" hreflang="fr-CA" href="${SITE}${CA_RULES_FR}" />`,
].join('\n    ')

const EN = {
  locale: 'en-CA',
  title: 'Soft-serve machine cleaning rules in Canada, by province (2026) — SoftServeCert',
  desc: 'How often a soft-serve or frozen-yogurt machine must be cleaned in Canada: what Ontario, Quebec, British Columbia and Nova Scotia require, with links to the official sources.',
  h1: 'Soft-serve and frozen-yogurt machine cleaning rules in Canada',
  crumb: 'Canada cleaning rules',
  meta: `Updated <time datetime="${UPDATED}">21 December 2026</time>. A summary of official federal and provincial texts, not legal advice. Your provincial or local public health inspector enforces the rules and may ask for more. <a href="${CA_RULES_FR}" hreflang="fr-CA" lang="fr">Lire en français</a>.`,
  shortH: 'Short answer',
  facts: [
    '<strong>The provinces set the rules, not Ottawa.</strong> Restaurants, ice cream shops and other food premises are inspected under provincial and territorial law. The federal Safe Food for Canadians licence is not needed for a restaurant that sells food straight to its customers.',
    '<strong>No province we checked sets a number of days in law.</strong> Ontario’s Food Premises Regulation says food-contact surfaces are cleaned and sanitized “as often as is necessary to maintain such surfaces in a sanitary condition” (O. Reg. 493/17, s. 22). There is no rule like the US one (daily, or up to 14 days for heat-treatment machines).',
    `<strong>Quebec is the one place with numbers.</strong> Quebec’s food inspection agency (MAPAQ) says to follow the manufacturer’s cleaning frequency. If there is none, clean and sanitize twice a week for machines with a refrigerated cabinet or top filling, and every two weeks for machines with a built-in pasteurizer. This is official guidance, not a regulation. <a href="${CA_RULES_FR}" hreflang="fr-CA" lang="fr">Page en français</a>.`,
    '<strong>Write the plan down.</strong> British Columbia requires written sanitation procedures that cover how equipment is cleaned and sanitized, with which agents and at what strength. Nova Scotia requires a written sanitation program with monitoring records. Quebec says cleaning records must be kept up to date.',
    '<strong>There is no official certificate.</strong> No Canadian authority issues cleaning certificates for soft-serve machines. The technician’s record shows what was cleaned, when, how and by whom.',
  ],
  tableH: 'Rules by province',
  tableIntro: 'Federal and provincial texts that touch soft-serve machine cleaning. Provinces not listed have not been checked line by line yet; their general food premises rules still apply.',
  cols: ['Rule', 'What it requires', 'Source'],
  rows: [
    ['Canada: Safe Food for Canadians Regulations (CFIA)', 'A restaurant or similar business that sends or conveys food directly to consumers does not need a federal food licence. Shops are inspected by the province or territory.', a(CFIA_LICENCE, 'inspection.canada.ca')],
    ['Ontario: O. Reg. 493/17 (Food Premises), s. 22', 'Food-contact surfaces of equipment are cleaned and sanitized as often as necessary to keep them sanitary. No set interval and no cleaning log required by the regulation.', a(ON_493, 'ontario.ca')],
    ['Quebec: MAPAQ, Crème glacée molle (soft ice cream)', 'Follow the manufacturer’s detergent, method, water temperature and frequency. Without manufacturer instructions: twice a week for machines with a refrigerated cabinet or top filling, every two weeks for machines with a built-in pasteurizer. Staff trained on the written procedure; cleaning records kept up to date; fridge and mix-tank temperatures logged. Also covers frozen yogurt, milkshake, slush and vegan frozen dessert machines.', a(QC_MAPAQ, 'quebec.ca')],
    ['British Columbia: B.C. Reg. 210/99 (Food Premises Regulation), ss. 17, 24', 'Equipment and food-contact surfaces washed and sanitized in a way that removes contamination (s. 17). Written sanitation procedures with the cleaning and sanitizing requirements for the equipment, and the cleaning and sanitizing agents with their concentrations (s. 24).', a(BC_210, 'bcpublications.ca')],
    ['Nova Scotia: Food Retail & Food Services Code, 4.2.1, 4.2.3', 'A written sanitation program that includes inspection and monitoring records (4.2.1). Food-contact surfaces cleaned and sanitized at a frequency that prevents build-up (4.2.3); no soft-serve interval.', a(NS_CODE, 'novascotia.ca')],
  ],
  recordH: 'What to record at each cleaning',
  recordIntro: 'No province gives a form. A record that answers what, when, how and who covers what BC, Nova Scotia and Quebec ask for:',
  record: ['Date and time of the cleaning, and the next one due under the manual or your plan', 'Machine: make, model and serial number', 'Parts taken apart, washed and sanitized; seals and gaskets checked or replaced', 'Detergent and sanitizer used, with their strength', 'Name and signature of the person who did it', 'Problems found and what was done', 'In Quebec: fridge and mix-tank temperatures'],
  faqH: 'Questions',
  faq: [
    ['How often must a soft-serve machine be cleaned in Canada?', 'No federal or provincial law we checked sets a fixed number of days. Follow the machine manufacturer’s frequency and your written cleaning plan. In Quebec, MAPAQ says that if the manufacturer gives no frequency, machines with a refrigerated cabinet or top filling are cleaned twice a week and machines with a built-in pasteurizer every two weeks.'],
    ['Does Ontario require daily cleaning of soft-serve machines?', 'Not in so many words. Ontario Regulation 493/17 says food-contact surfaces are cleaned and sanitized as often as necessary to keep them sanitary. Your public health inspector judges what is necessary, usually against the manufacturer’s manual.'],
    ['Do the US 14-day heat-treatment rules apply in Canada?', 'No. Those come from US state codes. In Canada the interval comes from the manufacturer’s manual and, in Quebec, MAPAQ’s guidance of every two weeks for machines with a built-in pasteurizer.'],
    ['Is there an official cleaning certificate for soft-serve machines in Canada?', 'No. No federal or provincial authority issues one. Keeping the machine clean is the food business’s duty, and the technician’s record is the proof it was done.'],
  ],
  sourcesH: 'Official sources',
  sources: [
    [CFIA_LICENCE, 'Food business activities that require a licence under the Safe Food for Canadians Regulations (CFIA)'],
    [ON_493, 'Ontario Regulation 493/17: Food Premises (Health Protection and Promotion Act)'],
    [QC_MAPAQ, 'Crème glacée molle et recommandations aux exploitants de machines (Gouvernement du Québec, MAPAQ, in French)'],
    [BC_210, 'British Columbia Food Premises Regulation, B.C. Reg. 210/99'],
    [NS_CODE, 'Nova Scotia Food Retail & Food Services Code'],
  ],
  ctaH: 'Keep the record inspectors ask for',
  ctaText: 'SoftServeCert makes a numbered certificate of service of what was cleaned, when, how and by whom, with your province’s rule printed on it and a QR code to check it.',
  ctaBtn: 'Try the generator',
  ctaHref: '/en#generator',
}

const FR = {
  locale: 'fr-CA',
  title: 'Nettoyage des machines à crème glacée molle : règles au Québec et au Canada (2026) — SoftServeCert',
  desc: 'À quelle fréquence nettoyer une machine à crème glacée molle ou à yogourt glacé au Québec et dans le reste du Canada : ce que disent le MAPAQ et les provinces, avec les sources officielles.',
  h1: 'Règles de nettoyage des machines à crème glacée molle et à yogourt glacé au Québec et au Canada',
  crumb: 'Règles au Canada',
  meta: `Mis à jour le <time datetime="${UPDATED}">21 décembre 2026</time>. Synthèse de textes officiels fédéraux et provinciaux, pas un avis juridique. L’inspecteur de votre province peut exiger davantage. <a href="${CA_RULES_EN}" hreflang="en-CA" lang="en">Read in English</a>.`,
  shortH: 'L’essentiel',
  facts: [
    '<strong>Ce sont les provinces qui encadrent les restaurants.</strong> Les restaurants, bars laitiers et commerces d’alimentation sont inspectés selon les règles provinciales et territoriales. La licence fédérale pour des aliments salubres au Canada n’est pas exigée d’un restaurant qui vend directement aux consommateurs.',
    '<strong>Le Québec donne des fréquences.</strong> Le MAPAQ demande de suivre les instructions du fabricant (détergent, méthode, température de l’eau, fréquence). À défaut : « deux fois par semaine pour les machines avec cabinet réfrigéré ou avec remplissage par le haut » et « toutes les deux semaines pour les machines à pasteurisateur intégré ». Il s’agit de recommandations officielles, pas d’un règlement.',
    '<strong>Il faut tenir des registres.</strong> Selon le MAPAQ, « les registres de nettoyage et d’assainissement des machines à crème glacée molle doivent être tenus à jour ». Il recommande aussi un registre des températures du réfrigérateur et du réservoir à mélange.',
    '<strong>Ailleurs au Canada, aucun nombre de jours.</strong> En Ontario, les surfaces en contact avec les aliments sont nettoyées et désinfectées aussi souvent que nécessaire pour rester salubres (Règl. de l’Ont. 493/17, art. 22). La Colombie-Britannique et la Nouvelle-Écosse exigent un programme d’assainissement écrit. Il n’existe pas de règle comme aux États-Unis (tous les jours, ou jusqu’à 14 jours pour les machines à traitement thermique).',
    '<strong>Il n’existe pas de certificat officiel.</strong> Aucune autorité canadienne ne délivre de certificat de nettoyage des machines à crème glacée molle. Le registre du technicien prouve quoi, quand, comment et par qui.',
  ],
  tableH: 'Textes applicables',
  tableIntro: 'Textes fédéraux et provinciaux sur le nettoyage des machines. Les provinces absentes du tableau n’ont pas encore été vérifiées en détail ; leurs règles générales sur les établissements alimentaires s’appliquent.',
  cols: ['Texte', 'Ce qu’il exige', 'Source'],
  rows: [
    ['Québec : MAPAQ, Crème glacée molle et recommandations aux exploitants de machines', 'Suivre les instructions du fabricant. Sans instructions : deux fois par semaine (cabinet réfrigéré ou remplissage par le haut), toutes les deux semaines (pasteurisateur intégré). Procédure accessible au personnel formé, registres de nettoyage et d’assainissement à jour, registre des températures. Vaut aussi pour les machines à yogourt glacé, à lait frappé, à barbotine et à desserts glacés végétaliens.', a(QC_MAPAQ, 'quebec.ca')],
    ['Canada : Règlement sur la salubrité des aliments au Canada (ACIA)', 'Pas de licence fédérale pour un restaurant ou une entreprise semblable qui achemine les aliments directement aux consommateurs. L’inspection relève de la province ou du territoire. Page en anglais.', a(CFIA_LICENCE, 'inspection.canada.ca')],
    ['Ontario : Règl. de l’Ont. 493/17 (Food Premises), art. 22', 'Surfaces en contact avec les aliments nettoyées et désinfectées aussi souvent que nécessaire pour rester salubres. Aucun délai ni registre de nettoyage imposé par le règlement. Texte en anglais.', a(ON_493, 'ontario.ca')],
    ['Colombie-Britannique : B.C. Reg. 210/99 (Food Premises Regulation), art. 17 et 24', 'Équipement lavé et désinfecté de façon à éliminer la contamination (art. 17). Procédures d’assainissement écrites, avec les exigences de nettoyage de l’équipement et les produits utilisés avec leur concentration (art. 24). Texte en anglais.', a(BC_210, 'bcpublications.ca')],
    ['Nouvelle-Écosse : Food Retail & Food Services Code, 4.2.1 et 4.2.3', 'Programme d’assainissement écrit avec des registres d’inspection et de surveillance (4.2.1). Surfaces en contact nettoyées et désinfectées assez souvent pour éviter l’accumulation (4.2.3). Texte en anglais.', a(NS_CODE, 'novascotia.ca')],
  ],
  recordH: 'Que noter à chaque nettoyage',
  recordIntro: 'Aucune province ne donne de modèle. Un registre qui répond à quoi, quand, comment et par qui couvre ce que demande le MAPAQ :',
  record: ['Date et heure du nettoyage, et le prochain prévu selon le fabricant ou votre plan', 'Machine : marque, modèle et numéro de série', 'Pièces démontées, lavées et assainies ; joints vérifiés ou remplacés', 'Détergent et désinfectant utilisés, avec leur concentration', 'Nom et signature de la personne qui l’a fait', 'Anomalies constatées et mesures prises', 'Températures du réfrigérateur et du réservoir à mélange'],
  faqH: 'Questions',
  faq: [
    ['À quelle fréquence faut-il nettoyer une machine à crème glacée molle au Québec ?', 'Selon la fréquence indiquée par le fabricant. Si le fabricant n’en donne pas, le MAPAQ recommande de nettoyer et d’assainir deux fois par semaine les machines avec cabinet réfrigéré ou remplissage par le haut, et toutes les deux semaines les machines à pasteurisateur intégré.'],
    ['Faut-il tenir un registre de nettoyage ?', 'Oui, selon le MAPAQ : les registres de nettoyage et d’assainissement des machines à crème glacée molle doivent être tenus à jour. Le MAPAQ recommande aussi de noter les températures du réfrigérateur et du réservoir à mélange.'],
    ['Existe-t-il un certificat officiel de nettoyage des machines à crème glacée molle ?', 'Non. Aucune autorité fédérale ou provinciale ne délivre ce certificat. Le nettoyage est la responsabilité de l’exploitant ; le registre du technicien prouve qu’il a été fait.'],
  ],
  sourcesH: 'Sources officielles',
  sources: [
    [QC_MAPAQ, 'Crème glacée molle et recommandations aux exploitants de machines (Gouvernement du Québec, MAPAQ)'],
    [CFIA_LICENCE, 'Food business activities that require a licence (Agence canadienne d’inspection des aliments, page en anglais)'],
    [ON_493, 'Ontario Regulation 493/17: Food Premises (en anglais)'],
    [BC_210, 'Food Premises Regulation, B.C. Reg. 210/99 (en anglais)'],
    [NS_CODE, 'Nova Scotia Food Retail & Food Services Code (en anglais)'],
  ],
  ctaH: 'Tenez le registre que demande l’inspecteur',
  ctaText: 'SoftServeCert crée un certificat d’intervention numéroté indiquant quoi, quand, comment et par qui, avec la règle de votre province et un code QR pour le vérifier. Le formulaire canadien est en anglais pour l’instant.',
  ctaBtn: 'Essayer le générateur',
  ctaHref: '/en#generator',
}

const OPTS = { alternates: ALTERNATES, noRedirect: true, published: PUBLISHED, updated: UPDATED }

export function caEnglishPage(assetTags) {
  return renderPage('en', EN, CA_RULES_EN, assetTags, OPTS)
}

export function caFrenchPage(assetTags) {
  return renderPage('fr', FR, CA_RULES_FR, assetTags, OPTS)
}
