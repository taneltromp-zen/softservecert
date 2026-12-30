// Builds the Spanish, French and German cleaning-rules pages. Each covers the
// rules in that country, from official EU and government sources checked on
// 2026-12-18 (see docs/ES-DE-FR-REGULATIONS.md). Key finding: none of the three
// countries sets a cleaning interval in law; EU Regulation 852/2004 requires a
// frequency "sufficient to avoid any risk of contamination", fixed in the
// business's HACCP plan. Never write "daily by law" on these pages.
import { SITE, RULES_PATHS, HOME_PATHS, EU_RULES_EN, esc, json, alternateLinks, languageRedirect, header, languageSaveScript, footer } from './rules-i18n.mjs'

const PUBLISHED = '2026-12-18'
const UPDATED = '2026-12-18'

const EUR_LEX_852 = { en: 'https://eur-lex.europa.eu/eli/reg/2004/852/2021-03-24/eng', es: 'https://eur-lex.europa.eu/eli/reg/2004/852/2021-03-24/spa', fr: 'https://eur-lex.europa.eu/eli/reg/2004/852/2021-03-24/fra', de: 'https://eur-lex.europa.eu/eli/reg/2004/852/2021-03-24/deu' }
const EUR_LEX_2073 = { en: 'https://eur-lex.europa.eu/eli/reg/2005/2073/oj/eng', es: 'https://eur-lex.europa.eu/eli/reg/2005/2073/oj/spa', fr: 'https://eur-lex.europa.eu/eli/reg/2005/2073/oj/fra', de: 'https://eur-lex.europa.eu/eli/reg/2005/2073/oj/deu' }

const BOE_1021 = 'https://www.boe.es/eli/es/rd/2022/12/13/1021/con'
const BOE_618 = 'https://www.boe.es/eli/es/rd/1998/04/17/618/con'
const LGL_SOFTEIS = 'https://www.lgl.bayern.de/lebensmittel/warengruppen/wc_42_speiseeis/et_softeis.htm'
const BERLIN_SPEISEEIS = 'https://berlin.de/ba-treptow-koepenick/_assets/aemter-und-se/ordnungsamt/mb_speiseeis.pdf'
const PAF_SPEISEEIS = 'https://www.landkreis-pfaffenhofen.de/media/9233/infoblatt_herstellung_speiseeis.pdf'
const UNITEIS = 'https://www.Dortmund.de/dortmund/projekte/rathaus/verwaltung/ordnungsamt/downloads/lebensmittelueberwachung/leitlinie-gute-hygiene-und-haccp-praxis_handwerkl._eishersteller.pdf'
const SP_HYGIENE = 'https://entreprendre.service-public.gouv.fr/vosdroits/F32189'
const AGRI_GBPH = 'https://agriculture.gouv.fr/guides-de-bonnes-pratiques-dhygiene-gbph'
const DDPP64 = 'https://www.pyrenees-atlantiques.gouv.fr/contenu/telechargement/4718/29181/file/Noteinfo_Glace_13_01.pdf'

const a = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`

const PAGES = {
  es: {
    locale: 'es-ES',
    title: 'Normas de limpieza de máquinas de helado soft en España (2026)',
    desc: 'Cada cuánto limpiar una máquina de helado soft en España: lo que exigen el Reglamento (CE) 852/2004 y el Real Decreto 1021/2022, con fuentes oficiales.',
    h1: 'Normas de limpieza de máquinas de helado soft y yogur helado en España',
    crumb: 'Normas de limpieza',
    meta: `Actualizado el <time datetime="${UPDATED}">18 de diciembre de 2026</time>. Resumen de textos oficiales de la UE y del BOE, no asesoramiento jurídico. El control corresponde a la autoridad sanitaria de su comunidad autónoma, que puede exigir más.`,
    shortH: 'Respuesta corta',
    facts: [
      '<strong>Ninguna norma fija un número de días.</strong> Ni la UE ni el Estado establecen cada cuántos días se limpia una máquina de helado soft. En España no hay una regla como la de Estados Unidos (a diario, o hasta 14 días en máquinas con tratamiento térmico).',
      `<strong>La regla es el Reglamento (CE) 852/2004.</strong> Los equipos en contacto con alimentos «deberán limpiarse perfectamente y, en caso necesario, desinfectarse. La limpieza y desinfección se realizarán con la frecuencia necesaria para evitar cualquier riesgo de contaminación» (anexo II, capítulo V).`,
      '<strong>La frecuencia la fija su plan APPCC.</strong> El Real Decreto 1021/2022 obliga a bares, restaurantes y comercios a tener un procedimiento APPCC actualizado, con una persona responsable. En la práctica, el plan de limpieza sigue el manual del fabricante de la máquina.',
      '<strong>Hay que poder demostrarlo.</strong> El artículo 5 del Reglamento 852/2004 exige documentos y registros proporcionados a la empresa, y la inspección puede pedir cualquier documentación pertinente (artículo 21 del Real Decreto 1021/2022).',
      '<strong>No existe un certificado oficial.</strong> Ninguna autoridad emite certificados de limpieza de máquinas de helado. El registro del técnico demuestra qué se limpió, cuándo, cómo y quién lo hizo.',
    ],
    tableH: 'Normas que se aplican',
    tableIntro: 'Normas vigentes de la UE y estatales que afectan a la limpieza de las máquinas. Las comunidades autónomas pueden publicar guías propias.',
    cols: ['Norma', 'Qué exige', 'Fuente'],
    rows: [
      ['Reglamento (CE) 852/2004, anexo II, capítulo V', 'Limpiar y, si es necesario, desinfectar los equipos con la frecuencia necesaria para evitar cualquier riesgo de contaminación.', a(EUR_LEX_852.es, 'EUR-Lex')],
      ['Reglamento (CE) 852/2004, artículo 5', 'Procedimiento basado en el APPCC, con documentos y registros según la naturaleza y el tamaño de la empresa, conservados durante un período adecuado.', a(EUR_LEX_852.es, 'EUR-Lex')],
      ['Reglamento (CE) 2073/2005, anexo I', 'Criterios microbiológicos del helado con ingredientes lácteos: ausencia de Salmonella en 25 g (fila 1.13) y límite de enterobacterias al final del proceso de elaboración (fila 2.2.8), es decir, en el helado que sale de la máquina. Un resultado insatisfactorio obliga a mejorar la higiene.', a(EUR_LEX_2073.es, 'EUR-Lex')],
      ['Real Decreto 1021/2022, artículo 20', 'Comercio minorista y restauración: procedimiento APPCC permanente y actualizado, con una persona responsable. Puede aplicarse de forma simplificada según la Comunicación 2020/C 199/01.', a(BOE_1021, 'BOE')],
      ['Real Decreto 1021/2022, artículo 21', 'Controles oficiales: el operador da acceso a instalaciones, equipos y a cualquier documentación pertinente.', a(BOE_1021, 'BOE')],
      ['Real Decreto 618/1998 (helados)', 'Solo siguen vigentes las definiciones y el etiquetado. Los artículos de higiene, incluido el artículo 9 sobre las máquinas elaboradoras-expendedoras, están derogados.', a(BOE_618, 'BOE')],
    ],
    recordH: 'Qué anotar en cada limpieza',
    recordIntro: 'El reglamento no da un modelo de registro. Un registro que responda a qué, cuándo, cómo y quién cubre lo que pide el artículo 5:',
    record: ['Fecha y hora de la limpieza, y la siguiente prevista según su plan', 'Máquina: marca, modelo y número de serie', 'Piezas desmontadas, lavadas y desinfectadas; juntas cambiadas', 'Producto de limpieza y desinfectante usados, con su dosis', 'Nombre y firma de quien lo hizo', 'Incidencias y medidas tomadas'],
    faqH: 'Preguntas',
    faq: [
      ['¿Cada cuánto hay que limpiar una máquina de helado soft en España?', 'No hay un plazo legal fijo. El Reglamento (CE) 852/2004 exige limpiar y desinfectar con la frecuencia necesaria para evitar cualquier riesgo de contaminación. La empresa fija esa frecuencia en su plan APPCC, normalmente siguiendo el manual del fabricante, y debe poder demostrar con registros que la cumple.'],
      ['¿Sigue vigente el Real Decreto 618/1998 de helados?', 'Solo en parte. Siguen vigentes las definiciones, las clases de helado y el etiquetado. Los artículos sobre higiene de los establecimientos y de las máquinas elaboradoras-expendedoras están derogados; hoy rigen el Reglamento (CE) 852/2004 y el Real Decreto 1021/2022.'],
      ['¿Existe un certificado oficial de limpieza de máquinas de helado?', 'No. Ninguna autoridad española ni europea emite ese certificado. La obligación de limpiar es de la empresa alimentaria; el registro del técnico es la prueba de que se hizo.'],
    ],
    sourcesH: 'Fuentes oficiales',
    sources: [
      [EUR_LEX_852.es, 'Reglamento (CE) n.º 852/2004, relativo a la higiene de los productos alimenticios (versión consolidada)'],
      [EUR_LEX_2073.es, 'Reglamento (CE) n.º 2073/2005, relativo a los criterios microbiológicos aplicables a los productos alimenticios'],
      [BOE_1021, 'Real Decreto 1021/2022, higiene en establecimientos de comercio al por menor (BOE, texto consolidado)'],
      [BOE_618, 'Real Decreto 618/1998, reglamentación técnico-sanitaria de helados (BOE, texto consolidado)'],
    ],
    ctaH: 'Lleve el registro que pide la inspección',
    ctaText: 'SoftServeCert genera un registro de higiene numerado con qué se limpió, cuándo, cómo y quién, y un código QR para comprobarlo.',
    ctaBtn: 'Probar el generador',
  },

  fr: {
    locale: 'fr-FR',
    title: 'Nettoyage des machines à glace italienne : règles en France (2026)',
    desc: 'À quelle fréquence nettoyer une machine à glace italienne en France : ce qu’exigent le règlement (CE) 852/2004 et les autorités, avec sources officielles.',
    h1: 'Règles de nettoyage des machines à glace italienne et à yaourt glacé en France',
    crumb: 'Règles de nettoyage',
    meta: `Mis à jour le <time datetime="${UPDATED}">18 décembre 2026</time>. Synthèse de textes officiels de l’UE et de l’État, pas un conseil juridique. Le contrôle relève de la DDPP (ou DDETSPP) de votre département, qui peut exiger davantage.`,
    shortH: 'L’essentiel',
    facts: [
      '<strong>Aucun texte ne fixe un nombre de jours.</strong> Ni l’UE ni la France n’imposent une fréquence chiffrée pour nettoyer une machine à glace italienne. Il n’existe pas de règle comparable à celle des États-Unis (tous les jours, ou jusqu’à 14 jours pour les machines à traitement thermique).',
      '<strong>La règle vient du règlement (CE) 852/2004.</strong> Les équipements en contact avec les denrées doivent « être effectivement nettoyés et, le cas échéant, désinfectés. Le nettoyage et la désinfection doivent avoir lieu à une fréquence suffisante pour éviter tout risque de contamination » (annexe II, chapitre V).',
      '<strong>La fréquence est fixée dans votre plan de maîtrise sanitaire.</strong> L’article 5 du règlement impose des procédures fondées sur les principes HACCP. En pratique, le plan de nettoyage suit la notice du fabricant de la machine et, le cas échéant, un guide de bonnes pratiques d’hygiène (GBPH) validé.',
      '<strong>Il faut pouvoir le prouver.</strong> Le règlement exige des documents et des enregistrements adaptés à la taille de l’entreprise. Lors d’un contrôle sanitaire, le gérant doit pouvoir présenter une fiche « nettoyage, dératisation et désinfection » avec la date des interventions et la signature du professionnel (service-public.fr).',
      '<strong>Il n’existe pas de certificat officiel.</strong> Aucune autorité ne délivre de certificat de nettoyage des machines à glace. L’enregistrement du technicien prouve ce qui a été fait, quand, comment et par qui.',
    ],
    tableH: 'Textes applicables',
    tableIntro: 'Textes européens en vigueur et documents des autorités françaises sur le nettoyage des machines.',
    cols: ['Texte', 'Ce qu’il exige', 'Source'],
    rows: [
      ['Règlement (CE) 852/2004, annexe II, chapitre V', 'Nettoyer et, le cas échéant, désinfecter les équipements à une fréquence suffisante pour éviter tout risque de contamination.', a(EUR_LEX_852.fr, 'EUR-Lex')],
      ['Règlement (CE) 852/2004, article 5', 'Procédures fondées sur les principes HACCP, avec des documents et des dossiers adaptés à la nature et à la taille de l’entreprise, conservés pendant une période appropriée.', a(EUR_LEX_852.fr, 'EUR-Lex')],
      ['Règlement (CE) 2073/2005, annexe I', 'Critères microbiologiques des glaces contenant des ingrédients laitiers : absence de salmonelles dans 25 g (ligne 1.13) et limite d’entérobactéries en fin de fabrication (ligne 2.2.8), c’est-à-dire dans la glace qui sort de la machine. Un résultat insatisfaisant impose d’améliorer l’hygiène.', a(EUR_LEX_2073.fr, 'EUR-Lex')],
      ['Service-public.fr, règles d’hygiène en restauration', 'Contrôles sans préavis. Le gérant présente notamment la fiche « nettoyage, dératisation et désinfection » (date des interventions, signature du professionnel) et les fiches d’enregistrement des températures.', a(SP_HYGIENE, 'service-public.fr')],
      ['Ministère de l’Agriculture, liste des GBPH validés', 'Guides validés notamment pour « Glacier – fabricant monovalent » (CNGF, mars 2000) et « Restauration rapide » (SNARR, 2024). Leur application est volontaire.', a(AGRI_GBPH, 'agriculture.gouv.fr')],
      ['DDPP des Pyrénées-Atlantiques, note d’information « Glaces »', 'Plan de maîtrise sanitaire fondé sur l’HACCP (article 5 du règlement 852/2004), conservation des glaces à –18 °C maximum, renvoi au guide de bonnes pratiques en glacerie de la CNGF.', a(DDPP64, 'pyrenees-atlantiques.gouv.fr')],
    ],
    recordH: 'Que noter à chaque nettoyage',
    recordIntro: 'Le règlement ne donne pas de modèle. Un enregistrement qui répond à quoi, quand, comment et par qui couvre ce que demande l’article 5 :',
    record: ['Date et heure du nettoyage, et le prochain prévu par votre plan', 'Machine : marque, modèle et numéro de série', 'Pièces démontées, lavées et désinfectées ; joints remplacés', 'Produit de nettoyage et désinfectant utilisés, avec leur dosage', 'Nom et signature de la personne qui l’a fait', 'Anomalies constatées et mesures prises'],
    faqH: 'Questions',
    faq: [
      ['À quelle fréquence faut-il nettoyer une machine à glace italienne en France ?', 'Aucun délai n’est fixé par la loi. Le règlement (CE) 852/2004 exige un nettoyage et une désinfection à une fréquence suffisante pour éviter tout risque de contamination. L’exploitant fixe cette fréquence dans son plan de maîtrise sanitaire, en général selon la notice du fabricant, et doit pouvoir prouver par ses enregistrements qu’il la respecte.'],
      ['Les guides de bonnes pratiques d’hygiène sont-ils obligatoires ?', 'Non. Les GBPH sont d’application volontaire. Ils aident à respecter le règlement 852/2004, mais un exploitant peut suivre son propre plan s’il démontre qu’il maîtrise les risques.'],
      ['Existe-t-il un certificat officiel de nettoyage des machines à glace ?', 'Non. Aucune autorité française ou européenne ne délivre ce certificat. L’obligation de nettoyer revient à l’exploitant ; l’enregistrement du technicien est la preuve que c’est fait.'],
    ],
    sourcesH: 'Sources officielles',
    sources: [
      [EUR_LEX_852.fr, 'Règlement (CE) n° 852/2004 relatif à l’hygiène des denrées alimentaires (version consolidée)'],
      [EUR_LEX_2073.fr, 'Règlement (CE) n° 2073/2005 concernant les critères microbiologiques applicables aux denrées alimentaires'],
      [SP_HYGIENE, 'Règles d’hygiène dans la restauration et les commerces alimentaires (Service Public Entreprendre)'],
      [AGRI_GBPH, 'Guides de bonnes pratiques d’hygiène (GBPH) validés (ministère de l’Agriculture)'],
      [DDPP64, 'Note d’information « Glaces » (DDPP des Pyrénées-Atlantiques)'],
    ],
    ctaH: 'Tenez l’enregistrement demandé au contrôle',
    ctaText: 'SoftServeCert crée un enregistrement d’hygiène numéroté indiquant ce qui a été nettoyé, quand, comment et par qui, avec un QR code pour le vérifier.',
    ctaBtn: 'Essayer le générateur',
  },

  de: {
    locale: 'de-DE',
    title: 'Softeismaschine reinigen: Vorschriften in Deutschland (2026)',
    desc: 'Wie oft eine Softeismaschine in Deutschland gereinigt werden muss: was Verordnung (EG) 852/2004 und Lebensmittelüberwachung verlangen, mit amtlichen Quellen.',
    h1: 'Reinigungsvorschriften für Softeis- und Frozen-Yogurt-Maschinen in Deutschland',
    crumb: 'Reinigungsvorschriften',
    meta: `Aktualisiert am <time datetime="${UPDATED}">18. Dezember 2026</time>. Zusammenfassung amtlicher Texte der EU und deutscher Behörden, keine Rechtsberatung. Zuständig ist die Lebensmittelüberwachung Ihres Kreises oder Ihrer Stadt; sie kann mehr verlangen.`,
    shortH: 'Kurz gesagt',
    facts: [
      '<strong>Kein Gesetz nennt eine feste Zahl von Tagen.</strong> Weder die EU noch Bund oder Länder schreiben vor, nach wie vielen Tagen eine Softeismaschine gereinigt wird. Eine Regel wie in den USA (täglich, oder bis zu 14 Tage bei Maschinen mit Wärmebehandlung) gibt es in Deutschland nicht.',
      '<strong>Maßgeblich ist die Verordnung (EG) 852/2004.</strong> Ausrüstungen, mit denen Lebensmittel in Berührung kommen, müssen „gründlich gereinigt und erforderlichenfalls desinfiziert werden. Die Reinigung und die Desinfektion muss so häufig erfolgen, dass kein Kontaminationsrisiko besteht“ (Anhang II Kapitel V).',
      '<strong>Die Häufigkeit legt Ihr HACCP-Konzept fest.</strong> Artikel 5 verlangt Verfahren nach den HACCP-Grundsätzen. Die Berliner Lebensmittelaufsicht und das Landratsamt Pfaffenhofen verlangen dazu einen schriftlichen Reinigungs- und Desinfektionsplan. In der Praxis folgt er der Anleitung des Maschinenherstellers.',
      '<strong>Sie müssen es belegen können.</strong> Die Verordnung verlangt Dokumente und Aufzeichnungen, angemessen zur Größe des Betriebs. Das Landratsamt Pfaffenhofen nennt eine Aufbewahrung von mindestens zwei Jahren.',
      '<strong>Eine amtliche Bescheinigung gibt es nicht.</strong> Keine Behörde stellt Reinigungsbescheinigungen für Softeismaschinen aus. Der Nachweis des Technikers belegt, was, wann, wie und durch wen gereinigt wurde.',
    ],
    tableH: 'Geltende Vorschriften und Behördenhinweise',
    tableIntro: 'Geltendes EU-Recht und Hinweise deutscher Lebensmittelüberwachungsbehörden zur Reinigung der Maschinen. Weitere Länder und Kreise können eigene Merkblätter haben.',
    cols: ['Vorschrift', 'Was sie verlangt', 'Quelle'],
    rows: [
      ['VO (EG) 852/2004, Anhang II Kapitel V', 'Ausrüstungen gründlich reinigen und erforderlichenfalls desinfizieren, so häufig, dass kein Kontaminationsrisiko besteht.', a(EUR_LEX_852.de, 'EUR-Lex')],
      ['VO (EG) 852/2004, Artikel 5', 'Verfahren nach HACCP-Grundsätzen, mit Dokumenten und Aufzeichnungen je nach Art und Größe des Betriebs, für einen angemessenen Zeitraum aufbewahrt.', a(EUR_LEX_852.de, 'EUR-Lex')],
      ['VO (EG) 2073/2005, Anhang I', 'Mikrobiologische Kriterien für Speiseeis mit Milchbestandteilen: keine Salmonellen in 25 g (Zeile 1.13) und Grenzwert für Enterobacteriaceae am Ende des Herstellungsprozesses (Zeile 2.2.8), beim Softeis also bei der Entnahme aus dem Automaten. Ein unbefriedigendes Ergebnis verlangt bessere Herstellungshygiene.', a(EUR_LEX_2073.de, 'EUR-Lex')],
      ['LGL Bayern, „Softeis“', 'Voraussetzung für hygienisch einwandfreies Softeis ist eine konsequente Hygiene bei der Herstellung und eine sorgfältige, sachgemäße Reinigung der Automaten, weil niedrige Temperaturen Keime nicht abtöten.', a(LGL_SOFTEIS, 'lgl.bayern.de')],
      ['Berliner Veterinär- und Lebensmittelaufsicht, Merkblatt Speiseeis (09/2021)', 'Ein Reinigungs- und Desinfektionsplan ist zu erarbeiten; Temperaturen von Kühl- und Tiefkühlgeräten sind zu messen und zu dokumentieren.', a(BERLIN_SPEISEEIS, 'berlin.de')],
      ['Landratsamt Pfaffenhofen, Infoblatt Herstellung von Speiseeis', 'Ein Plan für Reinigung und Desinfektion ist zu erstellen und anzuwenden; Aufzeichnungen, auch über Reinigung und Desinfektion, sind mindestens zwei Jahre aufzubewahren.', a(PAF_SPEISEEIS, 'landkreis-pfaffenhofen.de')],
      ['Uniteis-Leitlinie für handwerkliche Eishersteller (nationale Leitlinie nach Art. 7 und 8 VO 852/2004)', 'Eismaschinen und Pasteure mindestens täglich nach Arbeitsende reinigen und desinfizieren, nach Plan, kontrolliert und dokumentiert. Die Leitlinie gilt ausdrücklich nicht für Softeis; sie zeigt nur die gute Praxis bei anderen Eismaschinen.', a(UNITEIS, 'dortmund.de')],
    ],
    recordH: 'Was bei jeder Reinigung notiert werden sollte',
    recordIntro: 'Die Verordnung gibt kein Formular vor. Ein Nachweis, der die Fragen Was, Wann, Wie und Wer beantwortet, deckt ab, was Artikel 5 verlangt:',
    record: ['Datum und Uhrzeit der Reinigung, dazu die nächste laut Plan', 'Maschine: Hersteller, Modell und Seriennummer', 'Zerlegte, gereinigte und desinfizierte Teile; getauschte Dichtungen', 'Reinigungs- und Desinfektionsmittel mit Konzentration', 'Name und Unterschrift der ausführenden Person', 'Auffälligkeiten und ergriffene Maßnahmen'],
    faqH: 'Fragen',
    faq: [
      ['Wie oft muss eine Softeismaschine in Deutschland gereinigt werden?', 'Eine feste gesetzliche Frist gibt es nicht. Die Verordnung (EG) 852/2004 verlangt Reinigung und Desinfektion so häufig, dass kein Kontaminationsrisiko besteht. Der Betrieb legt die Häufigkeit in seinem HACCP-Konzept fest, meist nach der Herstelleranleitung, und muss mit Aufzeichnungen belegen können, dass er sie einhält.'],
      ['Gilt die Leitlinie für Eishersteller auch für Softeis?', 'Nein. Die Uniteis-Leitlinie für handwerkliche Eishersteller nimmt Softeis ausdrücklich aus. Ihre Vorgabe, Eismaschinen täglich nach Arbeitsende zu reinigen, ist für Softeismaschinen keine Pflicht, zeigt aber, was die Branche als gute Praxis ansieht.'],
      ['Gibt es eine amtliche Reinigungsbescheinigung für Softeismaschinen?', 'Nein. Keine deutsche oder europäische Behörde stellt eine solche Bescheinigung aus. Die Pflicht zur Reinigung liegt beim Lebensmittelunternehmer; der Nachweis des Technikers belegt, dass sie erfüllt wurde.'],
    ],
    sourcesH: 'Amtliche Quellen',
    sources: [
      [EUR_LEX_852.de, 'Verordnung (EG) Nr. 852/2004 über Lebensmittelhygiene (konsolidierte Fassung)'],
      [EUR_LEX_2073.de, 'Verordnung (EG) Nr. 2073/2005 über mikrobiologische Kriterien für Lebensmittel'],
      [LGL_SOFTEIS, 'Lebensmittel: Softeis (Bayerisches Landesamt für Gesundheit und Lebensmittelsicherheit)'],
      [BERLIN_SPEISEEIS, 'Merkblatt Speiseeis (Berliner Veterinär- und Lebensmittelaufsicht)'],
      [PAF_SPEISEEIS, 'Infoblatt Herstellung von Speiseeis (Landratsamt Pfaffenhofen a. d. Ilm)'],
      [UNITEIS, 'Leitlinie für eine gute Hygiene- und HACCP-Praxis für handwerkliche Eishersteller (Uniteis e. V., bereitgestellt von der Stadt Dortmund)'],
    ],
    ctaH: 'Führen Sie den Nachweis, den die Kontrolle sehen will',
    ctaText: 'SoftServeCert erstellt einen nummerierten Hygienenachweis darüber, was wann, wie und durch wen gereinigt wurde, mit einem QR-Code zur Prüfung.',
    ctaBtn: 'Generator ausprobieren',
  },
}

// English page with the EU-wide rules, for visitors anywhere in the EU who read
// English. Not part of the hreflang set (the English page there is the US one).
const EU_PAGE = {
  locale: 'en',
  title: 'Soft-serve machine cleaning rules in the EU (2026)',
  desc: 'How often a soft-serve machine must be cleaned in the EU: what Regulations (EC) 852/2004 and 2073/2005 require, and how Spain, France and Germany apply them.',
  h1: 'Soft-serve and frozen-yogurt machine cleaning rules in the European Union',
  crumb: 'EU cleaning rules',
  meta: `Updated <time datetime="${UPDATED}">18 December 2026</time>. A summary of official EU and national texts, not legal advice. Your local food inspection authority enforces the rules and may ask for more.`,
  shortH: 'Short answer',
  facts: [
    '<strong>No EU law sets a number of days.</strong> Neither the EU nor Spain, France or Germany says how many days may pass between cleanings of a soft-serve machine. There is no rule like the US one (daily, or up to 14 days for heat-treatment machines).',
    '<strong>The rule is Regulation (EC) 852/2004.</strong> Equipment that food touches must “be effectively cleaned and, where necessary, disinfected. Cleaning and disinfection are to take place at a frequency sufficient to avoid any risk of contamination” (Annex II, Chapter V).',
    '<strong>Your HACCP plan sets the frequency.</strong> Article 5 requires procedures based on HACCP principles. In practice the cleaning plan follows the machine maker’s manual.',
    '<strong>You must be able to show it.</strong> Article 5 also requires documents and records suited to the size of the business. Inspectors in Spain, France and Germany ask to see cleaning records.',
    '<strong>There is no official certificate.</strong> No EU or national authority issues cleaning certificates for soft-serve machines. The technician’s record shows what was cleaned, when, how and by whom.',
  ],
  tableH: 'EU rules that apply',
  tableIntro: 'EU regulations apply directly in every member state. National authorities enforce them and may publish their own guidance.',
  cols: ['Rule', 'What it requires', 'Source'],
  rows: [
    ['Regulation (EC) 852/2004, Annex II, Chapter V', 'Clean and, where necessary, disinfect equipment at a frequency sufficient to avoid any risk of contamination.', a(EUR_LEX_852.en, 'EUR-Lex')],
    ['Regulation (EC) 852/2004, Article 5', 'Procedures based on HACCP principles, with documents and records suited to the nature and size of the business, kept for an appropriate period.', a(EUR_LEX_852.en, 'EUR-Lex')],
    ['Regulation (EC) 2073/2005, Annex I', 'Microbiological criteria for ice cream containing milk ingredients: no Salmonella in 25 g (row 1.13) and a limit for Enterobacteriaceae at the end of manufacture (row 2.2.8), which means the ice cream as it leaves the machine. A bad result means hygiene must improve.', a(EUR_LEX_2073.en, 'EUR-Lex')],
  ],
  countriesH: 'How each country applies the rules',
  countriesIntro: 'Each page covers that country’s own laws and authority guidance, with links to the official sources, in the country’s language.',
  countries: [
    ['es', 'Spain', 'Royal Decree 1021/2022, Article 20: shops, bars and restaurants keep an up-to-date HACCP procedure with a named person responsible. The old hygiene articles of Royal Decree 618/1998 on ice cream machines are repealed.', 'Read the Spanish page'],
    ['fr', 'France', 'At a health inspection the manager must be able to show a cleaning, pest-control and disinfection sheet with the dates of each job and the professional’s signature (service-public.fr). Validated good hygiene practice guides help.', 'Read the French page'],
    ['de', 'Germany', 'Food inspection authorities in Berlin and Pfaffenhofen ask for a written cleaning and disinfection plan; Pfaffenhofen says to keep records for at least two years. The Bavarian food safety office publishes guidance on soft-serve.', 'Read the German page'],
  ],
  recordH: 'What to record at each cleaning',
  recordIntro: 'The regulation gives no form. A record that answers what, when, how and who covers what Article 5 asks for:',
  record: ['Date and time of the cleaning, and the next one due under your plan', 'Machine: make, model and serial number', 'Parts taken apart, washed and disinfected; seals replaced', 'Cleaning agent and disinfectant used, with their dose', 'Name and signature of the person who did it', 'Problems found and what was done'],
  faqH: 'Questions',
  faq: [
    ['How often must a soft-serve machine be cleaned in the EU?', 'No EU law sets a fixed interval. Regulation (EC) 852/2004 requires cleaning and disinfection at a frequency sufficient to avoid any risk of contamination. The business sets that frequency in its HACCP plan, usually following the machine maker’s manual, and must be able to show with records that it follows it.'],
    ['Is there an official EU cleaning certificate for ice cream machines?', 'No. No EU or national authority issues one. Cleaning is the food business’s duty, and the technician’s record is the proof it was done.'],
    ['Do the US 14-day heat-treatment rules apply in Europe?', 'No. Those come from US state codes. In the EU the interval comes from your HACCP plan and the maker’s manual.'],
  ],
  sourcesH: 'Official sources',
  sources: [
    [EUR_LEX_852.en, 'Regulation (EC) No 852/2004 on the hygiene of foodstuffs (consolidated text)'],
    [EUR_LEX_2073.en, 'Regulation (EC) No 2073/2005 on microbiological criteria for foodstuffs'],
    [BOE_1021, 'Spain: Royal Decree 1021/2022 (BOE, consolidated text, in Spanish)'],
    [SP_HYGIENE, 'France: hygiene rules for restaurants and food shops (Service Public Entreprendre, in French)'],
    [LGL_SOFTEIS, 'Germany: Softeis (Bavarian Health and Food Safety Authority, in German)'],
  ],
  ctaH: 'Keep the record inspectors ask for',
  ctaText: 'SoftServeCert makes a numbered hygiene record of what was cleaned, when, how and by whom, with a QR code to check it.',
  ctaBtn: 'Try the generator',
}

export const EU_RULES_LANGS = Object.keys(PAGES)

export function euRulesPage(lang, assetTags) {
  return renderPage(lang, PAGES[lang], RULES_PATHS[lang], assetTags, { inHreflangSet: true })
}

/** The English EU-wide page. */
export function euEnglishPage(assetTags) {
  return renderPage('en', EU_PAGE, EU_RULES_EN, assetTags, {})
}

// Where a rules page sends a shop that wants blank log sheets.
const LOG_KIT = {
  [EU_RULES_EN]: 'Free log sheets to print, in °C: <a href="/es/lista-limpieza-soft-serve#log-kit" hreflang="es">Español</a> · <a href="/fr/liste-nettoyage-soft-serve#log-kit" hreflang="fr">Français</a> · <a href="/de/reinigungscheckliste-soft-serve#log-kit" hreflang="de">Deutsch</a>',
  [RULES_PATHS.es]: 'Para anotarlo todo, descargue nuestro <a href="/es/lista-limpieza-soft-serve#log-kit">registro de limpieza gratis</a> (PDF y Excel).',
  [RULES_PATHS.fr]: 'Pour tout noter, téléchargez nos <a href="/fr/liste-nettoyage-soft-serve#log-kit">fiches de nettoyage gratuites</a> (PDF et Excel).',
  [RULES_PATHS.de]: 'Zum Festhalten gibt es unser <a href="/de/reinigungscheckliste-soft-serve#log-kit">kostenloses Reinigungsprotokoll</a> (PDF und Excel).',
}

/**
 * One rules page. Options: inHreflangSet (part of the four-language hreflang set,
 * current language marked in the switch), alternates (own hreflang links instead),
 * noRedirect (skip the saved-language redirect, for country pages outside the set),
 * published/updated (ISO dates, default the EU pages' dates).
 */
export function renderPage(lang, p, path, assetTags, { inHreflangSet = false, alternates = '', noRedirect = false, published = PUBLISHED, updated = UPDATED } = {}) {
  const url = SITE + path
  const home = HOME_PATHS[lang]
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: p.h1,
    description: p.desc,
    inLanguage: p.locale,
    datePublished: published,
    dateModified: updated,
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: 'SoftServeCert', url: SITE + '/' },
    publisher: { '@type': 'Organization', name: 'SoftServeCert', logo: { '@type': 'ImageObject', url: SITE + '/logo.png' } },
    image: SITE + '/og-image.png',
    citation: p.sources.map(([href]) => href),
  }
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: p.locale, mainEntity: p.faq.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })) }
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'SoftServeCert', item: SITE + home },
    { '@type': 'ListItem', position: 2, name: p.crumb, item: url },
  ] }

  return `<!DOCTYPE html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.desc)}" />
    <link rel="canonical" href="${url}" />
    ${inHreflangSet ? alternateLinks() : alternates}
    ${noRedirect ? '' : languageRedirect(lang)}
    <link rel="icon" href="/logo.svg" type="image/svg+xml" />
    <meta property="og:title" content="${esc(p.title)}" />
    <meta property="og:description" content="${esc(p.desc)}" />
    <meta property="og:image" content="${SITE}/og-image.png" />
    <meta property="og:url" content="${url}" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="${p.locale.replace('-', '_')}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${assetTags}
    <script type="application/ld+json">
${json(article)}
    </script>
    <script type="application/ld+json">
${json(faq)}
    </script>
    <script type="application/ld+json">
${json(crumbs)}
    </script>
  </head>
  <body>
    ${header(lang, inHreflangSet)}
    <main class="guide container narrow">
      <div data-rules-search></div>
      <p class="guide-crumbs"><a href="${home}">SoftServeCert</a> › ${esc(p.crumb)}</p>
      <h1>${esc(p.h1)}</h1>
      <p class="guide-meta">${p.meta}</p>

      <h2>${esc(p.shortH)}</h2>
      <ul class="guide-facts">
        ${p.facts.map((f) => `<li>${f}</li>`).join('\n        ')}
      </ul>

      <h2>${esc(p.tableH)}</h2>
      <p>${esc(p.tableIntro)}</p>
      <div class="guide-scroll"><table class="fields-table guide-table guide-table-eu">
        <thead><tr>${p.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>
          ${p.rows.map(([rule, what, src]) => `<tr><th scope="row">${esc(rule)}</th><td>${esc(what)}</td><td>${src}</td></tr>`).join('\n          ')}
        </tbody>
      </table></div>

${p.countries ? `      <h2>${esc(p.countriesH)}</h2>
      <p>${esc(p.countriesIntro)}</p>
      ${p.countries.map(([code, name, text, more]) => `<h3>${esc(name)}</h3>\n      <p>${esc(text)}${more ? ' ' + (RULES_PATHS[code] ? `<a href="${RULES_PATHS[code]}" hreflang="${code}" data-lang="${code}">${esc(more)}</a>` : `<a href="${esc(code)}">${esc(more)}</a>`) : ''}</p>`).join('\n      ')}

` : ''}      <h2>${esc(p.recordH)}</h2>
      <p>${esc(p.recordIntro)}</p>
      <ul class="guide-facts">
        ${p.record.map((r) => `<li>${esc(r)}</li>`).join('\n        ')}
      </ul>${LOG_KIT[path] ? `\n      <p>${LOG_KIT[path]}</p>` : ''}

      <h2>${esc(p.faqH)}</h2>
      ${p.faq.map(([q, ans]) => `<h3>${esc(q)}</h3>\n      <p>${esc(ans)}</p>`).join('\n      ')}

      <h2>${esc(p.sourcesH)}</h2>
      <ul class="guide-sources">
        ${p.sources.map(([href, text]) => `<li>${a(href, text)}</li>`).join('\n        ')}
      </ul>

      <section class="guide-cta">
        <h2>${esc(p.ctaH)}</h2>
        <p>${esc(p.ctaText)}</p>
        <p><a class="btn" href="${p.ctaHref || home + '#generator'}">${esc(p.ctaBtn)}</a></p>
      </section>
    </main>
    ${footer(lang, path)}
    ${languageSaveScript()}
    <script src="/rules-search.js" defer></script>
  </body>
</html>
`
}
