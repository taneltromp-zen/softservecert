# Canada: soft-serve machine cleaning rules

Researched 2026-12-21 for the Canada rules pages (`scripts/ca-rules-pages.mjs`) and the
province entries in the generator (`src/stateRules.js`). Official sources only. A summary,
not legal advice.

## Finding

- **No federal rule for shops.** Restaurants and similar businesses that sell straight to
  consumers don't need a Safe Food for Canadians licence (CFIA, "Food business activities that
  require a licence", s. 5.2). Provinces and territories inspect them.
- **No province checked sets a cleaning interval in law.** Never write "daily by law" for Canada.
- **Quebec is the only official source with numbers**, as guidance, not regulation.

## By province

| Province | Text | What it says | Source |
|---|---|---|---|
| Ontario | O. Reg. 493/17 (Food Premises), ss. 21, 22 | Food-contact surfaces "cleaned and sanitized as often as is necessary to maintain such surfaces in a sanitary condition" (s. 22). No cleaning records required. Food Premises Reference Document 2019 has no soft-serve guidance. | https://www.ontario.ca/laws/regulation/170493 |
| Quebec | MAPAQ, "Crème glacée molle et recommandations aux exploitants de machines" (updated 15 Dec 2026) | Follow the manufacturer (detergent, method, water temperature, frequency). Without it: "Deux fois par semaine pour les machines avec cabinet réfrigéré ou avec remplissage par le haut", "Toutes les deux semaines pour les machines à pasteurisateur intégré". "Les registres de nettoyage et d'assainissement ... doivent être tenus à jour." Temperature log of fridge and mix tank. Applies also to frozen yogurt, milkshake, slush, vegan frozen dessert machines. Food Regulation P-29 r. 1 s. 2.2.1 only says equipment must be clean. | https://www.quebec.ca/sante/alimentation/salubrite-aliments-prevention-risques/etablissements-alimentaires/precautions-aliments-dangereux/creme-glacee-molle |
| British Columbia | B.C. Reg. 210/99 (Food Premises Regulation), ss. 17, 23, 24 | Equipment washed and sanitized in a manner that removes contamination (s. 17(2)). Written sanitation procedures incl. cleaning and sanitizing requirements and agents with concentrations (s. 24). No interval. | https://free.bcpublications.ca/civix/document/id/complete/statreg/210_99 |
| Nova Scotia | Food Retail & Food Services Code (2005, rev. 2024), 4.2.1, 4.2.3 | Written sanitation program incl. inspection and monitoring records (4.2.1). Food-contact surfaces cleaned at a frequency preventing build-up; room-temperature PHF equipment every 4 hours (4.2.3(b), not soft-serve). | https://www.novascotia.ca/sites/default/files/documents/1-4220/nova-scotia-food-retail-food-services-code-en.pdf |

## Gaps

Alberta (Food Retail and Foodservices Code 2003, amended 2020: sections 4.2.x not readable
from here), Manitoba, Saskatchewan, New Brunswick, PEI, Newfoundland and Labrador and the
territories are not checked line by line. The generator shows them as "Canada default"
(follow the manual, set the date yourself). Hosts legisquebec, open.alberta.ca, bclaws are
not reachable from the build container.

## Generator choices

- Ontario, BC, NS, others, standard machines: no next-due pre-fill (`days: null`).
- Quebec standard: 3 days pre-filled (MAPAQ "twice a week"); heat-treatment: 14 days (MAPAQ
  "every two weeks" for built-in pasteurizer).
- Heat-treatment elsewhere: 14 days pre-filled, labelled as the manual's usual interval, to change.
