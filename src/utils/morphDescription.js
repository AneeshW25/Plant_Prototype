/**
 * Strips inline figure citations (e.g. "(Fig 3)", "(Fig 10, 11)") and excess spacing
 * so botanical descriptions read continuously.
 */
export function stripFigureReferences(text) {
  if (!text) return '';
  return String(text)
    .replace(/\s*\((?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+(?:and|&)?\s*[0-9]+|[–-][0-9]+)*\)/gi, '')
    .replace(/\b(?:Fig|Figure)\.?\s*[0-9]+(?:[,\s]+(?:and|&)?\s*[0-9]+|[–-][0-9]+)*/gi, '')
    .replace(/\s+([,.;])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/[;.,\s]+$/g, '')
    .trim();
}

function normalizeForCompare(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/colour/g, 'color')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSignificantTokens(str) {
  const stopWords = new Set(['the', 'and', 'with', 'when', 'near', 'from', 'upon', 'into', 'both', 'outer', 'inner']);
  return normalizeForCompare(str)
    .split(' ')
    .filter((w) => w.length >= 4 && !stopWords.has(w));
}

function formatKeyPrefix(char, cleanVal) {
  const lowerChar = String(char || '').toLowerCase().trim();
  const lowerVal = cleanVal.toLowerCase();

  if (lowerChar.includes('number of sepal') && /^\d+/.test(lowerVal)) {
    return `${cleanVal} sepals`;
  }
  if (lowerChar.includes('number of petal') && /^\d+/.test(lowerVal)) {
    return `${cleanVal} petals`;
  }
  if (lowerChar.includes('number of stamen') && /^\d+/.test(lowerVal)) {
    return `${cleanVal} stamens`;
  }
  if (lowerChar.includes('seed number') && !lowerVal.includes('seed')) {
    return `${lowerVal} seeds`;
  }

  const needsContext =
    /^(yes|no|present|absent)$/i.test(lowerVal) ||
    (/^\d/.test(lowerVal) &&
      !/(stamens|carpels|lobes|teeth|sepals|petals|seeds|cells|pistils|ovules|cm|mm|m\b|fertile|sterile)/i.test(lowerVal)) ||
    (['anther', 'style', 'stigma', 'ovary', 'filament', 'stone', 'bracts'].some((noun) =>
      lowerChar.includes(noun)
    ) &&
      /^\d/.test(lowerVal) &&
      !/(mm|cm|m\b)/i.test(lowerVal));

  if (!needsContext) {
    return cleanVal;
  }

  const simplifiedLabel = lowerChar
    .replace(/^(type of|types of|size of|colour of|color of|shape of|number of|apex of)\s+/i, '')
    .trim();

  if (!simplifiedLabel || lowerVal.startsWith(simplifiedLabel)) {
    return cleanVal;
  }

  const loweredVal =
    /^[A-Z][a-z]/.test(cleanVal) && !/^[A-Z]{2,}/.test(cleanVal)
      ? cleanVal.charAt(0).toLowerCase() + cleanVal.slice(1)
      : cleanVal;

  return `${simplifiedLabel} ${loweredVal}`;
}

/**
 * Converts a sub-organ's [char, val] pairs into deduplicated, concise
 * running botanical clauses (omitting repeated features, phenology repeats,
 * and redundant noise).
 */
export function buildRunningOrganClauses(pairs = []) {
  const seenFragments = new Set();
  const seenTokens = new Set();
  const seenConcepts = new Set();
  const clauses = [];

  for (const [char, rawVal] of pairs) {
    const lowerChar = String(char || '').toLowerCase().trim();

    // Skip phenology items (already rendered in Phenology Timeline)
    if (/(flowering|fruiting).*season|phenology/i.test(lowerChar)) {
      continue;
    }

    let cleaned = stripFigureReferences(rawVal);
    if (!cleaned || /^[-–—]+$/.test(cleaned) || /^(nil|none|n\/a)$/i.test(cleaned)) {
      continue;
    }

    // Deduplicate redundant adhesion 'Free' when 'Polyandrous' is already present
    if (lowerChar.includes('adhesion') && /^free$/i.test(cleaned) && seenConcepts.has('polyandrous')) {
      continue;
    }

    // Remove redundant leading "Branched, branches ..." -> "Branches ..."
    if (/^branched,\s*branches\b/i.test(cleaned)) {
      cleaned = cleaned.replace(/^branched,\s*/i, '');
    }

    // Clean internal sentence periods inside table values into semicolons so clauses join smoothly
    cleaned = cleaned.replace(/\.\s+(?=[A-Za-z])/g, '; ').replace(/[;.,\s]+$/g, '');

    // Filter repeated comma/semicolon sub-phrases within the same sub-organ
    const rawParts = cleaned
      .split(/\s*;\s*/)
      .map((part) => part.trim())
      .filter(Boolean);

    const keptParts = [];
    for (const part of rawParts) {
      const subParts = part.split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
      const uniqueSubParts = [];

      for (const sub of subParts) {
        const cleanSub = sub.replace(/[;.,\s]+$/g, '');
        const normSub = normalizeForCompare(cleanSub);
        if (!normSub || seenFragments.has(normSub)) continue;

        const hasMeasurement = /\d|\b(mm|cm)\b/i.test(cleanSub);
        const tokens = getSignificantTokens(cleanSub);
        // Drop redundant short qualifiers (without measurements) already stated in the same section
        if (!hasMeasurement && tokens.length > 0 && tokens.length <= 2 && tokens.every((t) => seenTokens.has(t))) {
          continue;
        }

        // Skip trivial bare "Branched" if branching was already described
        if (normSub === 'branched' && (seenTokens.has('branches') || seenTokens.has('branchlets'))) {
          continue;
        }

        seenFragments.add(normSub);
        tokens.forEach((t) => seenTokens.add(t));
        if (normSub.includes('polyandrous')) seenConcepts.add('polyandrous');
        uniqueSubParts.push(cleanSub);
      }

      if (uniqueSubParts.length > 0) {
        keptParts.push(uniqueSubParts.join(', '));
      }
    }

    if (keptParts.length === 0) continue;

    let assembled = formatKeyPrefix(char, keptParts.join('; '));
    const isFirst = clauses.length === 0;
    if (!isFirst && /^[A-Z][a-z]/.test(assembled)) {
      assembled = assembled.charAt(0).toLowerCase() + assembled.slice(1);
    } else if (isFirst && /^[a-z]/.test(assembled)) {
      assembled = assembled.charAt(0).toUpperCase() + assembled.slice(1);
    }

    clauses.push({ key: char, text: assembled });
  }

  return clauses;
}
