export const TAXONOMY_TEAM_EMAIL = 'taxonomy.rari@gmail.com';

const MAX_GMAIL_URL_LENGTH = 7500;

export const SUGGESTION_TYPES = [
  {
    value: 'modify',
    label: 'Modify Plant Details',
    subjectPrefix: 'Modify Plant Suggestion'
  },
  {
    value: 'add-species',
    label: 'Add New Species',
    subjectPrefix: 'New Species Submission'
  },
  {
    value: 'nomenclature',
    label: 'Nomenclature / Synonym Change',
    subjectPrefix: 'Nomenclature Update Suggestion'
  },
  {
    value: 'traits',
    label: 'Morphology Traits / Photos Update',
    subjectPrefix: 'Traits & Photos Correction'
  }
];

/**
 * Opens Gmail web compose in a new tab addressed to `to` (defaults to taxonomy.rari@gmail.com).
 * Never navigates or replaces the current portal tab.
 */
export function openGmailCompose({
  to = TAXONOMY_TEAM_EMAIL,
  subject = '',
  body = '',
  url = ''
} = {}) {
  const base = 'https://mail.google.com/mail/?view=cm&fs=1';
  const encodedTo = encodeURIComponent(to);
  const encodedSubject = encodeURIComponent(subject);
  const fullBody = url && !body.includes(url) ? `${body}\n\nReference URL: ${url}` : body;

  let encodedBody = encodeURIComponent(fullBody);
  let targetUrl = `${base}&to=${encodedTo}&su=${encodedSubject}&body=${encodedBody}`;

  if (targetUrl.length > MAX_GMAIL_URL_LENGTH) {
    const suffix = url ? `\n\n...(truncated)\nReference URL: ${url}` : '\n\n...(truncated)';
    const allowedBodyLen = Math.max(
      200,
      MAX_GMAIL_URL_LENGTH - base.length - encodedTo.length - encodedSubject.length - encodeURIComponent(suffix).length - 30
    );
    let trimmed = fullBody.slice(0, Math.floor(allowedBodyLen / 2));
    while (encodeURIComponent(trimmed + suffix).length > allowedBodyLen && trimmed.length > 0) {
      trimmed = trimmed.slice(0, Math.floor(trimmed.length * 0.85));
    }
    encodedBody = encodeURIComponent(trimmed + suffix);
    targetUrl = `${base}&to=${encodedTo}&su=${encodedSubject}&body=${encodedBody}`;
  }

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Builds and opens a structured Gmail request to taxonomy.rari@gmail.com
 * for suggesting plant modifications, adding a new species, or nomenclature updates.
 */
export function openTaxonomySuggestionGmail({
  requestType = 'modify',
  speciesName = '',
  familyName = '',
  details = '',
  submittedBy = '',
  submitterEmail = '',
  referenceUrl = ''
} = {}) {
  const typeMeta = SUGGESTION_TYPES.find(t => t.value === requestType) || SUGGESTION_TYPES[0];
  const cleanSpecies = speciesName.trim();
  const subject = cleanSpecies
    ? `${typeMeta.subjectPrefix}: ${cleanSpecies}`
    : `${typeMeta.subjectPrefix} — FloraIndex Portal`;

  const lines = [
    `Request Type: ${typeMeta.label}`,
    `Target Species / Taxon: ${cleanSpecies || '[Enter scientific name]'}`,
    ...(familyName.trim() ? [`Family: ${familyName.trim()}`] : []),
    '',
    'Proposed Changes / Details:',
    details.trim() || '- [Describe traits, nomenclature/synonyms, description, or new species data to add/modify here]',
    '',
    `Submitted By: ${submittedBy || 'Botanist'}${submitterEmail ? ` (${submitterEmail})` : ''}`
  ];

  openGmailCompose({
    to: TAXONOMY_TEAM_EMAIL,
    subject,
    body: lines.join('\n'),
    url: referenceUrl
  });
}
