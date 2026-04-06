/**
 * Domain glossary — maps facility-specific terms to plain-language definitions.
 * Used by the <DomainTerm> component for inline tooltips.
 */

export const GLOSSARY: Record<string, string> = {
  // Phase & Status
  'RED LEVEL': 'A disciplinary status where a youth\'s phase progression is frozen and privileges are restricted.',
  'Phase Freeze': 'A temporary hold on phase progression, typically due to a behavioral incident.',
  'Phase': 'Youth progress through phases 1–5 with sub-levels, earning privileges at each stage.',

  // Security
  'Hardware Secure': 'A classification level where the youth is secured by physical barriers (locks, fences).',
  'Staff Secure': 'A classification level where the youth is supervised by staff rather than physical barriers.',

  // Writeups
  'Writeup': 'A formal disciplinary report documenting a youth\'s behavioral incident.',
  'Major Offense': 'A serious rule violation that may result in a board hearing and phase reduction.',
  'Minor Offense': 'A less serious rule violation that typically results in point deductions.',
  'Board Review': 'A formal hearing by a disciplinary board to determine consequences for a major offense.',
  'Disciplinary Board': 'A panel that reviews major offense writeups and determines outcomes.',

  // Facilities
  'Dorm': 'A residential building within the facility. Dorms are divided into pods with individual rooms.',
  'Pod': 'A section within a dorm, typically containing 12 rooms.',

  // Reporting
  'SIR': 'Significant Incident Report — documents a serious event involving a youth (injury, altercation, escape attempt, etc.).',
  'Caseload': 'The group of youth assigned to a particular case manager.',

  // Roles
  'Case Manager': 'The primary staff member responsible for a youth\'s case plan, progress, and family communication.',
  'JSW': 'Juvenile Services Worker — a staff member who provides direct supervision and support.',
  'Therapist': 'A licensed clinician assigned to provide mental health services to a youth.',
}

/**
 * Look up a term definition (case-insensitive).
 */
export function getDefinition(term: string): string | undefined {
  const key = Object.keys(GLOSSARY).find((k) => k.toLowerCase() === term.toLowerCase())
  return key ? GLOSSARY[key] : undefined
}
