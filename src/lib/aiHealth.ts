/**
 * src/lib/aiHealth.ts
 * ─────────────────────────────────────────────────────────────────
 * DPHePP Custom Medical AI Engine — "Deep Knowledge" Upgrade
 * 
 * 100% self-contained. No API keys, no external services.
 * ─────────────────────────────────────────────────────────────────
 */

import type { PatientHealthSummary } from '@/lib/api';

// ═══════════════════════════════════════════════════════════════════
// 1. EXPANDED DRUG KNOWLEDGE BASE
// ═══════════════════════════════════════════════════════════════════

interface DrugInfo {
  class: string;
  commonUse: string;
  sideEffects: string[];
  interactions: string[];
  warnings: string[];
  instructions: string[];
}

const DRUG_KB: Record<string, DrugInfo> = {
  // Antibiotics
  'amoxicillin': {
    class: 'Antibiotic (Penicillin)',
    commonUse: 'Bacterial infections including respiratory, ear, and urinary tract infections',
    sideEffects: ['nausea', 'diarrhea', 'stomach upset', 'rash'],
    interactions: ['warfarin', 'methotrexate'],
    warnings: ['Inform your doctor of any penicillin allergy', 'Complete the full course even if feeling better'],
    instructions: ['Take with or without food', 'Complete the full prescribed course'],
  },
  'azithromycin': {
    class: 'Antibiotic (Macrolide)',
    commonUse: 'Chest infections, throat infections, skin infections',
    sideEffects: ['nausea', 'abdominal pain', 'diarrhea'],
    interactions: ['antacids', 'warfarin', 'digoxin'],
    warnings: ['Do not take antacids within 2 hours'],
    instructions: ['Take on an empty stomach for best absorption', 'One dose daily'],
  },
  'ciprofloxacin': {
    class: 'Antibiotic (Fluoroquinolone)',
    commonUse: 'Urinary tract infections, respiratory infections',
    sideEffects: ['nausea', 'dizziness', 'diarrhea', 'tendon pain'],
    interactions: ['antacids', 'iron supplements', 'dairy products'],
    warnings: ['Avoid prolonged sun exposure', 'Report any joint or tendon pain immediately'],
    instructions: ['Take 2 hours before or 6 hours after antacids'],
  },
  'doxycycline': {
    class: 'Tetracycline Antibiotic',
    commonUse: 'Respiratory infections, acne, skin infections',
    sideEffects: ['sun sensitivity', 'nausea', 'upset stomach'],
    interactions: ['iron', 'calcium', 'antacids'],
    warnings: ['Stay upright for 30 mins after taking to avoid throat irritation', 'Avoid sun exposure'],
    instructions: ['Take with a full glass of water', 'Avoid taking with dairy'],
  },

  // Pain & Fever
  'paracetamol': {
    class: 'Analgesic / Antipyretic',
    commonUse: 'Mild to moderate pain relief and fever reduction',
    sideEffects: ['rare at normal doses — liver damage possible with overdose'],
    interactions: ['alcohol', 'warfarin'],
    warnings: ['Do not exceed the maximum dose of 4g per day', 'Avoid alcohol'],
    instructions: ['Take every 4-6 hours as needed'],
  },
  'ibuprofen': {
    class: 'NSAID',
    commonUse: 'Pain, inflammation, fever',
    sideEffects: ['stomach upset', 'heartburn', 'nausea'],
    interactions: ['aspirin', 'blood thinners'],
    warnings: ['Avoid if you have stomach ulcers or kidney disease', 'Take with food'],
    instructions: ['Always take with food or milk'],
  },
  'diclofenac': {
    class: 'NSAID',
    commonUse: 'Joint pain, arthritis, intense inflammation',
    sideEffects: ['stomach pain', 'dizziness', 'indigestion'],
    interactions: ['ACE inhibitors', 'diuretics', 'other NSAIDs'],
    warnings: ['Increases cardiovascular risk with long-term use', 'Always take with food'],
    instructions: ['Take with food', 'Swallow whole — do not crush'],
  },

  // Cardiovascular & Chronic
  'amlodipine': {
    class: 'Calcium Channel Blocker',
    commonUse: 'High blood pressure, angina',
    sideEffects: ['ankle swelling', 'flushing', 'headache', 'dizziness'],
    interactions: ['simvastatin', 'grapefruit juice'],
    warnings: ['Do not stop suddenly', 'Avoid grapefruit juice'],
    instructions: ['Take at the same time each day'],
  },
  'atorvastatin': {
    class: 'HMG-CoA Reductase Inhibitor (Statin)',
    commonUse: 'High cholesterol, prevention of heart disease',
    sideEffects: ['muscle pain', 'joint pain', 'headache', 'nasal irritation'],
    interactions: ['grapefruit juice', 'clarithromycin', 'antifungals'],
    warnings: ['Report unexplained muscle pain immediately', 'Limit alcohol consumption'],
    instructions: ['Usually taken once daily in the evening', 'Avoid grapefruit juice'],
  },
  'telmisartan': {
    class: 'Angiotensin II Receptor Blocker (ARB)',
    commonUse: 'High blood pressure, heart failure prevention',
    sideEffects: ['dizziness', 'back pain', 'nasal congestion'],
    interactions: ['potassium supplements', 'lithium', 'NSAIDs'],
    warnings: ['Do not use if pregnant', 'Monitor kidney function'],
    instructions: ['Take once daily with or without food'],
  },
  'metoprolol': {
    class: 'Beta-Blocker',
    commonUse: 'High blood pressure, angina, irregular heartbeat',
    sideEffects: ['tiredness', 'dizziness', 'cold hands/feet', 'slow heart rate'],
    interactions: ['digoxin', 'clonidine', 'calcium blockers'],
    warnings: ['Do not stop abruptly — can cause heart attack risk', 'May mask low blood sugar'],
    instructions: ['Take with or immediately following a meal'],
  },

  // Diabetes
  'metformin': {
    class: 'Biguanide (Antidiabetic)',
    commonUse: 'Type 2 diabetes management',
    sideEffects: ['nausea', 'diarrhea', 'metallic taste', 'stomach upset'],
    interactions: ['alcohol', 'iodinated contrast dyes'],
    warnings: ['Stay hydrated to avoid lactic acidosis', 'Inform doctor before surgery/scans'],
    instructions: ['Take with meals to reduce stomach upset'],
  },
  'glimepiride': {
    class: 'Sulfonylurea (Antidiabetic)',
    commonUse: 'Type 2 diabetes (to stimulate insulin release)',
    sideEffects: ['hypoglycemia (low blood sugar)', 'nausea', 'weight gain'],
    interactions: ['alcohol', 'NSAIDs', 'warfarin'],
    warnings: ['Always carry a sugar source for low sugar emergencies'],
    instructions: ['Take with breakfast or first main meal'],
  },

  // Respiratory
  'salbutamol': {
    class: 'Bronchodilator (SABA)',
    commonUse: 'Relief of acute asthma and bronchospasm',
    sideEffects: ['tremor', 'rapid heartbeat', 'nervousness'],
    interactions: ['beta-blockers'],
    warnings: ['Seek emergency help if symptoms do not improve after 4 puffs'],
    instructions: ['Use only when needed (rescue inhaler)', 'Shake well before use'],
  },
  'montelukast': {
    class: 'Leukotriene Receptor Antagonist',
    commonUse: 'Allergic rhinitis, asthma prevention',
    sideEffects: ['headache', 'stomach pain', 'mood changes'],
    interactions: ['phenobarbital', 'rifampicin'],
    warnings: ['Not a rescue inhaler — do not use for sudden attacks'],
    instructions: ['Take once daily in the evening'],
  },

  // GI
  'omeprazole': {
    class: 'Proton Pump Inhibitor (PPI)',
    commonUse: 'Acid reflux, peptic ulcers, GERD',
    sideEffects: ['headache', 'diarrhea', 'nausea'],
    interactions: ['clopidogrel', 'methotrexate'],
    warnings: ['Take 30 mins before breakfast for best effect'],
    instructions: ['Take on an empty stomach', 'Do not crush or chew'],
  },
  'pantoprazole': {
    class: 'Proton Pump Inhibitor (PPI)',
    commonUse: 'Heartburn, GERD, gastric ulcers',
    sideEffects: ['stomach pain', 'gas', 'headache'],
    interactions: ['clopidogrel', 'ketoconazole'],
    warnings: ['Swallow whole; do not crush or chew'],
    instructions: ['Take 30-60 minutes before breakfast'],
  },
};

// ═══════════════════════════════════════════════════════════════════
// 2. NEW DISEASE KNOWLEDGE BASE
// ═══════════════════════════════════════════════════════════════════

interface DiseaseInfo {
  definition: string;
  symptoms: string[];
  advice: string[];
  severity: 'low' | 'moderate' | 'high' | 'chronic';
}

const DISEASE_KB: Record<string, DiseaseInfo> = {
  'hypertension': {
    definition: 'Commonly known as high blood pressure, it is a condition where the force of the blood against your artery walls is high enough that it may eventually cause health problems.',
    symptoms: ['Often "silent" (no symptoms)', 'Headaches', 'Shortness of breath', 'Nosebleeds'],
    advice: ['Reduce salt intake', 'Maintain regular physical activity', 'Monitor blood pressure at home', 'Limit alcohol and caffeine'],
    severity: 'chronic',
  },
  'type 2 diabetes': {
    definition: 'A chronic condition that affects the way your body processes blood sugar (glucose).',
    symptoms: ['Increased thirst', 'Frequent urination', 'Hunger', 'Fatigue', 'Blurred vision'],
    advice: ['Control carbohydrate intake', 'Eat more fiber-rich foods', 'Daily exercise is critical', 'Regularly check foot health for any sores'],
    severity: 'chronic',
  },
  'gerd': {
    definition: 'Gastroesophageal Reflux Disease — a digestive disorder that occurs when acidic stomach juices or food and fluids back up from the stomach into the esophagus.',
    symptoms: ['Heartburn', 'Chest pain', 'Difficulty swallowing', 'Sensation of a lump in your throat'],
    advice: ['Eat smaller meals', 'Do not lie down for 3 hours after eating', 'Avoid "trigger" foods (spicy, citrus, chocolate)', 'Elevate the head of your bed'],
    severity: 'moderate',
  },
  'asthma': {
    definition: 'A condition in which your airways narrow and swell and may produce extra mucus, making breathing difficult.',
    symptoms: ['Shortness of breath', 'Chest tightness', 'Wheezing', 'Coughing attacks'],
    advice: ['Know your triggers (dust, pollen, smoke)', 'Always keep your rescue inhaler with you', 'Get an annual flu vaccine', 'Follow your long-term controller medication plan'],
    severity: 'chronic',
  },
  'upper respiratory tract infection': {
    definition: 'A contagious infection of the nose, throat, pharynx, or larynx. Most are viral (colds).',
    symptoms: ['Cough', 'Sore throat', 'Runny nose', 'Mild fever'],
    advice: ['Rest plenty', 'Stay hydrated with warm fluids', 'Saltwater gargles for sore throat', 'Hand-washing to prevent spread'],
    severity: 'low',
  },
  'hyperlipidemia': {
    definition: 'Commonly called high cholesterol, it means your blood has too many lipids (fats), such as cholesterol and triglycerides.',
    symptoms: ['No symptoms — usually found via blood tests'],
    advice: ['Limit saturated fats (red meat, dairy)', 'Increase fiber intake (oats, beans)', 'Regular cardio exercise', 'Quit smoking'],
    severity: 'chronic',
  },
};

// ═══════════════════════════════════════════════════════════════════
// 3. ENHANCED REASONING ENGINE
// ═══════════════════════════════════════════════════════════════════

type Intent =
  | 'side_effects'
  | 'drug_interaction'
  | 'dosage_query'
  | 'medication_info'
  | 'doctor_info'
  | 'timeline_query'
  | 'active_meds'
  | 'diagnosis_query'
  | 'disease_info'
  | 'remarks_query'
  | 'greeting'
  | 'unknown';

const INTENT_PATTERNS: { intent: Intent; patterns: RegExp[] }[] = [
  { intent: 'greeting', patterns: [/\b(hi|hello|hey|good morning|namaste)\b/i] },
  { intent: 'side_effects', patterns: [/side.?effect/i, /reaction/i, /harm(ful)?/i, /safe/i, /risk/i, /problem/i] },
  { intent: 'drug_interaction', patterns: [/interact/i, /mix/i, /together/i, /combine/i, /clash/i, /avoid/i] },
  { intent: 'dosage_query', patterns: [/dos(e|age)/i, /how (much|often|many)/i, /frequency/i, /when.*take/i] },
  { intent: 'medication_info', patterns: [/what is\b/i, /purpose of/i, /why.*(prescribed|given)/i, /tell me about/i] },
  { intent: 'active_meds', patterns: [/current/i, /active/i, /taking.*now/i, /still on/i] },
  { intent: 'doctor_info', patterns: [/doctor/i, /physician/i, /who.*prescribed/i, /hospital/i] },
  { intent: 'timeline_query', patterns: [/when/i, /date/i, /history/i, /start/i, /visit/i] },
  { intent: 'disease_info', patterns: [/tell me about.*(hypertension|diabetes|asthma|gerd|illness|condition)/i, /what is (my|this) (condition|disease)/i] },
  { intent: 'diagnosis_query', patterns: [/diagnos/i, /problem/i, /wrong with me/i, /illness/i] },
  { intent: 'remarks_query', patterns: [/allerg(y|ies)/i, /remark/i, /note/i, /special/i] },
];

function classifyIntent(text: string): Intent {
  for (const { intent, patterns } of INTENT_PATTERNS) {
    for (const pattern of patterns) { if (pattern.test(text)) return intent; }
  }
  return 'unknown';
}

function lookupDrug(name: string): DrugInfo | null {
  const lower = name.toLowerCase().replace(/\s+\d+.*/g, '').trim();
  for (const [key, info] of Object.entries(DRUG_KB)) { if (lower.includes(key) || key.includes(lower)) return info; }
  return null;
}

function lookupDisease(name: string): DiseaseInfo | null {
  const lower = name.toLowerCase().trim();
  for (const [key, info] of Object.entries(DISEASE_KB)) { if (lower.includes(key) || key.includes(lower)) return info; }
  return null;
}

function extractMedicineName(text: string, medicines: string[]): string | null {
  const lower = text.toLowerCase();
  for (const med of medicines) {
    const base = med.toLowerCase().replace(/\s+\d+.*/g, '').trim();
    if (lower.includes(base)) return med;
  }
  return null;
}

function extractDiseaseName(text: string, diagnoses: string[]): string | null {
  const lower = text.toLowerCase();
  for (const d of diagnoses) {
    const base = d.toLowerCase().trim();
    if (lower.includes(base)) return d;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 4. HANDLERS
// ═══════════════════════════════════════════════════════════════════

function handleDiseaseInfo(summary: PatientHealthSummary, question: string): string {
  const diagnoses = summary.diagnoses.map(d => d.diagnosis);
  const mentioned = extractDiseaseName(question, diagnoses) || extractDiseaseName(question, Object.keys(DISEASE_KB));

  if (mentioned) {
    const info = lookupDisease(mentioned);
    if (info) {
      return `**${mentioned.toUpperCase()}**\n\n` +
             `• **What is it?** ${info.definition}\n\n` +
             `• **Common Symptoms:** ${info.symptoms.join(', ')}\n\n` +
             `• **Management Advice:**\n${info.advice.map(a => `  - ${a}`).join('\n')}\n\n` +
             `> This information is educational. Always follow your specific doctor's instructions for your case.`;
    }
  }

  if (summary.diagnoses.length > 0) {
    const lines = ['**Your recorded conditions:**\n'];
    for (const d of summary.diagnoses) {
      const info = lookupDisease(d.diagnosis);
      lines.push(`• **${d.diagnosis}** ${info ? `— ${info.definition.slice(0, 80)}...` : ''}`);
    }
    return lines.join('\n') + '\n\nAsk me "Tell me about [Condition Name]" for more details.';
  }

  return "I don't see any specific diagnoses in your history yet to provide information on.";
}

function handleMedicationInfo(summary: PatientHealthSummary, question: string): string {
  const allMeds = [...summary.activeMedicines.map(m => m.name), ...summary.completedMedicines.map(m => m.name)];
  const mentioned = extractMedicineName(question, allMeds) || extractMedicineName(question, Object.keys(DRUG_KB));

  if (mentioned) {
    const info = lookupDrug(mentioned);
    if (info) {
      return `**${mentioned.toUpperCase()}**\n\n` +
             `• **Class:** ${info.class}\n` +
             `• **Used for:** ${info.commonUse}\n` +
             `• **Instructions:** ${info.instructions.join('; ')}\n` +
             `• **Side Effects:** ${info.sideEffects.slice(0, 3).join(', ')}...`;
    }
  }
  return "I have limited information on that specific medication. Please check with your doctor or pharmacist.";
}

// (Re-using some core logic from previous version but enhanced with new KB)
function handleSideEffects(summary: PatientHealthSummary, question: string): string {
  const allMeds = [...summary.activeMedicines.map(m => m.name), ...summary.completedMedicines.map(m => m.name)];
  const mentioned = extractMedicineName(question, allMeds);

  if (mentioned) {
    const info = lookupDrug(mentioned);
    if (info) {
      return `**Potential side effects of ${mentioned}:**\n\n${info.sideEffects.map(e => `• ${e}`).join('\n')}\n\n` +
             `**Key Warnings:**\n${info.warnings.map(w => `• ${w}`).join('\n')}`;
    }
  }
  return "I don't have detailed side-effect data for that drug. Always report any unusual symptoms to your doctor.";
}

// ═══════════════════════════════════════════════════════════════════
// 5. PUBLIC API
// ═══════════════════════════════════════════════════════════════════

export interface AIChatMessage { role: 'user' | 'model'; text: string; timestamp: number; }

export async function generateAISummary(summary: PatientHealthSummary, patientName?: string): Promise<string> {
  await new Promise(r => setTimeout(r, 800));
  const activeDiagnoses = summary.diagnoses.filter(d => d.status === 'active');
  
  return `**Condition Summary:** You have **${activeDiagnoses.length} active conditions** (${activeDiagnoses.map(d => d.diagnosis).join(', ')}). ` +
         (activeDiagnoses.some(d => lookupDisease(d.diagnosis)?.severity === 'chronic') ? `These require long-term management.` : '') + `\n\n` +
         `**Medication Status:** You are currently on **${summary.activeMedicines.length} medications**. ` +
         (summary.activeMedicines.length > 0 ? `The primary ones are **${summary.activeMedicines[0].name}** and **${summary.activeMedicines[1]?.name || 'others'}**.` : '');
}

export async function askFollowUp(summary: PatientHealthSummary, _chatHistory: AIChatMessage[], question: string, patientName?: string): Promise<string> {
  await new Promise(r => setTimeout(r, 500));
  const intent = classifyIntent(question);

  switch (intent) {
    case 'side_effects': return handleSideEffects(summary, question);
    case 'medication_info': return handleMedicationInfo(summary, question);
    case 'disease_info': return handleDiseaseInfo(summary, question);
    case 'active_meds': return `You are currently on: ${summary.activeMedicines.map(m => m.name).join(', ')}.`;
    case 'dosage_query': return "Check your prescription card above for exact timings, or ask me about a specific medicine.";
    case 'greeting': return `Hello! I'm your offline Health Assistant. How can I help with your records today?`;
    case 'diagnosis_query': return handleDiseaseInfo(summary, "diagnoses");
    default: return "I'm not exactly sure, but I can tell you about your **medications**, **diagnoses**, or **side effects**. Try: 'What is GERD?' or 'Tell me about Amoxicillin'.";
  }
}
