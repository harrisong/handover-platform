export interface MedicationInteraction {
  drugA: string;
  drugB: string;
  severity: 'mild' | 'moderate' | 'severe';
  effect: string;
  recommendation: string;
}

const MEDICATION_ALIASES: Record<string, string[]> = {
  aspirin: ['aspirin', 'asa', 'acetylsalicylic acid', 'bayer', 'ecotrin'],
  warfarin: ['warfarin', 'coumadin', 'jantoven'],
  clopidogrel: ['clopidogrel', 'plavix'],
  heparin: ['heparin', 'heparin flush'],
  enoxaparin: ['enoxaparin', 'lovenox'],
  nsaids: ['ibuprofen', 'advil', 'motrin', 'naproxen', 'aleve', 'diclofenac', 'voltaren', 'indomethacin', 'indocin', 'ketorolac', 'toradol'],
  ace_inhibitors: ['lisinopril', 'enalapril', 'ramipril', 'captopril', 'benazepril', 'fosinopril', 'moexipril', 'perindopril', 'quinapril', 'trandolapril'],
  arbs: ['losartan', 'valsartan', 'irbesartan', 'candesartan', 'telmisartan', 'olmesartan', 'azilsartan'],
  diuretics: ['furosemide', 'lasix', 'hydrochlorothiazide', 'hctz', 'spironolactone', 'aldactone', 'bumetanide', 'bumex', 'torsemide', 'chlorthalidone', 'indapamide'],
  beta_blockers: ['metoprolol', 'toprol', 'atenolol', 'carvedilol', 'coreg', 'propranolol', 'inderal', 'bisoprolol', 'nadolol', 'pindolol', 'timolol', 'sotalol', 'betapace'],
  calcium_channel_blockers: ['amlodipine', 'norvasc', 'diltiazem', 'cardizem', 'verapamil', 'calan', 'nifedipine', 'procardia', 'felodipine', 'nicardipine', 'nisoldipine'],
  nitrates: ['nitroglycerin', 'nitro', 'isosorbide', 'isordil', 'imdur'],
  digoxin: ['digoxin', 'lanoxin'],
  statins: ['atorvastatin', 'lipitor', 'simvastatin', 'zocor', 'rosuvastatin', 'crestor', 'pravastatin', 'pravachol', 'fluvastatin', 'lescol', 'lovastatin', 'mevacor', 'pitavastatin', 'livalo'],
  fibrates: ['fenofibrate', 'tricor', 'gemfibrozil', 'lopid'],
  benzodiazepines: ['diazepam', 'valium', 'lorazepam', 'ativan', 'alprazolam', 'xanax', 'clonazepam', 'klonopin', 'temazepam', 'restoril', 'triazolam', 'halcion', 'midazolam', 'versed'],
  opioids: ['morphine', 'morphine sulfate', 'oxycodone', 'oxycontin', 'percocet', 'hydrocodone', 'vicodin', 'norco', 'fentanyl', 'duragesic', 'hydromorphone', 'dilaudid', 'codeine', 'tramadol', 'ultram', 'methadone', 'dolophine'],
  antipsychotics: ['haloperidol', 'haldol', 'risperidone', 'risperdal', 'olanzapine', 'zyprexa', 'quetiapine', 'seroquel', 'aripiprazole', 'abilify', 'ziprasidone', 'geodon', 'clozapine', 'clozaril'],
  antidepressants: ['sertraline', 'zoloft', 'fluoxetine', 'prozac', 'paroxetine', 'paxil', 'citalopram', 'celexa', 'escitalopram', 'lexapro', 'venlafaxine', 'effexor', 'duloxetine', 'cymbalta', 'bupropion', 'wellbutrin', 'mirtazapine', 'remeron', 'amitriptyline', 'elavil', 'nortriptyline', 'pamelor'],
  maois: ['phenelzine', 'nardil', 'tranylcypromine', 'parnate', 'isocarboxazid', 'marplan', 'selegiline', 'emsam'],
  lithium: ['lithium', 'lithobid', 'eskalith'],
  anticonvulsants: ['phenytoin', 'dilantin', 'carbamazepine', 'tegretol', 'valproic acid', 'depakote', 'lamotrigine', 'lamictal', 'levetiracetam', 'keppra', 'topiramate', 'topamax', 'gabapentin', 'neurontin', 'pregabalin', 'lyrica'],
  macrolides: ['erythromycin', 'azithromycin', 'zithromax', 'clarithromycin', 'biaxin'],
  fluoroquinolones: ['ciprofloxacin', 'cipro', 'levofloxacin', 'levaquin', 'moxifloxacin', 'avelox'],
  tetracyclines: ['doxycycline', 'vibramycin', 'minocycline', 'minocin', 'tetracycline'],
  sulfonamides: ['trimethoprim-sulfamethoxazole', 'bactrim', 'septra', 'sulfamethoxazole', 'sulfisoxazole', 'sulfadiazine'],
  metronidazole: ['metronidazole', 'flagyl'],
  vancomycin: ['vancomycin', 'vancocin'],
  aminoglycosides: ['gentamicin', 'garamycin', 'tobramycin', 'nebul', 'amikacin', 'amikin'],
  immunosuppressants: ['cyclosporine', 'neoral', 'sandimmune', 'tacrolimus', 'prograf', 'sirolimus', 'rapamune', 'mycophenolate', 'cellcept'],
  corticosteroids: ['prednisone', 'prednisolone', 'methylprednisolone', 'medrol', 'dexamethasone', 'decadron', 'hydrocortisone', 'cortef', 'budesonide', 'fluticasone', 'flonase'],
  insulin: ['insulin', 'lispro', 'humalog', 'aspart', 'novolog', 'glargine', 'lantus', 'detemir', 'levemir', 'glulisine', 'apidra', 'nph', 'regular insulin'],
  metformin: ['metformin', 'glucophage', 'fortamet', 'glumetza', 'riomet'],
  sulfonylureas: ['glyburide', 'micronase', 'glipizide', 'glucotrol', 'glimepiride', 'amaryl'],
  dpp4_inhibitors: ['sitagliptin', 'januvia', 'saxagliptin', 'onglyza', 'linagliptin', 'tradjenta'],
  glp1_agonists: ['exenatide', 'byetta', 'liraglutide', 'victoza', 'semaglutide', 'ozempic', 'dulaglutide', 'trulicity'],
  sglt2_inhibitors: ['empagliflozin', 'jardiance', 'canagliflozin', 'invokana', 'dapagliflozin', 'farxiga'],
  levothyroxine: ['levothyroxine', 'synthroid', 'levoxyl', 'tirosint', 'unithroid'],
  ppi: ['omeprazole', 'prilosec', 'esomeprazole', 'nexium', 'lansoprazole', 'prevacid', 'pantoprazole', 'protonix', 'rabeprazole', 'aciphex'],
  h2_blockers: ['cimetidine', 'tagamet', 'ranitidine', 'zantac', 'famotidine', 'pepcid', 'nizatidine', 'axid'],
  anticholinergics: ['atropine', 'scopolamine', 'hyoscyamine', 'levsin', 'dicyclomine', 'bentyl', 'oxybutynin', 'ditropan', 'tolterodine', 'detrol', 'solifenacin', 'vesicare', 'darifenacin', 'enablex', 'trospium', 'sanctura', 'fesoterodine', 'toviaz'],
  cholinesterase_inhibitors: ['donepezil', 'aricept', 'rivastigmine', 'exelon', 'galantamine', 'razadyne'],
  muscle_relaxants: ['cyclobenzaprine', 'flexeril', 'methocarbamol', 'robaxin', 'baclofen', 'lioresal', 'tizanidine', 'zanaflex', 'carisoprodol', 'soma'],
  antiemetics: ['ondansetron', 'zofran', 'promethazine', 'phenergan', 'prochlorperazine', 'compazine', 'metoclopramide', 'reglan'],
  proton_pump_inhibitors: ['omeprazole', 'prilosec', 'esomeprazole', 'nexium', 'lansoprazole', 'prevacid', 'pantoprazole', 'protonix', 'rabeprazole', 'aciphex'],
  potassium_supplements: ['potassium chloride', 'k-dur', 'klor-con', 'micro-k'],
};

const INTERACTIONS: MedicationInteraction[] = [
  {
    drugA: 'warfarin',
    drugB: 'aspirin',
    severity: 'severe',
    effect: 'Significantly increased risk of bleeding (gastrointestinal, intracranial).',
    recommendation: 'Avoid concurrent use unless specifically indicated with close INR monitoring. Consider PPI for GI protection if combination is necessary.',
  },
  {
    drugA: 'warfarin',
    drugB: 'nsaids',
    severity: 'severe',
    effect: 'Increased anticoagulant effect and bleeding risk. NSAIDs also impair platelet function and can cause GI ulcers.',
    recommendation: 'Avoid NSAIDs. Use acetaminophen for pain (with INR monitoring) or COX-2 selective agents with caution.',
  },
  {
    drugA: 'warfarin',
    drugB: 'nsaids',
    severity: 'severe',
    effect: 'Increased anticoagulant effect and bleeding risk. NSAIDs also impair platelet function and can cause GI ulcers.',
    recommendation: 'Avoid NSAIDs. Use acetaminophen for pain (with INR monitoring) or COX-2 selective agents with caution.',
  },
  {
    drugA: 'warfarin',
    drugB: 'heparin',
    severity: 'severe',
    effect: 'Additive anticoagulant effect with high bleeding risk.',
    recommendation: 'Monitor aPTT/PTT and anti-Xa levels closely. Transition protocols should be followed carefully.',
  },
  {
    drugA: 'warfarin',
    drugB: 'enoxaparin',
    severity: 'severe',
    effect: 'Additive anticoagulant effect with high bleeding risk.',
    recommendation: 'Monitor anti-Xa levels. Adjust dosing based on renal function and weight.',
  },
  {
    drugA: 'warfarin',
    drugB: 'clopidogrel',
    severity: 'severe',
    effect: 'Combined antiplatelet and anticoagulant effect significantly increases bleeding risk.',
    recommendation: 'Use only with clear indication (e.g., recent ACS, stent). Monitor INR and signs of bleeding.',
  },
  {
    drugA: 'warfarin',
    drugB: 'statins',
    severity: 'moderate',
    effect: 'Some statins (especially simvastatin) may increase warfarin effect via CYP3A4 interaction.',
    recommendation: 'Monitor INR more frequently when starting, stopping, or changing statin doses.',
  },
  {
    drugA: 'warfarin',
    drugB: 'metronidazole',
    severity: 'moderate',
    effect: 'Metronidazole inhibits warfarin metabolism, potentiating anticoagulant effect.',
    recommendation: 'Monitor INR closely and reduce warfarin dose as needed during and after metronidazole therapy.',
  },
  {
    drugA: 'warfarin',
    drugB: 'macrolides',
    severity: 'moderate',
    effect: 'Macrolides inhibit CYP3A4, increasing warfarin plasma levels.',
    recommendation: 'Monitor INR closely and adjust warfarin dose.',
  },
  {
    drugA: 'warfarin',
    drugB: 'amiodarone',
    severity: 'severe',
    effect: 'Amiodarone strongly inhibits CYP2C9 and CYP3A4, dramatically increasing warfarin effect.',
    recommendation: 'Reduce warfarin dose by 30-50% when starting amiodarone. Monitor INR frequently.',
  },
  {
    drugA: 'warfarin',
    drugB: 'ssris',
    severity: 'moderate',
    effect: 'SSRIs may increase bleeding risk via serotonin-mediated platelet dysfunction.',
    recommendation: 'Monitor for signs of bleeding. Consider PPI for GI protection.',
  },
  {
    drugA: 'warfarin',
    drugB: 'acetaminophen',
    severity: 'moderate',
    effect: 'High-dose or chronic acetaminophen can potentiate warfarin effect.',
    recommendation: 'Limit acetaminophen to <2g/day when possible. Monitor INR with regular use.',
  },
  {
    drugA: 'ace_inhibitors',
    drugB: 'diuretics',
    severity: 'moderate',
    effect: 'Additive hypotensive effect and risk of severe hypotension. Also increases risk of renal impairment and hyperkalemia.',
    recommendation: 'Monitor blood pressure, renal function, and electrolytes. Consider dose reduction of either agent.',
  },
  {
    drugA: 'ace_inhibitors',
    drugB: 'potassium_supplements',
    severity: 'severe',
    effect: 'Additive hyperkalemia risk, which can cause fatal arrhythmias.',
    recommendation: 'Monitor serum potassium closely. Avoid potassium supplements unless clearly indicated and monitored.',
  },
  {
    drugA: 'ace_inhibitors',
    drugB: 'nsaids',
    severity: 'moderate',
    effect: 'NSAIDs reduce antihypertensive efficacy and increase risk of renal impairment.',
    recommendation: 'Avoid NSAIDs in patients on ACE inhibitors. Monitor renal function if co-administered.',
  },
  {
    drugA: 'arbs',
    drugB: 'diuretics',
    severity: 'moderate',
    effect: 'Additive hypotensive effect and risk of severe hypotension.',
    recommendation: 'Monitor blood pressure and renal function.',
  },
  {
    drugA: 'arbs',
    drugB: 'potassium_supplements',
    severity: 'severe',
    effect: 'Additive hyperkalemia risk.',
    recommendation: 'Monitor serum potassium closely.',
  },
  {
    drugA: 'beta_blockers',
    drugB: 'calcium_channel_blockers',
    severity: 'moderate',
    effect: 'Additive negative chronotropic and inotropic effects. May cause severe bradycardia, AV block, or heart failure.',
    recommendation: 'Monitor heart rate, blood pressure, and ECG. Consider cardiology consultation for combination therapy.',
  },
  {
    drugA: 'beta_blockers',
    drugB: 'nsaids',
    severity: 'moderate',
    effect: 'NSAIDs may reduce antihypertensive efficacy of beta-blockers.',
    recommendation: 'Monitor blood pressure closely.',
  },
  {
    drugA: 'digoxin',
    drugB: 'diuretics',
    severity: 'severe',
    effect: 'Diuretic-induced hypokalemia increases risk of digoxin toxicity (arrhythmias).',
    recommendation: 'Monitor serum potassium and digoxin levels closely. Consider potassium-sparing diuretic if appropriate.',
  },
  {
    drugA: 'digoxin',
    drugB: 'amiodarone',
    severity: 'severe',
    effect: 'Amiodarone increases digoxin levels by 70-100%, risking toxicity.',
    recommendation: 'Reduce digoxin dose by 50% when starting amiodarone. Monitor digoxin levels.',
  },
  {
    drugA: 'digoxin',
    drugB: 'verapamil',
    severity: 'severe',
    effect: 'Verapamil increases digoxin levels and may cause bradycardia and heart block.',
    recommendation: 'Monitor digoxin levels, heart rate, and conduction. Reduce digoxin dose if needed.',
  },
  {
    drugA: 'digoxin',
    drugB: 'quinidine',
    severity: 'severe',
    effect: 'Quinidine doubles digoxin levels, risking toxicity.',
    recommendation: 'Monitor digoxin levels closely and adjust dose.',
  },
  {
    drugA: 'statins',
    drugB: 'fibrates',
    severity: 'severe',
    effect: 'Increased risk of rhabdomyolysis and myopathy.',
    recommendation: 'Use combination only if clearly indicated. Monitor CK levels and watch for muscle symptoms.',
  },
  {
    drugA: 'statins',
    drugB: 'macrolides',
    severity: 'moderate',
    effect: 'Macrolides inhibit CYP3A4, increasing statin levels and myopathy risk.',
    recommendation: 'Hold statin during macrolide therapy or use azithromycin (lower CYP3A4 inhibition). Monitor for muscle symptoms.',
  },
  {
    drugA: 'statins',
    drugB: 'amiodarone',
    severity: 'moderate',
    effect: 'Amiodarone inhibits CYP3A4, increasing statin levels.',
    recommendation: 'Use lower statin doses. Monitor for myopathy.',
  },
  {
    drugA: 'statins',
    drugB: 'grapefruit',
    severity: 'moderate',
    effect: 'Grapefruit juice inhibits CYP3A4, increasing statin plasma concentrations.',
    recommendation: 'Avoid grapefruit juice while on statins.',
  },
  {
    drugA: 'ssris',
    drugB: 'maois',
    severity: 'severe',
    effect: 'Risk of serotonin syndrome (hyperthermia, rigidity, autonomic instability).',
    recommendation: 'Never combine. Allow at least 14 days between SSRI and MAOI therapy.',
  },
  {
    drugA: 'ssris',
    drugB: 'tramadol',
    severity: 'severe',
    effect: 'Increased risk of serotonin syndrome and seizures.',
    recommendation: 'Use with caution. Monitor for serotonin syndrome symptoms.',
  },
  {
    drugA: 'ssris',
    drugB: 'lithium',
    severity: 'moderate',
    effect: 'Increased risk of serotonin syndrome.',
    recommendation: 'Monitor lithium levels and watch for serotonin syndrome.',
  },
  {
    drugA: 'ssris',
    drugB: 'benzodiazepines',
    severity: 'moderate',
    effect: 'Additive CNS depression and sedation.',
    recommendation: 'Use lowest effective doses. Monitor for excessive sedation and respiratory depression.',
  },
  {
    drugA: 'ssris',
    drugB: 'nsaids',
    severity: 'moderate',
    effect: 'Increased bleeding risk due to SSRI effect on platelet serotonin.',
    recommendation: 'Monitor for bleeding. Consider PPI for GI protection.',
  },
  {
    drugA: 'benzodiazepines',
    drugB: 'opioids',
    severity: 'severe',
    effect: 'Additive CNS and respiratory depression. Risk of profound sedation, respiratory depression, coma, and death.',
    recommendation: 'Avoid combination when possible. If necessary, use lowest effective doses with close monitoring.',
  },
  {
    drugA: 'benzodiazepines',
    drugB: 'antipsychotics',
    severity: 'moderate',
    effect: 'Additive CNS depression and risk of orthostatic hypotension.',
    recommendation: 'Monitor for excessive sedation and hypotension.',
  },
  {
    drugA: 'opioids',
    drugB: 'benzodiazepines',
    severity: 'severe',
    effect: 'Additive CNS and respiratory depression. Risk of profound sedation, respiratory depression, coma, and death.',
    recommendation: 'Avoid combination when possible. If necessary, use lowest effective doses with close monitoring.',
  },
  {
    drugA: 'opioids',
    drugB: 'ssris',
    severity: 'moderate',
    effect: 'Some SSRIs (fluoxetine, paroxetine) inhibit CYP2D6, reducing tramadol efficacy. Also increased bleeding risk.',
    recommendation: 'Monitor for reduced opioid effect and increased bleeding.',
  },
  {
    drugA: 'lithium',
    drugB: 'diuretics',
    severity: 'severe',
    effect: 'Diuretics reduce lithium excretion, increasing risk of lithium toxicity (tremor, ataxia, seizures).',
    recommendation: 'Monitor lithium levels closely. Reduce lithium dose when starting diuretics.',
  },
  {
    drugA: 'lithium',
    drugB: 'nsaids',
    severity: 'moderate',
    effect: 'NSAIDs reduce renal lithium clearance, increasing lithium levels.',
    recommendation: 'Monitor lithium levels closely.',
  },
  {
    drugA: 'lithium',
    drugB: 'ace_inhibitors',
    severity: 'moderate',
    effect: 'ACE inhibitors reduce renal lithium clearance.',
    recommendation: 'Monitor lithium levels closely.',
  },
  {
    drugA: 'metformin',
    drugB: 'ciprofloxacin',
    severity: 'moderate',
    effect: 'Fluoroquinolones may affect blood glucose control and increase risk of hypoglycemia or hyperglycemia.',
    recommendation: 'Monitor blood glucose closely.',
  },
  {
    drugA: 'theophylline',
    drugB: 'ciprofloxacin',
    severity: 'moderate',
    effect: 'Ciprofloxacin inhibits CYP1A2, increasing theophylline levels and risk of toxicity.',
    recommendation: 'Reduce theophylline dose by 30-50%. Monitor theophylline levels.',
  },
  {
    drugA: 'phenytoin',
    drugB: 'carbamazepine',
    severity: 'moderate',
    effect: 'Complex interaction affecting metabolism of both drugs. Unpredictable changes in levels.',
    recommendation: 'Monitor drug levels of both agents closely.',
  },
  {
    drugA: 'phenytoin',
    drugB: 'valproic_acid',
    severity: 'moderate',
    effect: 'Valproic acid inhibits phenytoin metabolism, increasing phenytoin levels.',
    recommendation: 'Monitor phenytoin levels and reduce dose as needed.',
  },
  {
    drugA: 'cyclosporine',
    drugB: 'ketoconazole',
    severity: 'severe',
    effect: 'Ketoconazole dramatically increases cyclosporine levels.',
    recommendation: 'Reduce cyclosporine dose by 50-75% when starting azole antifungals. Monitor cyclosporine levels.',
  },
  {
    drugA: 'cyclosporine',
    drugB: 'statins',
    severity: 'moderate',
    effect: 'Increased risk of rhabdomyolysis.',
    recommendation: 'Use lowest effective statin doses. Monitor CK levels.',
  },
  {
    drugA: 'nsaids',
    drugB: 'corticosteroids',
    severity: 'severe',
    effect: 'Additive risk of GI ulceration and bleeding.',
    recommendation: 'Avoid combination if possible. Use PPI for GI protection if co-administered.',
  },
  {
    drugA: 'nsaids',
    drugB: 'antihypertensives',
    severity: 'moderate',
    effect: 'NSAIDs reduce efficacy of many antihypertensives (ACE inhibitors, ARBs, beta-blockers, diuretics).',
    recommendation: 'Monitor blood pressure closely.',
  },
  {
    drugA: 'nsaids',
    drugB: 'lithium',
    severity: 'moderate',
    effect: 'NSAIDs reduce renal lithium clearance.',
    recommendation: 'Monitor lithium levels closely.',
  },
  {
    drugA: 'nsaids',
    drugB: 'methotrexate',
    severity: 'severe',
    effect: 'NSAIDs reduce renal clearance of methotrexate, increasing toxicity risk.',
    recommendation: 'Avoid NSAIDs during high-dose methotrexate. Monitor methotrexate levels.',
  },
  {
    drugA: 'macrolides',
    drugB: 'statins',
    severity: 'moderate',
    effect: 'Increased statin levels via CYP3A4 inhibition, increasing myopathy risk.',
    recommendation: 'Hold statin during macrolide therapy or use azithromycin.',
  },
  {
    drugA: 'macrolides',
    drugB: 'theophylline',
    severity: 'moderate',
    effect: 'Increased theophylline levels.',
    recommendation: 'Reduce theophylline dose by 30-50%.',
  },
  {
    drugA: 'fluoroquinolones',
    drugB: 'corticosteroids',
    severity: 'severe',
    effect: 'Increased risk of tendon rupture, especially Achilles tendon.',
    recommendation: 'Avoid combination if possible. If used, advise patient to avoid strenuous exercise and report tendon pain.',
  },
  {
    drugA: 'opioids',
    drugB: 'antipsychotics',
    severity: 'moderate',
    effect: 'Additive CNS depression and risk of respiratory depression.',
    recommendation: 'Monitor for excessive sedation.',
  },
  {
    drugA: 'clozapine',
    drugB: 'benzodiazepines',
    severity: 'moderate',
    effect: 'Additive CNS depression. May also increase risk of respiratory arrest and circulatory collapse.',
    recommendation: 'Use cautiously with close monitoring. Consider dose reduction.',
  },
  {
    drugA: 'clozapine',
    drugB: 'carbamazepine',
    severity: 'moderate',
    effect: 'Carbamazepine reduces clozapine levels and increases risk of agranulocytosis.',
    recommendation: 'Monitor clozapine levels and WBC closely.',
  },
  {
    drugA: 'valproic_acid',
    drugB: 'lamotrigine',
    severity: 'moderate',
    effect: 'Valproic acid inhibits lamotrigine metabolism, increasing risk of serious rash (SJS/TEN).',
    recommendation: 'Reduce lamotrigine starting dose when co-administered with valproic acid.',
  },
  {
    drugA: 'methotrexate',
    drugB: 'nsaids',
    severity: 'severe',
    effect: 'NSAIDs reduce renal clearance of methotrexate.',
    recommendation: 'Avoid NSAIDs during high-dose methotrexate.',
  },
  {
    drugA: 'methotrexate',
    drugB: 'ppis',
    severity: 'moderate',
    effect: 'Omeprazole may increase methotrexate levels.',
    recommendation: 'Monitor methotrexate levels. Consider H2-blocker instead of PPI.',
  },
  {
    drugA: 'anticholinergics',
    drugB: 'cholinesterase_inhibitors',
    severity: 'moderate',
    effect: 'Opposing mechanisms reduce efficacy of both agents (e.g., donepezil + oxybutynin).',
    recommendation: 'Avoid combination when possible. Evaluate need for both agents.',
  },
  {
    drugA: 'anticholinergics',
    drugB: 'antipsychotics',
    severity: 'moderate',
    effect: 'Additive anticholinergic burden: confusion, constipation, urinary retention, tachycardia.',
    recommendation: 'Monitor for anticholinergic toxicity, especially in elderly.',
  },
  {
    drugA: 'anticholinergics',
    drugB: 'benzodiazepines',
    severity: 'moderate',
    effect: 'Additive cognitive impairment and confusion.',
    recommendation: 'Use cautiously in elderly. Monitor mental status.',
  },
  {
    drugA: 'insulin',
    drugB: 'beta_blockers',
    severity: 'moderate',
    effect: 'Beta-blockers may mask hypoglycemia symptoms (tachycardia, tremor).',
    recommendation: 'Monitor blood glucose closely. Educate patient on non-adrenergic hypoglycemia symptoms.',
  },
  {
    drugA: 'insulin',
    drugB: 'ssris',
    severity: 'moderate',
    effect: 'SSRIs may enhance hypoglycemic effect.',
    recommendation: 'Monitor blood glucose closely.',
  },
  {
    drugA: 'corticosteroids',
    drugB: 'nsaids',
    severity: 'severe',
    effect: 'Additive GI ulceration and bleeding risk.',
    recommendation: 'Avoid combination. Use PPI if co-administered.',
  },
  {
    drugA: 'corticosteroids',
    drugB: 'diuretics',
    severity: 'moderate',
    effect: 'Additive hypokalemia.',
    recommendation: 'Monitor potassium levels.',
  },
  {
    drugA: 'corticosteroids',
    drugB: 'insulin',
    severity: 'moderate',
    effect: 'Corticosteroids cause hyperglycemia, antagonizing insulin.',
    recommendation: 'Monitor blood glucose and adjust insulin as needed.',
  },
];

const MEDICATION_FIELD_IDS = [
  'scheduled-meds',
  'prn-meds',
  'new-orders',
  'ed-meds',
  'interventions-ongoing',
  'ltc-meds',
  'pain',
  'sedation',
  'icu-infusion',
  'vaso-drips',
  'dialysis-line',
];

function normalizeDrugName(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, ' ');
}

export function extractMedications(values: Record<string, unknown>): string[] {
  const found = new Set<string>();
  for (const fieldId of MEDICATION_FIELD_IDS) {
    const value = values[fieldId];
    if (typeof value !== 'string' || !value.trim()) continue;
    const text = value.toLowerCase();
    for (const [key, aliases] of Object.entries(MEDICATION_ALIASES)) {
      for (const alias of aliases) {
        if (text.includes(alias)) {
          found.add(key);
        }
      }
    }
  }
  return Array.from(found);
}

export function detectInteractions(values: Record<string, unknown>): MedicationInteraction[] {
  const medications = extractMedications(values);
  if (medications.length < 2) return [];

  const interactions: MedicationInteraction[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < medications.length; i++) {
    for (let j = i + 1; j < medications.length; j++) {
      const drugA = medications[i];
      const drugB = medications[j];
      const key = [drugA, drugB].sort().join('::');
      if (seen.has(key)) continue;

      const match = INTERACTIONS.find(
        interaction =>
          (interaction.drugA === drugA && interaction.drugB === drugB) ||
          (interaction.drugA === drugB && interaction.drugB === drugA)
      );

      if (match) {
        seen.add(key);
        interactions.push({
          drugA,
          drugB,
          severity: match.severity,
          effect: match.effect,
          recommendation: match.recommendation,
        });
      }
    }
  }

  return interactions;
}

import { InteractionReport } from './drugs-com.js';

const API_BASE = process.env.VITE_API_URL || 'http://localhost:8080/api';

export async function detectInteractionsFromApi(drugNames: string[]): Promise<InteractionReport> {
  const res = await fetch(`${API_BASE}/drug-interactions/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ drugs: drugNames }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Unknown error' }));
    if (res.status === 503 && error.fallback === 'local') {
      throw new Error('BLOCKED');
    }
    throw new Error(error.error || `API error: ${res.status}`);
  }

  return res.json() as Promise<InteractionReport>;
}

export async function detectInteractionsWithFallback(values: Record<string, unknown>): Promise<MedicationInteraction[]> {
  const medications = extractMedications(values);
  if (medications.length < 2) return [];

  try {
    const drugNames = medications.map(getMedicationDisplayName);
    const report = await detectInteractionsFromApi(drugNames);
    return report.interactions.drug_drug.map(i => ({
      drugA: i.drugs?.[0] || 'Unknown',
      drugB: i.drugs?.[1] || 'Unknown',
      severity: i.severity === 'major' ? 'severe' : i.severity === 'moderate' ? 'moderate' : 'mild',
      effect: i.summary,
      recommendation: i.professionalDetail || 'Consult prescribing physician.',
    }));
  } catch {
    return detectInteractions(values);
  }
}

export function getMedicationDisplayName(key: string): string {
  const names: Record<string, string> = {
    aspirin: 'Aspirin / ASA',
    warfarin: 'Warfarin / Coumadin',
    clopidogrel: 'Clopidogrel / Plavix',
    heparin: 'Heparin',
    enoxaparin: 'Enoxaparin / Lovenox',
    nsaids: 'NSAIDs (Ibuprofen, Naproxen, etc.)',
    ace_inhibitors: 'ACE Inhibitors (Lisinopril, etc.)',
    arbs: 'ARBs (Losartan, Valsartan, etc.)',
    diuretics: 'Diuretics (Furosemide, HCTZ, etc.)',
    beta_blockers: 'Beta-Blockers (Metoprolol, etc.)',
    calcium_channel_blockers: 'Calcium Channel Blockers',
    nitrates: 'Nitrates',
    digoxin: 'Digoxin / Lanoxin',
    statins: 'Statins (Atorvastatin, etc.)',
    fibrates: 'Fibrates',
    benzodiazepines: 'Benzodiazepines',
    opioids: 'Opioids',
    antipsychotics: 'Antipsychotics',
    antidepressants: 'Antidepressants (SSRIs, etc.)',
    maois: 'MAOIs',
    lithium: 'Lithium',
    anticonvulsants: 'Anticonvulsants',
    macrolides: 'Macrolide Antibiotics',
    fluoroquinolones: 'Fluoroquinolone Antibiotics',
    tetracyclines: 'Tetracyclines',
    sulfonamides: 'Sulfonamides / Bactrim',
    metronidazole: 'Metronidazole / Flagyl',
    vancomycin: 'Vancomycin',
    aminoglycosides: 'Aminoglycosides',
    immunosuppressants: 'Immunosuppressants',
    corticosteroids: 'Corticosteroids',
    insulin: 'Insulin',
    metformin: 'Metformin',
    sulfonylureas: 'Sulfonylureas',
    dpp4_inhibitors: 'DPP-4 Inhibitors',
    glp1_agonists: 'GLP-1 Agonists',
    sglt2_inhibitors: 'SGLT2 Inhibitors',
    levothyroxine: 'Levothyroxine / Synthroid',
    ppi: 'Proton Pump Inhibitors',
    h2_blockers: 'H2 Blockers',
    anticholinergics: 'Anticholinergics',
    cholinesterase_inhibitors: 'Cholinesterase Inhibitors',
    muscle_relaxants: 'Muscle Relaxants',
    antiemetics: 'Antiemetics',
    potassium_supplements: 'Potassium Supplements',
  };
  return names[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}
