# Assessment Catalog and Comprehensive Scan

## Product intent

The Assessment tab is the entry point to a growing, evidence-based assessment library. All assessment families appear together in one horizontally scrollable, icon-led section titled Assessments. Selecting a family opens its dedicated catalog view, where individual tests are presented as cards with an overview, purpose, intended audience, availability state, and a start action only when the current product supports it. The Comprehensive Scan is one family in this discovery catalog and remains separately accessible.

The scan is an aggregation and interpretation surface, not a new psychometric test. It reads the authenticated user's assessment history, identifies the newest completed assessment, uses its validated scores and generated report, shows the score chart, and presents cautious next-step suggestions. It must never manufacture scores, infer missing results, or treat missing assessments as normal results.

## Current implementation status

| Area | Menu status | Runtime status |
|---|---|---|
| Comprehensive Scan | Active, first large command | Reads owner-scoped history; generates/reuses the latest completed RIASEC report; shows scores, report text, history and transparent next steps |
| O*NET / Holland career interests (RIASEC) | Active | Existing RIASEC assessment and report pipeline |
| IQ / cognitive reasoning | Visible in the Intelligence & Cognitive Ability family; preparing | Not implemented; no questionnaire or score is exposed in this UI-only phase |
| Memory and attention | Visible, disabled | Not implemented |
| Mental age | Visible, disabled | Not implemented |
| EQ | Visible, disabled | Not implemented |
| Stress | Visible, disabled | Not implemented |
| Social anxiety | Visible, disabled | Not implemented |
| Social communication, empathy, assertiveness | Visible, disabled | Not implemented |
| Big Five personality and personal strengths | Visible, disabled | Not implemented |
| Official O*NET Interest Profiler Mini-IP (30) and Short Form (60) | Visible, disabled | Requires official integration/licensing review; not the same instrument as Tookepa RIASEC |
| O*NET Ability Profiler, Work Importance Locator, Work Importance Profiler and Computerized Interest Profiler | Visible, disabled / retired | Historical tools; do not implement as active tests |
| Resilience, self-esteem, attachment | Visible, disabled | Not implemented |

Disabled entries are deliberate truthful availability states. They must not link to a fake questionnaire or return placeholder scores.

## Scan API and ownership

- GET /assessment/history returns the authenticated user's assessment attempts ordered newest first.
- The user identifier is taken only from the verified JWT actor. The query is owner-scoped in the database.
- The scan selects the newest completed assessment. In-progress and abandoned attempts remain visible in history but are not interpreted as completed results.
- GET /reports/me is checked against the selected assessment. If no matching report exists, the scan requests POST /reports/generate for that completed assessment.
- The report generator remains the existing independent Report Engine. The scan does not call the conversational assistant or send conversation data.
- If no completed assessment exists, the scan explains that more data is needed. It does not create a score chart or recommendations from empty data.
- RIASEC suggestions describe interest themes and exploration activities. A lower RIASEC score is not described as a weakness, diagnosis, or deficit.

## Catalog design rules

1. Each category is a group. Each group uses compact linear commands, with no more than three rows per compact column.
2. Comprehensive Scan is the first and only large command in the Assessment group.
3. Each individual assessment must identify its construct, target age range, language, estimated duration, question count, scoring model, normative evidence, report interpretation, retest interval, and source/license.
4. Where a validated instrument has official short and full versions, show those as distinct options and state their actual item counts. Do not call a shortened or locally modified form the full version.
5. Age-specific forms and norms must be supported by the instrument manual and validation evidence. Gender-specific forms or interpretation must only be used where the source validates them; gender must not be used as an invented scoring adjustment.
6. Mental-age outputs must be explicitly educational/non-diagnostic and must not be presented as an IQ equivalent.
7. Mental-health instruments are screening tools, not diagnoses. A high-risk response requires a reviewed safety and referral workflow before activation.
8. Every translated version requires validated translation/adaptation and locale-appropriate norms where normative interpretation is claimed.
9. Keep the existing RIASEC implementation and report algorithm versioned; do not silently replace its scoring with a different instrument's scoring.

## Instrument and licensing notes

- O*NET Interest Profiler is an official family of career-interest tools measuring the six RIASEC dimensions. Current official formats include the 30-item Mini-IP and 60-item Short Form; O*NET provides integration and licensing routes. The Tookepa RIASEC test should not be labelled an official O*NET instrument unless the actual official items, scoring, attribution and applicable license are used. See [O*NET Interest Profiler](https://www.onetcenter.org/IP.html), [O*NET Mini-IP API](https://services.onetcenter.org/reference/mnm/ip/ip_questions_30), and [O*NET developer licensing](https://www.onetcenter.org/license_tools.html).
- The Big Five Inventory-2 is a 60-item instrument. Its authors state that it is not public domain; commercial use requires permission. Do not copy its items into Tookepa without obtaining the appropriate rights. See [Berkeley Personality Lab BFI-2 information](https://www.ocf.berkeley.edu/~johnlab/bfi).
- PHQ-9 is identified by authoritative clinical resources as public domain, but screening workflow, translations, scoring interpretation and response escalation still require clinical review. See the [APA depression assessment instruments guidance](https://www.apa.org/depression-guideline/assessment).
- For every other instrument (including EQ, stress, social anxiety, social communication, resilience and attachment), verify the original manual, psychometric evidence, translation rights and commercial-use terms before adding question content.

- O*NET states that the Ability Profiler, Work Importance Locator, Work Importance Profiler, and Computerized Interest Profiler are retired/archived; Work Importance Locator was retired on June 3, 2024. Do not surface them as active products. See [O*NET tools status](https://www.onetcenter.org/tools.html) and [Work Importance Locator retirement notice](https://www.onetcenter.org/WIL.html).

## Scan interpretation limitations

The scan currently aggregates only the RIASEC assessment family because it is the only assessment instrument connected to the current runtime. As additional tests become active, the scan can expand its domain coverage without pretending that disabled tests have been completed. Comparisons across dates must use compatible instrument versions, age bands, language adaptations and scoring scales.

## Complete product catalogue — 22 assessment families

The Assessment ribbon exposes the following complete discovery catalogue. The comprehensive Scan remains the first and only large command. All individual entries are compact commands, arranged in groups of three; the existing RIASEC implementation is the only active questionnaire in this release. Every other entry remains visibly disabled until its instrument, scoring, localization, safety and licensing gates have passed.

| # | Family | Discovery entries |
|---:|---|---|
| 1 | Intelligence and cognitive ability | IQ/cognitive reasoning, logical reasoning, fluid and crystallized reasoning, verbal, numerical and spatial ability |
| 2 | Emotional intelligence and wellbeing | EQ, emotional awareness, emotion recognition, emotion regulation and empathy |
| 3 | Personality and self-discovery | Big Five/BFI-2, HEXACO, DISC, MBTI (license review), Enneagram (exploratory only), decision style and personal strengths |
| 4 | Mental-health screening | PHQ-9/PHQ-8, GAD-7, DASS-21, WHO-5 and K10; screening only, not diagnosis |
| 5 | Social communication | Interpersonal communication, empathy, assertiveness, perspective-taking and group interaction |
| 6 | Career interests and exploration | Tookepa RIASEC (active), work values and occupational exploration |
| 7 | Official O*NET tools | Mini-IP (30 items), Short Form (60 items); separate from Tookepa RIASEC and pending official integration/license review |
| 8 | Personal growth and resilience | BRS, CD-RISC, self-esteem/Rosenberg, self-compassion, self-efficacy, perfectionism, rumination and attachment |
| 9 | Memory and learning | Short-term memory, working memory, learning, recall and long-term memory |
| 10 | Attention and executive function | Sustained/selective attention, ASRS ADHD screening, planning, inhibition and cognitive flexibility |
| 11 | Anxiety and fears | GAD-7, SPIN social anxiety, panic symptoms and phobias |
| 12 | Sleep, energy and recovery | PSQI sleep quality, ISI insomnia, daytime sleepiness, fatigue and recovery |
| 13 | Stress and burnout | PSS-10, MBI/OLBI occupational burnout, perceived pressure and recovery |
| 14 | Relationships and close interaction | Adult attachment, trust, boundaries, conflict resolution, codependency and loneliness |
| 15 | Professional skills | Leadership, influence, teamwork, collaboration, decision-making, problem-solving and time management |
| 16 | Creativity and thinking | Divergent thinking, critical thinking, creative problem-solving and innovation |
| 17 | Motivation and productivity | Procrastination, goal setting, persistence, self-regulation and productivity habits |
| 18 | Neurodiversity | AQ-10/AQ-50 autism screening, CAT-Q social camouflaging and sensory processing |
| 19 | Specialized screening | OCI-R OCD screening, PCL-5 trauma/PTSD screening, EAT-26 eating attitudes, mood and somatic-symptom screens |
| 20 | Lifestyle and wellbeing | WHO-5 wellbeing, physical activity, daily habits, lifestyle and life satisfaction |
| 21 | Personal values and interests | Personal values, VIA character strengths, life priorities and personal motivators |
| 22 | Comprehensive Scan and longitudinal view | Evidence-bounded aggregation of completed assessments, compatible trends, gap analysis and growth recommendations |

The 22 families are a discovery taxonomy, not a claim that 22 validated tests are already executable. Some constructs appear in more than one family where the user journey differs (for example, anxiety screening and general mental-health screening). The canonical instrument identity, version and scoring definition must prevent duplicate or conflicting results.

### Instrument registry requirements

Before any individual test can be enabled, its registry record must include:

- Stable testId, family/category ID, display names for fa, en, ar, zh, and instrument/version identifiers.
- Intended construct and use, target population, permitted age bands, and evidence for any age- or sex-specific interpretation. No demographic scoring adjustment may be invented.
- Estimated duration and item count for the exact instrument form; do not estimate or advertise these until the form is selected.
- Source/manual, provenance, copyright owner, commercial-use permission, attribution requirements and license evidence.
- Translation/adaptation status for each locale, cultural review and applicable norm population.
- Blueprint, response model, deterministic scoring specification/version, missing-response policy, interpretation bands and uncertainty limits.
- Reliability/validity evidence, norm-set version, fairness/DIF review and responsible scientific reviewer.
- Retest interval, parallel-form equivalence, item exposure policy and practice-effect controls.
- Safety/referral protocol for sensitive screening, consent requirements, data access policy and publication approval.
- Lifecycle status: active, validation_pending, planned, tookepa_developed, restricted, or retired.

The UI currently uses truthful disabled states for all unimplemented entries. A disabled label is not a substitute for a complete registry record; it is a discovery affordance only. The backend must remain authoritative for capability enforcement.

### Release and retest policy

- No questionnaire items from a third-party instrument may be copied into Tookepa until the relevant license and commercial-use permission are documented.
- No instrument may be marked active solely because its name is popular or its source appears to be public domain.
- Screening results must never be described as a diagnosis. Instruments involving self-harm risk, trauma, eating disorders or other high-risk responses require a reviewed safety workflow before release.
- Child and adolescent versions require age-appropriate validated forms, consent and privacy controls. Adult forms and norms must not be silently reused.
- Monthly engagement does not mean repeating every instrument monthly. Each test needs a source-supported retest policy; stable traits may use periodic reassessment, while state measures may support shorter check-ins when validated.
- Form comparisons are allowed only when instrument version, locale adaptation, age band, norms and scoring model are compatible. A different or shortened form is not assumed equivalent.
- The catalogue must not convert raw cognitive scores into a claimed mental age or IQ equivalent without a validated method and appropriate norms.



## Assessment family navigation and card catalogue

The dashboard presents all 22 assessment families together under one section titled **Assessments**. Families are displayed as a single horizontal, scrollable sequence with a distinct, consistent line icon and a clear label. Audience-specific groupings are not separate navigation sections; the family catalogue is the single discovery entry point.

Selecting a family opens its catalogue view. The selected family is shown as the active item in the horizontal family strip, and its individual tests are displayed as responsive cards. Each test card includes:
- A recognizable icon, test title and concise one-line description.
- A truthful availability state (ready to view/start, preparing, or unavailable where applicable).
- An **About this assessment** action that opens a detail panel before any start action.
- A detail view explaining what the test measures, why it may be useful, intended audience, known limitations and duration information. Unknown duration or age range must be stated as pending rather than invented.
- A **Start assessment** action only when the exact instrument and current execution flow are actually available. Otherwise the start action remains visibly unavailable and must not imply that a questionnaire can be completed.

The current UI implementation is a presentation phase. The existing RIASEC questionnaire and Comprehensive Scan remain the only routes that may be opened from their existing working pages. IQ is placed in the general Intelligence & Cognitive Ability family and receives a full card and explanatory detail view, but its start action remains in preparation until a licensed, validated instrument and scoring model are selected. No IQ score, norm, duration or age range is fabricated.

All family and card labels must remain localized for Persian, English, Arabic and Chinese. The horizontal strip must support touch/trackpad scrolling, keyboard focus and visible active state. Cards must reflow from one column on small screens to multiple columns on wider screens. The detail panel must be keyboard dismissible, have dialog semantics, and preserve clear focus and contrast.

Audience groupings may later be used as filters or recommendations, but they must not fragment the canonical family navigation or imply separate validated populations. Organization-level capabilities require consent-aware access, privacy-preserving aggregate reporting and safeguards against using individual screening results as automated hiring or performance decisions.
