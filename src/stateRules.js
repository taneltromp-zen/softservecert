// US state cleaning rules for soft-serve and frozen-yogurt machines.
// Sources and research notes: docs/US-REGULATIONS.md (researched 2026-12-16).
// States without an entry in VERIFIED fall back to the FDA Food Code default.
// Text here is English only: the state picker is shown on the US form.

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

export function stateName(code) {
  const s = STATES.find(([c]) => c === code)
  return s ? s[1] : ''
}

// Returns the rule shown on the form and the certificate for a state and machine type.
export function ruleFor(code, machineType) {
  const s = STATES.find(([c]) => c === code)
  if (!s) return null
  const kind = machineType === 'heat' ? 'heat' : 'standard'
  const v = VERIFIED[code]
  const edition = s[2]
  if (v) {
    return { verified: true, cite: v.cite, url: v.url, ...v[kind], extra: v[kind].extra || {} }
  }
  return {
    verified: false,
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
  legend: 'State and machine',
  labelState: 'State',
  choose: 'Choose a state',
  typeState: 'Type a state, e.g. York or NY',
  noMatch: 'No state matches',
  helpState: 'Sets the cleaning interval and adds any fields your state asks for.',
  labelMachineType: 'Machine type',
  typeStandard: 'Standard',
  typeHeat: 'Heat-treatment',
  helpMachineType: 'Heat-treatment machines pasteurize the mix in the machine once a day, e.g. Taylor C709.',
  ruleVerified: 'State rule',
  ruleDefault: 'FDA default',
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
  labelLockout: 'Lockout tested',
  labelHeatLog: 'Heat-cycle log on site (kept 90 days)',
  labelLabTest: 'Last monthly lab test',
  labelNsf: 'NSF/ANSI 6 listed',
  yes: 'Yes',
  no: 'No',
  certState: 'State',
  certType: 'Machine type',
  certRule: 'Cleaning rule',
  shortStandard: 'Standard',
  shortHeat: 'Heat-treatment',
}
