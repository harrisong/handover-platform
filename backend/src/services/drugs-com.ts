export interface DrugInteraction {
  type: 'drug_drug' | 'drug_food' | 'drug_condition' | 'therapeutic_duplication';
  severity: 'major' | 'moderate' | 'minor' | 'unknown';
  drugs?: string[];
  appliesTo?: string[];
  drug?: string;
  counterpart?: string;
  condition?: string;
  summary: string;
  professionalDetail?: string;
  mechanismClass?: string[];
  referencesCount?: number;
  url?: string;
}

export interface InteractionReport {
  inputDrugs: Array<{
    input: string;
    resolved: {
      type: string;
      ddcId: number;
      brandNameId: number;
      name: string;
      genericName: string;
      activeIngredients: string[];
      drugListToken: string;
    };
  }>;
  reportUrl: string;
  canonicalUrl: string;
  interactions: {
    drug_drug: DrugInteraction[];
    drug_food: DrugInteraction[];
    drug_condition: DrugInteraction[];
    therapeutic_duplication: DrugInteraction[];
  };
  summary: {
    drug_drug_count: number;
    drug_food_count: number;
    drug_condition_count: number;
    therapeutic_duplication_count: number;
    by_severity: Record<string, number>;
    has_major_interactions: boolean;
    recommend_consult_prescriber: boolean;
  };
  disclaimer: string;
}

const DRUGS_COM_SEARCH_URL = 'https://www.drugs.com/api/interaction/search/';
const DRUGS_COM_REPORT_URL = 'https://www.drugs.com/interactions-check.php';
const USER_AGENT = 'Mozilla/5.0 (compatible; NurseHandover/1.0; +https://github.com/nurse-handover)';

interface SearchResult {
  type: string;
  search: string;
  searchWords: string[];
  drugs: Array<{
    type: string;
    ddc_id: number;
    brand_name_id: number;
    name: string;
  }>;
  internationalDrugs: unknown[];
  version: string;
}

export async function resolveDrugs(drugNames: string[]): Promise<InteractionReport['inputDrugs']> {
  const results: InteractionReport['inputDrugs'] = [];

  for (const name of drugNames) {
    const url = `${DRUGS_COM_SEARCH_URL}?search=${encodeURIComponent(name)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`Drugs.com search failed for "${name}": ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as SearchResult;

    if (data.type !== 'FOUND' || data.drugs.length === 0) {
      throw new Error(`Drug "${name}" not found in Drugs.com database`);
    }

    const drug = data.drugs[0];
    results.push({
      input: name,
      resolved: {
        type: drug.type === 'GX' ? 'generic' : 'brand',
        ddcId: drug.ddc_id,
        brandNameId: drug.brand_name_id,
        name: drug.name,
        genericName: drug.name,
        activeIngredients: [drug.name],
        drugListToken: `${drug.ddc_id}-${drug.brand_name_id}`,
      },
    });
  }

  return results;
}

function parseInteractionsFromHtml(html: string, drugList: string): InteractionReport['interactions'] {
  const interactions: InteractionReport['interactions'] = {
    drug_drug: [],
    drug_food: [],
    drug_condition: [],
    therapeutic_duplication: [],
  };

  const drugArray = drugList.split(',').map(token => {
    const [ddcId, brandId] = token.split('-').map(Number);
    return { ddcId, brandId, token };
  });

  let replacedHtml = html;
  for (const { token } of drugArray) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    replacedHtml = replacedHtml.replace(regex, (_, p1) => {
      const found = drugArray.find(d => d.token === p1);
      if (found) return `DRUG_${found.ddcId}_${found.brandId}`;
      return p1;
    });
  }

  const sections = replacedHtml.split(/(?=Drug interactions|Food\/lifestyle interactions|Disease interactions|Duplications)/i);

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed) continue;

    if (/^Drug interactions/i.test(trimmed)) {
      const blocks = trimmed.split(/(?=DRUG_\d+_\d+\s+DRUG_\d+_\d+)/i);
      for (const block of blocks) {
        const interaction = parseInteractionBlock(block, 'drug_drug');
        if (interaction) interactions.drug_drug!.push(interaction);
      }
    } else if (/^Food\/lifestyle interactions/i.test(trimmed)) {
      const blocks = trimmed.split(/(?=DRUG_\d+_\d+\s+DRUG_\d+_\d+|DRUG_\d+_\d+\s+[A-Z])/i);
      for (const block of blocks) {
        const interaction = parseInteractionBlock(block, 'drug_food');
        if (interaction) interactions.drug_food!.push(interaction);
      }
    } else if (/^Disease interactions/i.test(trimmed)) {
      const blocks = trimmed.split(/(?=DRUG_\d+_\d+\s+[A-Z])/i);
      for (const block of blocks) {
        const interaction = parseInteractionBlock(block, 'drug_condition');
        if (interaction) interactions.drug_condition!.push(interaction);
      }
    } else if (/^Duplications/i.test(trimmed)) {
      const blocks = trimmed.split(/(?=DRUG_\d+_\d+\s+DRUG_\d+_\d+)/i);
      for (const block of blocks) {
        const interaction = parseInteractionBlock(block, 'therapeutic_duplication');
        if (interaction) interactions.therapeutic_duplication!.push(interaction);
      }
    }
  }

  return interactions;
}

function parseInteractionBlock(block: string, type: string): DrugInteraction | null {
  const trimmed = block.trim();
  if (!trimmed || trimmed.length < 50) return null;

  let severity: DrugInteraction['severity'] = 'unknown';
  if (/major/i.test(trimmed)) severity = 'major';
  else if (/moderate/i.test(trimmed)) severity = 'moderate';
  else if (/minor/i.test(trimmed)) severity = 'minor';

  const titleMatch = trimmed.match(/^((?:DRUG_\d+_\d+\s+)+|DRUG_\d+_\d+\s+[A-Z][a-zA-Z\s]+?)(?:\s+Applies to:|\s*$)/m);
  const appliesToMatch = trimmed.match(/Applies to:\s*([^\.]+?)(?:\s+Generally avoid|\s+Monitor|\s+Use with caution|\s+Generally considered|\s*$)/i);
  
  let drugs: string[] = [];
  let appliesTo: string[] = [];
  let drug: string | undefined;
  let counterpart: string | undefined;
  let condition: string | undefined;

  if (titleMatch) {
    const raw = titleMatch[1].trim();
    const parts = raw.split(/\s+/).filter(p => !p.startsWith('DRUG_'));
    drugs = parts.filter((p, i, arr) => arr.indexOf(p) === i);
  }

  if (appliesToMatch) {
    const raw = appliesToMatch[1].trim();
    const parts = raw.split(/\s*,\s*/);
    appliesTo = parts.map(p => p.replace(/^DRUG_\d+_\d+\s+/, '').trim()).filter(Boolean);
  }

  if (type === 'drug_food') {
    const counterpartMatch = trimmed.match(/(?:Alcohol \(Ethanol\)|ethanol|grapefruit|vitamin K|nutrition|food|beverage|herbal|supplement|nicotine|cranberry|soy milk|smokeless tobacco|enteral nutrition)\s*(?:\([^)]+\))?\s*(?:\s+Applies to:|\s*$)/i);
    if (counterpartMatch) {
      counterpart = counterpartMatch[1].trim();
    }
    if (drugs.length > 0) drug = drugs[0];
  }

  if (type === 'drug_condition') {
    const conditionMatch = trimmed.match(/^([A-Z][a-zA-Z\s()/-]+?)\s+DRUG_\d+_\d+/);
    if (conditionMatch) {
      condition = conditionMatch[1].trim();
    }
  }

  const summaryMatch = trimmed.match(/(?:Applies to:[^\.]+\.)(.+?)(?:Management|References|Generally avoid|Monitor|Use with caution|Expand all|Food\/lifestyle|Disease|Duplications|$)/is);
  const summary = summaryMatch ? summaryMatch[1].trim() : trimmed.substring(0, 500);

  if (!summary || summary.length < 20) return null;

  return {
    type: type as DrugInteraction['type'],
    severity,
    drugs: drugs.length > 0 ? drugs : undefined,
    appliesTo: appliesTo.length > 0 ? appliesTo : undefined,
    drug,
    counterpart,
    condition,
    summary: summary.replace(/\s+/g, ' ').trim(),
  };
}

function parseSummaryCounts(html: string): InteractionReport['summary'] {
  const bySeverity: Record<string, number> = { major: 0, moderate: 0, minor: 0, unknown: 0 };
  let hasMajor = false;
  let consultPrescriber = false;

  const majorMatch = html.match(/Major\s*\((\d+)\)/);
  if (majorMatch) {
    bySeverity.major = parseInt(majorMatch[1], 10);
    hasMajor = bySeverity.major > 0;
  }

  const moderateMatch = html.match(/Moderate\s*\((\d+)\)/);
  if (moderateMatch) bySeverity.moderate = parseInt(moderateMatch[1], 10);

  const minorMatch = html.match(/Minor\s*\((\d+)\)/);
  if (minorMatch) bySeverity.minor = parseInt(minorMatch[1], 10);

  const foodMatch = html.match(/Food\/lifestyle\s*\((\d+)\)/);
  const diseaseMatch = html.match(/Disease\s*\((\d+)\)/);
  const dupMatch = html.match(/Duplication\s*\((\d+)\)/);

  const totalInteractions = (majorMatch ? parseInt(majorMatch[1], 10) : 0) +
    (moderateMatch ? parseInt(moderateMatch[1], 10) : 0) +
    (minorMatch ? parseInt(minorMatch[1], 10) : 0) +
    (foodMatch ? parseInt(foodMatch[1], 10) : 0) +
    (diseaseMatch ? parseInt(diseaseMatch[1], 10) : 0) +
    (dupMatch ? parseInt(dupMatch[1], 10) : 0);

  if (totalInteractions > 0) {
    consultPrescriber = hasMajor || bySeverity.moderate >= 3;
  }

  return {
    drug_drug_count: majorMatch ? parseInt(majorMatch[1], 10) : 0,
    drug_food_count: foodMatch ? parseInt(foodMatch[1], 10) : 0,
    drug_condition_count: diseaseMatch ? parseInt(diseaseMatch[1], 10) : 0,
    therapeutic_duplication_count: dupMatch ? parseInt(dupMatch[1], 10) : 0,
    by_severity: bySeverity,
    has_major_interactions: hasMajor,
    recommend_consult_prescriber: consultPrescriber,
  };
}

export async function checkInteractions(drugNames: string[]): Promise<InteractionReport> {
  if (drugNames.length < 2) {
    throw new Error('At least 2 drugs are required to check interactions');
  }

  const inputDrugs = await resolveDrugs(drugNames);
  const drugList = inputDrugs.map(d => d.resolved.drugListToken).join(',');

  const reportUrl = `${DRUGS_COM_REPORT_URL}?drug_list=${encodeURIComponent(drugList)}`;
  const canonicalUrl = `https://www.drugs.com/drug-interactions/${inputDrugs.map(d => d.resolved.name.toLowerCase()).join('-with-')}-${drugList.replace(/-/g, '-')}.html`;

  const consumerRes = await fetch(reportUrl, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html' },
  });

  if (!consumerRes.ok) {
    if (consumerRes.status === 403) {
      throw new Error('Drugs.com is blocking automated requests. The service requires a browser-like environment or proxy. Falling back to local database.');
    }
    throw new Error(`Drugs.com report failed: ${consumerRes.status} ${consumerRes.statusText}`);
  }

  const consumerHtml = await consumerRes.text();

  const interactions = parseInteractionsFromHtml(consumerHtml, drugList);
  const summary = parseSummaryCounts(consumerHtml);

  return {
    inputDrugs,
    reportUrl,
    canonicalUrl,
    interactions,
    summary,
    disclaimer: 'This output is informational only and is not medical advice. Consult a licensed healthcare provider before making any changes to medication regimens.',
  };
}
