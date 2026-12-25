// US state cleaning rules for soft-serve and frozen-yogurt machines.
// Sources and research notes: docs/US-REGULATIONS.md (researched 2026-12-16).
// States without an entry in VERIFIED fall back to the FDA Food Code default.
// Text here is English only: the state picker is shown on the English form.
// Canadian provinces and territories share the picker (PROVINCES, researched
// 2026-12-21, see docs/CA-REGULATIONS.md). No province sets a soft-serve interval
// in law, so their rules never say "daily" and use days: null (the technician sets
// the next-due date) unless an official source gives a number.

export const FDA_CODE_URL = 'https://www.fda.gov/food/retail-food-protection/fda-food-code'

// FDA Food Code edition per state, from FDA's 2025 adoption report.
export const STATES = [
  ['AL', 'Alabama', '2013'], ['AK', 'Alaska', '2005'], ['AZ', 'Arizona', '2017'],
  ['AR', 'Arkansas', '2013'], ['CA', 'California', '2005'], ['CO', 'Colorado', '2022'],
  ['CT', 'Connecticut', '2022'], ['DE', 'Delaware', '2022'], ['DC', 'District of Columbia', '2009'],
  ['FL', 'Florida', '2017'], ['GA', 'Georgia', '2022'], ['HI', 'Hawaii', '2022'],
  ['ID', 'Idaho', '2013'], ['IL', 'Illinois', '2022'], ['IN', 'Indiana', '2022'],
  ['IA', 'Iowa', '2017'], ['KS', 'Kansas', '2017'], ['KY', 'Kentucky', '2013'],
  ['LA', 'Louisiana', '2001'], ['ME', 'Maine', '2009'], ['MD', 'Maryland', null],
  ['MA', 'Massachusetts', '2013'], ['MI', 'Michigan', '2009'], ['MN', 'Minnesota', '2013'],
  ['MS', 'Mississippi', '2022'], ['MO', 'Missouri', '2009'], ['MT', 'Montana', '2013'],
  ['NE', 'Nebraska', '2022'], ['NV', 'Nevada', '2009'], ['NH', 'New Hampshire', '2017'],
  ['NJ', 'New Jersey', '2001'], ['NM', 'New Mexico', '2017'], ['NY', 'New York', '2001'],
  ['NC', 'North Carolina', '2017'], ['ND', 'North Dakota', '2017'], ['OH', 'Ohio', '2022'],
  ['OK', 'Oklahoma', '2017'], ['OR', 'Oregon', '2013'], ['PA', 'Pennsylvania', '2022'],
  ['RI', 'Rhode Island', '2022'], ['SC', 'South Carolina', '2017'], ['SD', 'South Dakota', '1995'],
  ['TN', 'Tennessee', '2009'], ['TX', 'Texas', '2017'], ['UT', 'Utah', '2022'],
  ['VT', 'Vermont', '2001'], ['VA', 'Virginia', '2022'], ['WA', 'Washington', '2017'],
  ['WV', 'West Virginia', '2013'], ['WI', 'Wisconsin', '2013'], ['WY', 'Wyoming', '2013'],
]

// Canadian provinces and territories. Codes don't clash with US state codes.
export const PROVINCES = [
  ['AB', 'Alberta'], ['BC', 'British Columbia'], ['MB', 'Manitoba'], ['NB', 'New Brunswick'],
  ['NL', 'Newfoundland and Labrador'], ['NS', 'Nova Scotia'], ['NT', 'Northwest Territories'],
  ['NU', 'Nunavut'], ['ON', 'Ontario'], ['PE', 'Prince Edward Island'], ['QC', 'Quebec'],
  ['SK', 'Saskatchewan'], ['YT', 'Yukon'],
]
const PROVINCE_CODES = new Set(PROVINCES.map(([c]) => c))
export const isProvince = (code) => PROVINCE_CODES.has(code)

// Everything the picker offers: US states, then Canadian provinces and territories.
export const REGIONS = [
  ...STATES.map(([code, name]) => [code, name, 'US']),
  ...PROVINCES.map(([code, name]) => [code, `${name}, Canada`, 'CA']),
  // No rule of ours applies: the technician sets everything by hand.
  ['ZZ', 'Outside the US and Canada', null],
]

// The site's own Canada page, used as the source for provinces not checked line by line.
export const CA_RULES_URL = 'https://softservecert.com/ca-soft-serve-cleaning-rules'

// Heat-treatment machines: no province sets an interval in law, so 14 days is
// pre-filled from heat-treatment manuals (Taylor) and must be changed to the manual's.
const CA_HEAT_MANUAL = "No interval in the regulation. 14 days is pre-filled because heat-treatment manuals commonly allow it; change it to your machine manual's interval."

const CA_VERIFIED = {
  ON: {
    cite: 'O. Reg. 493/17 (Food Premises), s. 22',
    url: 'https://www.ontario.ca/laws/regulation/170493',
    standard: { days: null, text: 'Food-contact surfaces must be cleaned and sanitized as often as necessary to keep them sanitary. No set interval: follow the machine manual and set the next-due date yourself.' },
    heat: { days: 14, text: `Food-contact surfaces cleaned and sanitized as often as necessary. ${CA_HEAT_MANUAL}`, extra: { heatCycle: true } },
  },
  QC: {
    cite: 'MAPAQ, Crème glacée molle (Québec.ca)',
    url: 'https://www.quebec.ca/sante/alimentation/salubrite-aliments-prevention-risques/etablissements-alimentaires/precautions-aliments-dangereux/creme-glacee-molle',
    standard: { days: 3, text: "Follow the manufacturer's frequency. If it gives none, MAPAQ says twice a week for machines with a refrigerated cabinet or top filling (3 days pre-filled). Keep cleaning records up to date and log fridge and mix-tank temperatures." },
    heat: { days: 14, text: "Follow the manufacturer's frequency. If it gives none, MAPAQ says every two weeks for machines with a built-in pasteurizer. Keep cleaning records up to date and log fridge and mix-tank temperatures.", extra: { heatCycle: true } },
  },
  BC: {
    cite: 'B.C. Reg. 210/99 (Food Premises Regulation), ss. 17, 24',
    url: 'https://free.bcpublications.ca/civix/document/id/complete/statreg/210_99',
    standard: { days: null, text: "The shop's written sanitation procedures must say how the machine is cleaned and sanitized, with which agents and at what strength. No set interval: follow those procedures and the manual." },
    heat: { days: 14, text: `The shop's written sanitation procedures must cover the machine. ${CA_HEAT_MANUAL}`, extra: { heatCycle: true } },
  },
  NS: {
    cite: 'Nova Scotia Food Retail & Food Services Code, 4.2.1, 4.2.3',
    url: 'https://www.novascotia.ca/sites/default/files/documents/1-4220/nova-scotia-food-retail-food-services-code-en.pdf',
    standard: { days: null, text: 'A written sanitation program with monitoring records is required. Food-contact surfaces are cleaned and sanitized often enough to prevent build-up; no soft-serve interval is set.' },
    heat: { days: 14, text: `A written sanitation program with monitoring records is required. ${CA_HEAT_MANUAL}`, extra: { heatCycle: true } },
  },
}

const CA_FALLBACK = {
  standard: { days: null, text: "No fixed interval found in provincial rules. Follow the machine manual and the shop's written cleaning plan, and set the next-due date yourself." },
  heat: { days: 14, text: CA_HEAT_MANUAL, extra: { heatCycle: true } },
}

// days: suggested next-due interval. extra: extra form fields for this state and machine type.
// Field keys: heatCycle (date of last completed heat cycle), lockout (lockout tested),
// heatLog (heat-cycle log on site), labTest (last monthly lab test), nsf (NSF/ANSI 6 listed).
const VERIFIED = {
  OH: {
    cite: 'Ohio Adm. Code 3717-1-08.1',
    url: 'https://codes.ohio.gov/ohio-administrative-code/rule-3717-1-08.1',
    standard: { days: 1, text: 'Daily cleaning (Ohio Uniform Food Safety Code, from FDA Food Code 4-602.11).' },
    heat: {
      days: 14,
      text: 'Heat cycle every 24 hours. Take apart, clean and sanitize at least every 14 days, longer only if the serial number is NSF/ANSI 6 certified for it. Keep the daily heat-cycle log for 90 days.',
      extra: { heatCycle: true, lockout: true, heatLog: true },
    },
  },
  PA: {
    cite: '7 Pa. Code § 39.54',
    url: 'https://www.law.cornell.edu/regulations/pennsylvania/7-Pa-Code-SS-39-54',
    standard: { days: 1, text: 'Rinse and take apart after each day of use; wash, rinse and sanitize before closing.' },
    heat: {
      days: 14,
      text: 'NSF-listed heat-treatment freezers (150°F or more): take apart, clean and sanitize at least every 14 days, with a lockout that stops dispensing if the cycle or cleaning is missed.',
      extra: { heatCycle: true, lockout: true },
    },
  },
  CT: {
    cite: 'Regs. Conn. State Agencies §§ 21a-58-4a, 21a-58-5',
    url: 'https://eregulations.ct.gov/eRegsPortal/Browse/getDocument?guid=%7B205FEB86-0000-C629-A5F2-9454D96434B7%7D',
    standard: { days: 1, text: "Take apart and wash at the manufacturer's interval, or after each day's operation if none is set." },
    heat: {
      days: 14,
      text: "Heat cycle at least every 24 hours (150°F for 30 minutes), lockout required. Clean in strict compliance with the manufacturer's instructions; 14 days is pre-filled, change it to the manual's interval.",
      extra: { heatCycle: true, lockout: true },
    },
  },
  VT: {
    cite: 'Code Vt. R. 20-021-002 (Reg. 8, 14)',
    url: 'https://regulations.justia.com/states/vermont/agency-20/sub-agency-021/chapter-002/section-20-021-002/',
    standard: { days: 1, text: "Completely take apart and wash after each day's operation." },
    heat: { days: 1, text: "The rule asks for cleaning after each day's operation unless the Agency of Agriculture approves another method. Enter the approved interval if you have one." },
  },
  MA: {
    cite: 'M.G.L. c.94 §§ 65G–65U; 105 CMR 500.080–500.083',
    url: 'https://www.mass.gov/doc/licensing-and-testing-requirements-for-frozen-desserts/download',
    standard: { days: 1, text: "Soft-serve shops are frozen-dessert manufacturers licensed by the local board of health. Clean per the manufacturer; one dairy product lab-tested each month.", extra: { labTest: true } },
    heat: { days: 14, text: "Licensed by the local board of health. Clean per the manufacturer's instructions; one dairy product lab-tested each month.", extra: { labTest: true, heatCycle: true } },
  },
  CA: {
    cite: 'Cal. Food & Agric. Code § 33704(a)',
    url: 'https://www.cdfa.ca.gov/AHFSS/milk_and_dairy_food_safety/Milk_Product_Licenses.html',
    standard: { days: 1, text: 'Needs a CDFA soft-serve license. Cleaning follows the California Retail Food Code (daily for TCS equipment).' },
    heat: { days: 14, text: "Needs a CDFA soft-serve license. Longer intervals need the manufacturer's spec and local health department acceptance.", extra: { heatCycle: true } },
  },
  NC: {
    cite: '15A NCAC 18A .2600; NCDENR memo, 25 Jun 2010',
    url: 'https://ehs.dph.ncdhhs.gov/faf/docs/foodprot/FrozenDessertDispenser-MOA-MEMO-FINAL.pdf',
    standard: { days: 1, text: "Follow the manufacturer's cleaning procedure. New permits need NSF/ANSI 6 equipment; re-run product is a critical violation.", extra: { nsf: true } },
    heat: { days: 14, text: "Follow the manufacturer's cleaning procedure. New permits need NSF/ANSI 6 equipment; re-run product is a critical violation.", extra: { nsf: true, heatCycle: true } },
  },
}

const FALLBACK = {
  standard: { days: 1, text: 'Daily cleaning: soft-serve mix needs temperature control, and the FDA Food Code (4-602.11) allows 24 hours for equipment held at 41°F or below.' },
  heat: { days: 14, text: "Up to 14 days if the manufacturer specifies it and the local health department accepts it. Longer needs written approval.", extra: { heatCycle: true } },
}

// What a heat-treatment machine's next-due date rests on. Printed on the certificate,
// because most states set no number of days themselves.
// 'rule' and 'guidance' are offered only where an official text gives the number.
const NUMBER_FROM = { OH: 'rule', PA: 'rule', QC: 'guidance' }
// Days after which the rule (or the FDA default) wants a written exception, and the
// bases that count as one. Pennsylvania's 14 days has no NSF exception. States and
// provinces that send you to the manual (CT, MA, NC, Canada) have no limit here.
const LONGER_OK = { PA: ['approval'] }
const NO_LIMIT = new Set(['CT', 'MA', 'NC', 'VT'])

// Bases to choose from, or [] when the certificate needs none: standard machines, and
// places where nothing is pre-filled (Vermont asks for daily cleaning).
export function basisOptions(code, machineType) {
  const r = ruleFor(code, machineType)
  if (machineType !== 'heat' || !r || !(r.days > 1)) return []
  return [NUMBER_FROM[code], 'manual', 'approval', 'nsf'].filter(Boolean)
}

// The basis to start from: the state rule where it sets the number. An approval or an
// NSF listing belongs to one place, so only 'manual' survives a change of state.
export function defaultBasis(code, machineType, current = '') {
  const options = basisOptions(code, machineType)
  if (options[0] === 'rule') return 'rule'
  return current === 'manual' && options.includes('manual') ? 'manual' : ''
}

// The rule or guidance can't be the basis of more days than it gives.
export const basisFits = (code, machineType, basis, days) => !['rule', 'guidance'].includes(basis) || days <= ruleFor(code, machineType).days

// The longest interval in days that this basis allows, or null when there is no limit to check.
export function intervalLimit(code, machineType, basis) {
  if (!basisOptions(code, machineType).length) return null
  if (isProvince(code) || NO_LIMIT.has(code)) return null
  return (LONGER_OK[code] || ['approval', 'nsf']).includes(basis) ? null : ruleFor(code, machineType).days
}

export function stateName(code) {
  const s = REGIONS.find(([c]) => c === code)
  return s ? s[1] : ''
}

function provinceRule(code, kind) {
  const name = PROVINCES.find(([c]) => c === code)[1]
  const v = CA_VERIFIED[code]
  if (v) return { verified: true, country: 'CA', cite: v.cite, url: v.url, ...v[kind], extra: v[kind].extra || {} }
  return {
    verified: false,
    country: 'CA',
    cite: `${name} food premises rules (no soft-serve interval found)`,
    url: CA_RULES_URL,
    ...CA_FALLBACK[kind],
    extra: CA_FALLBACK[kind].extra || {},
    note: `${name} rules not checked line by line yet. Your local health inspector may set more.`,
  }
}

// Returns the rule shown on the form and the certificate for a state and machine type.
// days is null when no source gives a number: the technician sets the next-due date.
export function ruleFor(code, machineType) {
  const kind = machineType === 'heat' ? 'heat' : 'standard'
  if (isProvince(code)) return provinceRule(code, kind)
  const s = STATES.find(([c]) => c === code)
  if (!s) return null
  const v = VERIFIED[code]
  const edition = s[2]
  if (v) {
    return { verified: true, country: 'US', cite: v.cite, url: v.url, ...v[kind], extra: v[kind].extra || {} }
  }
  return {
    verified: false,
    country: 'US',
    cite: edition ? `FDA Food Code ${edition} (as adopted by ${s[1]}), 4-602.11` : `${s[1]} food code, based on FDA Food Code 4-602.11`,
    url: FDA_CODE_URL,
    ...FALLBACK[kind],
    extra: FALLBACK[kind].extra || {},
    note: `No ${s[1]}-specific soft-serve rule verified yet; this is the FDA Food Code default. Your local health department may set more.`,
  }
}

// Work steps on the certificate, modelled on health-department cleaning procedures
// (City of Racine WI, Eau Claire WI, Fresno County CA) and heat-treatment freezer
// manuals (Taylor). Sources: docs/US-REGULATIONS.md, section 5.
export const STEPS = [
  ['drained', 'Old mix drained and thrown away'],
  ['brushed', 'Taken apart; every part brushed in detergent'],
  ['milkstone', 'Milkstone remover (acid cleaner) used'],
  ['inspected', 'Gaskets, O-rings, seals and scraper blades checked'],
  ['sanitized', 'Food-contact parts sanitized, not rinsed after'],
  ['reassembled', 'Put back together and lubricated per the manual'],
  ['brushTimer', 'Brush-clean timer reset on the control', 'heat'],
]
export const stepsFor = (machineType) => STEPS.filter(([, , only]) => !only || only === machineType)

// The free-text "Other" step: ticked as 'other' in steps, its text kept in stepsOther.
export function otherStepLabel(data) {
  const steps = (data.steps || '').split(',')
  if (!steps.includes('other')) return ''
  const text = (data.stepsOther || '').trim()
  return text ? `Other: ${text}` : 'Other'
}

export function addDays(iso, days) {
  if (!iso) return ''
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const STATE_TEXT = {
  legend: 'State or province, and machine',
  labelState: 'State or province',
  choose: 'Choose a state or province',
  typeState: 'Type a state or province, e.g. NY or Ontario',
  noMatch: 'No state or province matches',
  basisLabel: 'Next due date based on',
  basis: {
    rule: 'State rule',
    guidance: 'MAPAQ guidance',
    manual: 'Machine manual',
    approval: 'Written health department approval',
    nsf: "NSF/ANSI 6 certification of this machine's serial number",
  },
  helpBasis: 'Printed on the certificate, so an inspector can see where the number of days comes from.',
  labelBasisRef: 'Page, letter or certificate number',
  phBasisRef: 'e.g. Manual p. 24, or letter of 3/2/2026',
  // cite only where that rule sets the number.
  pastLimit: (days, limit, cite) => `That is ${days} days after the service. ${cite ? `${cite} allows ${limit} days at most` : `More than ${limit} days usually needs written health department approval`}. Change the date, or choose the approval you have.`,
  helpState: 'Sets the cleaning interval and adds any fields your state or province asks for. Canadian provinces are listed after the US states. Somewhere else? Type "outside".',
  labelMachineType: 'Machine type',
  typeStandard: 'Standard',
  typeHeat: 'Heat-treatment',
  helpMachineType: 'Heat-treatment machines pasteurize the mix in the machine once a day, e.g. Taylor C709.',
  ruleVerified: 'State rule',
  ruleDefault: 'FDA default',
  ruleVerifiedCa: 'Provincial rule',
  ruleDefaultCa: 'Canada default',
  intervalManual: 'Next due: set it from the machine manual',
  intervalDaily: 'Daily cleaning by your staff is still required',
  staffDaily: "This machine must be taken apart and cleaned every day by the shop's own staff. Your certificate records your service; set its next-due date yourself.",
  certStaffDaily: "Daily cleaning by the operator's staff is still required between services.",
  legendWork: 'Work performed',
  labelResult: 'Result',
  resultOk: 'Machine left clean and in good order',
  resultDeficient: 'Problems found (see below)',
  labelDeficiency: 'Problems found and what was done',
  phDeficiency: 'e.g. Worn scraper blade, replaced; told manager',
  labelTechId: 'Technician ID',
  phTechId: 'e.g. ServSafe no.',
  labelInitials: 'Technician initials',
  labelPhone: 'Your phone',
  certResult: 'Result',
  certDeficient: 'PROBLEMS FOUND',
  certTechId: 'Technician ID',
  certPhone: 'Phone',
  labelOtherStep: 'Other',
  phOtherStep: 'Describe the other work done',
  labelOtherStepText: 'Other work done',
  helpWork: 'Tick what you did. These steps follow health-department cleaning procedures for soft-serve machines.',
  certWork: 'Work performed',
  labelSanitizerUs: 'Sanitizer used',
  phSanitizerUs: 'e.g. Stera-Sheen, chlorine',
  labelPpm: 'Strength (ppm)',
  phPpm: 'e.g. 100 ppm chlorine',
  labelContactUs: 'Contact time',
  phContactUs: 'e.g. 2 min',
  intervalDays: (n) => `Next due: ${n} days after service`,
  source: 'Source',
  labelHeatCycle: 'Last heat cycle completed',
  helpHeatCycle: 'Date shown on the machine display or log',
  heatCycleUnknown: "The machine and log don't show it",
  certHeatCycleUnknown: 'Not shown on machine or log',
  heatCycleOld: 'This rule asks for a heat cycle every 24 hours, and the last one is more than a day before the service. If that is right, report it under Problems found.',
  labelLockout: 'Lockout test',
  // yes/no: certificates issued before 2026-12-25, when the question was "Lockout tested".
  lockout: { pass: 'Tested, works', fail: 'Tested, failed', untested: 'Not tested', yes: 'Tested', no: 'Not tested' },
  lockoutFailed: "A failed lockout goes on the certificate as a problem. Say what was wrong and what you did.",
  labelHeatLog: 'Heat-cycle log on site (kept 90 days)',
  labelLabTest: 'Last monthly lab test',
  labelNsf: 'NSF/ANSI 6 listed',
  yes: 'Yes',
  no: 'No',
  certState: 'State',
  certProvince: 'Province',
  helpNextCa: "From the machine manual or the shop's cleaning plan. No Canadian province sets a number of days in law.",
  certBasisCa: 'Canadian trade record. Not a government form.',
  certBasisOther: 'Trade record. Not a government form.',
  certType: 'Machine type',
  certRule: 'Cleaning rule',
  shortStandard: 'Standard',
  shortHeat: 'Heat-treatment',
}
