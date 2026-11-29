# Data schema — Revolutionary Pelham (people version, 2026-11-28)

One file per person at `src/people/<id>.md`. YAML front matter holds the record; the Markdown
body (optional) holds free narrative.

## Publishing
| Field | Type | Notes |
|---|---|---|
| `published` | boolean | **Only `true` records are built and listed.** Drafts can sit in `src/people/` safely. |

## Identity
| Field | Type | Notes |
|---|---|---|
| `id` | string | Stable, e.g. `PEL-0018`. Never reuse or renumber (PEL-0001 to PEL-0017 are taken). |
| `name_id` | string | Master spreadsheet NameID, e.g. `N095`. |
| `surname`, `given`, `title_suffix` | string | |
| `sex` | enum | Male \| Female \| Unknown |
| `name_variants` | list | Alternative spellings. |
| `image`, `image_caption` | string | |
| `birth`, `death` | object | `{ year, date, place }` |
| `age_in_revolution` | string | Override only; normally computed from birth year (ages 1775-1783). |
| `summary` | text | Short biography. |

## Connection to Pelham
| Field | Type | Notes |
|---|---|---|
| `lived_in_pelham` | list | Any of: The Revolution, Shays' Rebellion |
| `served_from_pelham` | enum | Confirmed \| Likely \| Uncertain \| Disproven \| Not applicable \| Unknown |
| `buried_in_pelham` | enum | Yes \| Probably \| No \| Unknown |
| `burial_cemetery` | enum | Must match a cemetery page name exactly. |
| `grave_location` | string | e.g. Row 5, stone I |

## Roles
`roles` is a list. Each entry:
| Field | Notes |
|---|---|
| `event` | The Revolution \| Shays' Rebellion (events listed in `src/_data/events.json`) |
| `role` | One of the roles in `src/_data/roleGroups.json`, or `Other` |
| `details` | Rank, unit, office, committee… |
| `dates` | free text |
| `certainty` | Documented \| Probable \| Possible \| Family tradition only |
| `citations` | list of `{ source, locator, page, note }` (same shape as fact citations) |

To add a role: add it to its group in `src/_data/roleGroups.json` AND to the Role options in
`admin/config.yml` (keep the wording identical).

## DAR Patriot status (the Revolution only)
| Field | Notes |
|---|---|
| `dar_status` | DAR Patriot \| Qualifies, not yet DAR-recognized \| Possibly qualifies \| No qualifying service found \| Not yet assessed |
| `dar_number` | DAR ancestor #, e.g. A050658 |

## Family and identity links
| Field | Notes |
|---|---|
| `family` | list of `{ relation, person, name, note }`; relation = Spouse of \| Child of \| Parent of \| Sibling of \| Other relative of; `person` = an ID (links once published), `name` = text if there is no record |
| `possible_same_as` | list of IDs |
| `not_same_as` | list of IDs (same-name records proven to be different people) |
Links to records that are not yet published are hidden (or show "record not yet published").

## Research
| Field | Notes |
|---|---|
| `research_status` | Not started \| In progress \| Under review \| Complete |
| `contributor`, `contributor_ack` | ack = Yes \| Anonymous \| Unknown (Anonymous hides the name) |
| `research_notes` | text |
| `coverage` | list of `{ source: S1-S10, status: Found / Not found / Uncertain / Not checked, note }` |
| `facts` | list of `{ category, statement, date, place, confidence, citations, notes }` (unchanged from the soldiers version) |
