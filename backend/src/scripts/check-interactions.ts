#!/usr/bin/env node

import { checkInteractions } from '../services/drugs-com.js';

const args = process.argv.slice(2);

if (args.length < 2) {
  console.error('Usage: npm run check-interactions -- <drug1> <drug2> [drug3] ...');
  console.error('Example: npm run check-interactions -- warfarin ibuprofen');
  process.exit(1);
}

async function main() {
  try {
    console.log(`Checking interactions for: ${args.join(', ')}`);
    console.log('Fetching from Drugs.com...\n');

    const report = await checkInteractions(args);

    console.log('=== Input Drugs ===');
    for (const drug of report.inputDrugs) {
      console.log(`  ${drug.input} -> ${drug.resolved.name} (${drug.resolved.type}, ddc_id: ${drug.resolved.ddcId})`);
    }

    console.log('\n=== Summary ===');
    console.log(`  Drug-Drug interactions: ${report.summary.drug_drug_count}`);
    console.log(`  Drug-Food/Lifestyle: ${report.summary.drug_food_count}`);
    console.log(`  Drug-Condition: ${report.summary.drug_condition_count}`);
    console.log(`  Therapeutic Duplication: ${report.summary.therapeutic_duplication_count}`);
    console.log(`  Severity breakdown:`, report.summary.by_severity);
    console.log(`  Has major interactions: ${report.summary.has_major_interactions}`);
    console.log(`  Consult prescriber: ${report.summary.recommend_consult_prescriber}`);

    console.log('\n=== Drug-Drug Interactions ===');
    if (report.interactions.drug_drug.length === 0) {
      console.log('  None found');
    } else {
      for (const interaction of report.interactions.drug_drug) {
        console.log(`\n  [${interaction.severity.toUpperCase()}] ${interaction.drugs?.join(' + ') || 'Unknown'}`);
        console.log(`  ${interaction.summary}`);
      }
    }

    console.log('\n=== Food/Lifestyle Interactions ===');
    if (report.interactions.drug_food.length === 0) {
      console.log('  None found');
    } else {
      for (const interaction of report.interactions.drug_food.slice(0, 10)) {
        console.log(`\n  [${interaction.severity.toUpperCase()}] ${interaction.drug || interaction.counterpart || 'Unknown'}`);
        console.log(`  ${interaction.summary.substring(0, 200)}...`);
      }
      if (report.interactions.drug_food.length > 10) {
        console.log(`\n  ... and ${report.interactions.drug_food.length - 10} more`);
      }
    }

    console.log('\n=== Disease Interactions ===');
    if (report.interactions.drug_condition.length === 0) {
      console.log('  None found');
    } else {
      for (const interaction of report.interactions.drug_condition.slice(0, 10)) {
        console.log(`\n  [${interaction.severity.toUpperCase()}] ${interaction.condition || 'Unknown condition'}`);
        console.log(`  ${interaction.summary.substring(0, 200)}...`);
      }
      if (report.interactions.drug_condition.length > 10) {
        console.log(`\n  ... and ${report.interactions.drug_condition.length - 10} more`);
      }
    }

    console.log('\n=== Report URLs ===');
    console.log(`  Report: ${report.reportUrl}`);
    console.log(`  Canonical: ${report.canonicalUrl}`);
    console.log(`\n  ${report.disclaimer}`);
  } catch (e: any) {
    console.error('Error:', e.message);
    process.exit(1);
  }
}

main();
