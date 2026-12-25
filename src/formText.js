// What to say under a field of the certificate form that is blank or can't be right.
// Keys are field names. "wrong" holds dates that can't be true.
export const FORM_ERRORS = {
  en: {
    client: "Enter the client's business name.",
    location: 'Enter the store or site.',
    machine: 'Enter the make, model and serial number, or your asset number.',
    usState: 'Choose the state or province from the list.',
    heatCycle: 'Enter the date of the last heat cycle, or tick the box if the machine and log don\'t show it.',
    lockout: 'Choose what the lockout test showed.',
    heatLog: 'Choose whether the log is on site.',
    intervalBasis: 'Choose what the next due date is based on.',
    corrective: 'Say what was wrong and what you did.',
    date: 'Enter the date of service.',
    nextdue: 'Enter the next due date.',
    steps: 'Tick at least one thing you did.',
    stepsOther: 'Describe the other work, or untick Other.',
    result: 'Choose how you left the machine.',
    business: 'Enter your business name.',
    tech: "Enter the technician's name.",
    sanitizer: 'Enter the sanitizer you used.',
    concentration: 'Enter the concentration.',
    contact: 'Enter the contact time.',
    temp: 'Enter the temperature.',
    visual: 'Choose the result of the visual check.',
    wrong: {
      date: 'This date is in the future. Enter the day the work was done.',
      nextdue: 'This is before the date of service. Enter a later date.',
      heatCycle: 'This date is in the future. Enter the last heat cycle that finished.',
    },
    fix: (n) => (n === 1 ? "1 date can't be right. Correct it in the form." : `${n} dates can't be right. Correct them in the form.`),
  },
  es: {
    client: 'Escriba el nombre del cliente.',
    location: 'Escriba el local o la ubicación.',
    machine: 'Escriba la marca, el modelo y el número de serie, o su identificador del equipo.',
    date: 'Indique la fecha del servicio.',
    business: 'Escriba el nombre de su empresa.',
    tech: 'Escriba el nombre del técnico.',
    sanitizer: 'Indique el desinfectante que utilizó.',
    concentration: 'Indique la dosis.',
    contact: 'Indique el tiempo de contacto.',
    temp: 'Indique la temperatura.',
    visual: 'Elija el resultado de la verificación visual.',
    wrong: {
      date: 'Esta fecha es futura. Indique el día en que se hizo el trabajo.',
      nextdue: 'Es anterior a la fecha del servicio. Indique una fecha posterior.',
    },
    fix: (n) => (n === 1 ? 'Hay 1 fecha que no puede ser correcta. Corríjala en el formulario.' : `Hay ${n} fechas que no pueden ser correctas. Corríjalas en el formulario.`),
  },
  fr: {
    client: 'Saisissez le nom du client.',
    location: 'Saisissez l’établissement ou le lieu.',
    machine: 'Saisissez la marque, le modèle et le numéro de série, ou votre identifiant de l’équipement.',
    date: 'Indiquez la date de l’intervention.',
    business: 'Saisissez le nom de votre entreprise.',
    tech: 'Saisissez le nom du technicien.',
    sanitizer: 'Indiquez le désinfectant utilisé.',
    concentration: 'Indiquez la concentration.',
    contact: 'Indiquez le temps de contact.',
    temp: 'Indiquez la température.',
    visual: 'Choisissez le résultat du contrôle visuel.',
    wrong: {
      date: 'Cette date est dans le futur. Indiquez le jour où le travail a été fait.',
      nextdue: 'Cette date précède celle de l’intervention. Indiquez une date ultérieure.',
    },
    fix: (n) => (n === 1 ? '1 date ne peut pas être correcte. Corrigez-la dans le formulaire.' : `${n} dates ne peuvent pas être correctes. Corrigez-les dans le formulaire.`),
  },
  de: {
    client: 'Geben Sie den Namen des Kunden ein.',
    location: 'Geben Sie die Filiale oder den Standort ein.',
    machine: 'Geben Sie Marke, Modell und Seriennummer oder Ihre Gerätekennung ein.',
    date: 'Geben Sie das Datum der Arbeiten ein.',
    business: 'Geben Sie den Namen Ihres Unternehmens ein.',
    tech: 'Geben Sie den Namen der ausführenden Person ein.',
    sanitizer: 'Geben Sie das verwendete Desinfektionsmittel ein.',
    concentration: 'Geben Sie die Konzentration ein.',
    contact: 'Geben Sie die Einwirkzeit ein.',
    temp: 'Geben Sie die Temperatur ein.',
    visual: 'Wählen Sie das Ergebnis der Sichtkontrolle.',
    wrong: {
      date: 'Dieses Datum liegt in der Zukunft. Geben Sie den Tag ein, an dem gearbeitet wurde.',
      nextdue: 'Dieses Datum liegt vor dem Datum der Arbeiten. Geben Sie ein späteres Datum ein.',
    },
    fix: (n) => (n === 1 ? '1 Datum kann nicht stimmen. Korrigieren Sie es im Formular.' : `${n} Datumsangaben können nicht stimmen. Korrigieren Sie sie im Formular.`),
  },
}

// Dates that can't be true, by field name. ISO dates compare as text.
export function wrongDates({ date, nextdue, heatCycle }, today) {
  const wrong = []
  if (date && date > today) wrong.push('date')
  if (date && nextdue && nextdue < date) wrong.push('nextdue')
  if (/^\d/.test(heatCycle || '') && heatCycle > today) wrong.push('heatCycle')
  return wrong
}

export const FORM_TEXT = {
  en: {
    required: 'Required',
    askCustom: 'Need other fields?',
    toCustom: 'Build your own form',
    toStandard: 'Back to the standard form',
    more: 'Add more details: temperature, parts, photo note',
    today: 'Today',
    freeStart: 'Your first 5 certificates are free, no card needed. You need an account to issue one. Create it now or at the end: what you typed stays here.',
    freeLeft: (n) => `${n} of your 5 free certificates left.`,
    cleared: 'Form cleared.',
    undo: 'Undo',
  },
  es: {
    required: 'Obligatorio',
    askCustom: '¿Necesita otros campos?',
    toCustom: 'Crear un formulario propio',
    toStandard: 'Volver al formulario estándar',
    freeStart: 'Los 5 primeros certificados son gratis, sin tarjeta. Para emitir uno necesita una cuenta. Créela ahora o al final: lo que ha escrito se conserva.',
    freeLeft: (n) => (n === 1 ? 'Le queda 1 de sus 5 certificados gratis.' : `Le quedan ${n} de sus 5 certificados gratis.`),
    cleared: 'Formulario borrado.',
    undo: 'Deshacer',
  },
  fr: {
    required: 'Obligatoire',
    askCustom: 'Besoin d’autres champs ?',
    toCustom: 'Créer votre propre formulaire',
    toStandard: 'Revenir au formulaire standard',
    freeStart: 'Les 5 premiers certificats sont gratuits, sans carte bancaire. Il faut un compte pour en délivrer un. Créez-le maintenant ou à la fin : votre saisie est conservée.',
    freeLeft: (n) => (n === 1 ? 'Il vous reste 1 certificat gratuit sur 5.' : `Il vous reste ${n} certificats gratuits sur 5.`),
    cleared: 'Formulaire effacé.',
    undo: 'Annuler',
  },
  de: {
    required: 'Pflichtfeld',
    askCustom: 'Andere Felder nötig?',
    toCustom: 'Eigenes Formular erstellen',
    toStandard: 'Zurück zum Standardformular',
    freeStart: 'Die ersten 5 Bescheinigungen sind kostenlos, ohne Karte. Zum Ausstellen brauchen Sie ein Konto. Legen Sie es jetzt oder am Ende an: Ihre Eingaben bleiben erhalten.',
    freeLeft: (n) => `Noch ${n} von 5 kostenlosen Bescheinigungen übrig.`,
    cleared: 'Formular geleert.',
    undo: 'Rückgängig',
  },
}
