/**
 * src/lib/aiHealth.ts
 * ─────────────────────────────────────────────────────────────────
 * DPHePP Custom Medical AI Engine
 * 
 * 100% self-contained. No API keys, no external services.
 * 
 * Architecture:
 *   1. Drug Knowledge Base — built-in dictionary of common medications
 *   2. Intent Classifier   — detects what the patient is asking
 *   3. Answer Engine       — routes intents to specialized handlers
 *   4. Summary Generator   — builds a structured clinical summary
 * ─────────────────────────────────────────────────────────────────
 */

import type { PatientHealthSummary } from '@/lib/api';

// ═══════════════════════════════════════════════════════════════════
// 1. DRUG KNOWLEDGE BASE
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
    sideEffects: ['nausea', 'diarrhea', 'stomach upset', 'rash', 'headache'],
    interactions: ['warfarin', 'methotrexate', 'probenecid'],
    warnings: ['Inform your doctor of any penicillin allergy', 'Complete the full course even if feeling better'],
    instructions: ['Take with or without food', 'Complete the full prescribed course'],
  },
  'azithromycin': {
    class: 'Antibiotic (Macrolide)',
    commonUse: 'Chest infections, throat infections, skin infections',
    sideEffects: ['nausea', 'abdominal pain', 'diarrhea', 'vomiting'],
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
    instructions: ['Take 2 hours before or 6 hours after antacids', 'Drink plenty of water'],
  },

  // Pain & Fever
  'paracetamol': {
    class: 'Analgesic / Antipyretic',
    commonUse: 'Mild to moderate pain relief and fever reduction',
    sideEffects: ['rare at normal doses — liver damage possible with overdose'],
    interactions: ['alcohol', 'warfarin (high doses)'],
    warnings: ['Do not exceed the maximum dose of 4g per day (adults)', 'Avoid alcohol'],
    instructions: ['Take every 4-6 hours as needed', 'Do not take more than prescribed'],
  },
  'ibuprofen': {
    class: 'NSAID (Non-steroidal Anti-inflammatory Drug)',
    commonUse: 'Pain, inflammation, fever',
    sideEffects: ['stomach upset', 'heartburn', 'nausea', 'dizziness'],
    interactions: ['aspirin', 'blood thinners', 'antihypertensives'],
    warnings: ['Avoid if you have stomach ulcers or kidney disease', 'Take with food'],
    instructions: ['Always take with food or milk', 'Do not take on an empty stomach'],
  },

  // Antihistamines
  'cetirizine': {
    class: 'Antihistamine (Non-sedating)',
    commonUse: 'Allergic rhinitis, urticaria (hives), hay fever',
    sideEffects: ['mild drowsiness', 'dry mouth', 'headache'],
    interactions: ['alcohol', 'sedatives (can increase drowsiness)'],
    warnings: ['May cause mild drowsiness in some people'],
    instructions: ['Can be taken with or without food', 'Usually taken once daily at night'],
  },
  'loratadine': {
    class: 'Antihistamine (Non-sedating)',
    commonUse: 'Allergies, hay fever, hives',
    sideEffects: ['headache', 'dry mouth', 'fatigue'],
    interactions: ['alcohol'],
    warnings: ['Generally does not cause drowsiness'],
    instructions: ['Take once daily at a consistent time'],
  },
  'montelukast': {
    class: 'Leukotriene Receptor Antagonist',
    commonUse: 'Allergic rhinitis, asthma prevention',
    sideEffects: ['headache', 'stomach pain', 'mood changes (rare)'],
    interactions: ['rifampicin', 'phenobarbital'],
    warnings: ['Report any mood changes or sleep disturbances to your doctor'],
    instructions: ['Take in the evening', 'Not a rescue inhaler — do not use for sudden attacks'],
  },

  // Vitamins & Supplements
  'cholecalciferol': {
    class: 'Vitamin D3 Supplement',
    commonUse: 'Vitamin D deficiency, bone health',
    sideEffects: ['nausea (rare at normal doses)', 'loss of appetite with overdose'],
    interactions: ['thiazide diuretics', 'digoxin'],
    warnings: ['Do not take more than prescribed — excess Vitamin D can be toxic'],
    instructions: ['Take with fatty food or milk for better absorption', 'Take on a fixed day each week if prescribed weekly'],
  },
  'calcium carbonate': {
    class: 'Calcium Supplement / Antacid',
    commonUse: 'Calcium deficiency, osteoporosis prevention, heartburn',
    sideEffects: ['constipation', 'bloating', 'gas'],
    interactions: ['iron supplements', 'tetracycline antibiotics', 'levothyroxine'],
    warnings: ['Take separately from iron or thyroid medications by at least 2 hours'],
    instructions: ['Take with meals for best absorption', 'Drink plenty of water'],
  },

  // Respiratory
  'fluticasone': {
    class: 'Corticosteroid (Inhaled / Nasal)',
    commonUse: 'Asthma, allergic rhinitis',
    sideEffects: ['nasal irritation', 'dry nose', 'headache', 'mild sore throat'],
    interactions: ['ketoconazole', 'ritonavir'],
    warnings: ['Not for immediate relief of symptoms', 'Rinse mouth after inhaler use to prevent thrush'],
    instructions: ['Use at the same time each day', 'Do not stop suddenly — taper if stopping'],
  },
  'salbutamol': {
    class: 'Bronchodilator (Short-acting Beta-2 Agonist)',
    commonUse: 'Relief of acute asthma and bronchospasm',
    sideEffects: ['tremor', 'rapid heartbeat', 'nervousness', 'headache'],
    interactions: ['beta-blockers', 'MAOIs'],
    warnings: ['Seek emergency help if symptoms do not improve after use'],
    instructions: ['Use only when needed (rescue use)', 'Shake inhaler before each use'],
  },

  // Gastrointestinal
  'omeprazole': {
    class: 'Proton Pump Inhibitor (PPI)',
    commonUse: 'Acid reflux, peptic ulcers, GERD',
    sideEffects: ['headache', 'diarrhea', 'nausea', 'stomach pain'],
    interactions: ['clopidogrel', 'methotrexate', 'iron supplements'],
    warnings: ['Long-term use may reduce magnesium and B12 absorption'],
    instructions: ['Take 30 minutes before a meal', 'Swallow whole — do not crush'],
  },

  // Cardiovascular
  'amlodipine': {
    class: 'Calcium Channel Blocker',
    commonUse: 'High blood pressure, angina',
    sideEffects: ['ankle swelling', 'flushing', 'headache', 'dizziness'],
    interactions: ['simvastatin (high doses)', 'grapefruit juice'],
    warnings: ['Do not stop suddenly without doctor advice', 'Avoid grapefruit juice'],
    instructions: ['Take at the same time each day', 'Can be taken with or without food'],
  },
  'metformin': {
    class: 'Biguanide (Antidiabetic)',
    commonUse: 'Type 2 diabetes management',
    sideEffects: ['nausea', 'diarrhea', 'stomach upset (especially when starting)'],
    interactions: ['alcohol', 'iodinated contrast dyes'],
    warnings: ['Monitor kidney function regularly', 'Inform your radiologist before any scans with contrast dye'],
    instructions: ['Take with meals to reduce stomach upset', 'Do not crush extended-release tablets'],
  },
};

// Fuzzy match a medicine name against the knowledge base
function lookupDrug(name: string): DrugInfo | null {
  const lower = name.toLowerCase().replace(/\s+\d+.*/g, '').trim(); // strip dosage
  for (const [key, info] of Object.entries(DRUG_KB)) {
    if (lower.includes(key) || key.includes(lower)) return info;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 2. INTENT CLASSIFIER
// ═══════════════════════════════════════════════════════════════════

type Intent =
  | 'side_effects'
  | 'drug_interaction'
  | 'dosage_query'
  | 'medication_info'
  | 'doctor_info'
  | 'timeline_query'
  | 'active_meds'
  | 'completed_meds'
  | 'diagnosis_query'
  | 'general_summary'
  | 'remarks_query'
  | 'greeting'
  | 'unknown';

const INTENT_PATTERNS: { intent: Intent; patterns: RegExp[] }[] = [
  {
    intent: 'greeting',
    patterns: [/\b(hi|hello|hey|good morning|good evening|namaste)\b/i],
  },
  {
    intent: 'side_effects',
    patterns: [
      /side.?effect/i,
      /adverse/i,
      /reaction/i,
      /danger(ous)?/i,
      /harm(ful)?/i,
      /safe to take/i,
      /risk(s)? of/i,
      /what to watch/i,
    ],
  },
  {
    intent: 'drug_interaction',
    patterns: [
      /interact/i,
      /mix(ing)?/i,
      /together/i,
      /combine/i,
      /clash/i,
      /avoid.*with/i,
      /can i take.*with/i,
    ],
  },
  {
    intent: 'dosage_query',
    patterns: [
      /dosage/i,
      /dose/i,
      /how (much|many|often)/i,
      /frequency/i,
      /times (a|per) day/i,
      /when (should|to) (i|take)/i,
      /how (do i|to) take/i,
    ],
  },
  {
    intent: 'medication_info',
    patterns: [
      /what is\b/i,
      /what.*medicine/i,
      /what.*drug/i,
      /tell me about/i,
      /used for/i,
      /purpose of/i,
      /why.*(prescribed|given)/i,
    ],
  },
  {
    intent: 'active_meds',
    patterns: [
      /current(ly)?.*med/i,
      /active.*med/i,
      /taking.*now/i,
      /still on/i,
      /ongoing/i,
      /which.*medicine.*taking/i,
    ],
  },
  {
    intent: 'completed_meds',
    patterns: [
      /complet(ed|e)/i,
      /finish(ed)?/i,
      /past.*med/i,
      /already.*taken/i,
      /previous.*treatment/i,
    ],
  },
  {
    intent: 'doctor_info',
    patterns: [
      /doctor/i,
      /physician/i,
      /specialist/i,
      /treating/i,
      /who.*prescribed/i,
      /hospital/i,
      /clinic/i,
    ],
  },
  {
    intent: 'timeline_query',
    patterns: [
      /when/i,
      /first.*visit/i,
      /last.*visit/i,
      /how long/i,
      /start(ed)?/i,
      /history/i,
      /date/i,
    ],
  },
  {
    intent: 'diagnosis_query',
    patterns: [
      /diagnos/i,
      /condition/i,
      /illness/i,
      /disease/i,
      /what.*wrong/i,
      /problem/i,
    ],
  },
  {
    intent: 'remarks_query',
    patterns: [
      /allerg(y|ies|ic)/i,
      /remark(s)?/i,
      /note(s)?/i,
      /special/i,
    ],
  },
  {
    intent: 'general_summary',
    patterns: [
      /summary/i,
      /overview/i,
      /health/i,
      /status/i,
      /how am i/i,
      /overall/i,
      /everything/i,
      /tell me.*about/i,
    ],
  },
];

function classifyIntent(text: string): Intent {
  for (const { intent, patterns } of INTENT_PATTERNS) {
    for (const pattern of patterns) {
      if (pattern.test(text)) return intent;
    }
  }
  return 'unknown';
}

// Extract a mentioned medicine name from text
function extractMedicineName(text: string, medicines: string[]): string | null {
  const lower = text.toLowerCase();
  for (const med of medicines) {
    const base = med.toLowerCase().replace(/\s+\d+.*/g, '').trim();
    if (lower.includes(base)) return med;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// 3. ANSWER ENGINE
// ═══════════════════════════════════════════════════════════════════

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function handleSideEffects(
  summary: PatientHealthSummary,
  question: string
): string {
  const allMeds = [
    ...summary.activeMedicines.map((m) => m.name),
    ...summary.completedMedicines.map((m) => m.name),
  ];

  const mentioned = extractMedicineName(question, allMeds);

  if (mentioned) {
    const info = lookupDrug(mentioned);
    if (info) {
      const effects = info.sideEffects.join(', ');
      return `**Side effects of ${mentioned}:**\n\n${info.sideEffects.map(e => `• ${e}`).join('\n')}\n\n**Warnings:** ${info.warnings.join('; ')}\n\n> Remember: Not everyone experiences side effects. If any symptom concerns you, consult your doctor.`;
    }
    return `I don\'t have detailed side-effect data for **${mentioned}** in my knowledge base.\n\nPlease ask your prescribing doctor or pharmacist, or check the medication leaflet that comes with it.`;
  }

  // General — list side effects for all active meds
  if (summary.activeMedicines.length === 0) {
    return 'You have no active medications currently prescribed, so there are no side effects to report at this time.';
  }

  const lines: string[] = ['Here are potential side effects for your **current medications**:\n'];
  for (const med of summary.activeMedicines) {
    const info = lookupDrug(med.name);
    if (info) {
      lines.push(`**${med.name}** (${info.class})`);
      lines.push(info.sideEffects.map((e) => `  • ${e}`).join('\n'));
    }
  }
  lines.push('\n> This is general information. Always discuss side effects with your doctor.');
  return lines.join('\n');
}

function handleDrugInteractions(
  summary: PatientHealthSummary,
  question: string
): string {
  const allMeds = [
    ...summary.activeMedicines.map((m) => m.name),
    ...summary.completedMedicines.map((m) => m.name),
  ];

  const mentioned = extractMedicineName(question, allMeds);

  if (mentioned) {
    const info = lookupDrug(mentioned);
    if (info && info.interactions.length > 0) {
      return `**Known interactions for ${mentioned}:**\n\n${info.interactions.map((i) => `• May interact with **${i}**`).join('\n')}\n\n> Always tell your doctor and pharmacist about ALL medications, supplements, and herbal products you are taking.`;
    }
    return `I don\'t have specific interaction data for **${mentioned}**. Please consult your pharmacist or doctor before combining medications.`;
  }

  // General interactions for all active meds
  if (summary.activeMedicines.length === 0) {
    return 'You have no active medications, so drug interaction concerns are minimal right now.';
  }

  const lines: string[] = ['**Potential interactions to be aware of:**\n'];
  let found = false;
  for (const med of summary.activeMedicines) {
    const info = lookupDrug(med.name);
    if (info && info.interactions.length > 0) {
      found = true;
      lines.push(`**${med.name}** — avoid: ${info.interactions.join(', ')}`);
    }
  }
  if (!found) {
    lines.push('No major interactions found in my database for your current medications, but always verify with your pharmacist.');
  }
  lines.push('\n> This is not a complete list. Any new medication should be discussed with your doctor.');
  return lines.join('\n');
}

function handleDosageQuery(
  summary: PatientHealthSummary,
  question: string
): string {
  const allMeds = summary.activeMedicines;
  const mentioned = extractMedicineName(question, allMeds.map((m) => m.name));

  if (mentioned) {
    const med = allMeds.find((m) => m.name === mentioned);
    if (med) {
      const info = lookupDrug(med.name);
      const instructions = info ? info.instructions.map((i) => `• ${i}`).join('\n') : '';
      return `**Dosage for ${med.name}:**\n\n• **Dose:** ${med.dosage}\n• **Frequency:** ${med.frequency}\n• **Prescribed by:** ${med.doctor}\n\n${instructions ? `**Instructions:**\n${instructions}` : ''}\n\n> Follow your doctor's prescribed dosage exactly. Do not adjust it without consulting them.`;
    }
  }

  if (allMeds.length === 0) {
    return 'You have no active medications with dosage instructions currently.';
  }

  const lines = ['**Your current medication dosages:**\n'];
  for (const med of allMeds) {
    lines.push(`**${med.name}**`);
    lines.push(`  • Dose: ${med.dosage}`);
    lines.push(`  • Frequency: ${med.frequency}`);
  }
  return lines.join('\n');
}

function handleMedicationInfo(
  summary: PatientHealthSummary,
  question: string
): string {
  const allMeds = [
    ...summary.activeMedicines.map((m) => m.name),
    ...summary.completedMedicines.map((m) => m.name),
  ];
  const mentioned = extractMedicineName(question, allMeds);

  if (mentioned) {
    const info = lookupDrug(mentioned);
    if (info) {
      return (
        `**${mentioned}**\n\n` +
        `• **Type:** ${info.class}\n` +
        `• **Used for:** ${info.commonUse}\n` +
        `• **Key instructions:** ${info.instructions.join('; ')}\n` +
        `• **Watch for:** ${info.sideEffects.slice(0, 3).join(', ')}`
      );
    }
    return `**${mentioned}** is in your prescription record, but I don\'t have detailed information about this specific drug in my database. Please ask your doctor or pharmacist for more information.`;
  }

  return handleGeneralSummary(summary);
}

function handleDoctorInfo(summary: PatientHealthSummary): string {
  if (summary.treatingDoctors.length === 0) {
    return 'No treating doctors are recorded in your health history yet.';
  }
  const lines = ['**Your treating doctor(s):**\n'];
  for (const doc of summary.treatingDoctors) {
    lines.push(`**${doc.name}**`);
    lines.push(`  • Hospital/Clinic: ${doc.hospital}`);
    lines.push(`  • Prescriptions issued: ${doc.prescriptionCount}`);
    lines.push(`  • Last visit: ${formatDate(doc.lastVisit)}`);
  }
  return lines.join('\n');
}

function handleTimelineQuery(summary: PatientHealthSummary): string {
  if (!summary.firstVisit || !summary.lastVisit) {
    return 'No visit history found in your records yet.';
  }
  const first = formatDate(summary.firstVisit);
  const last = formatDate(summary.lastVisit);
  const days = Math.round(
    (new Date(summary.lastVisit).getTime() - new Date(summary.firstVisit).getTime()) / 86400000
  );
  return (
    `**Your medical timeline:**\n\n` +
    `• **First recorded visit:** ${first}\n` +
    `• **Most recent visit:** ${last}\n` +
    `• **Total treatment duration:** ${days > 0 ? `${days} days` : 'Same day'}\n` +
    `• **Total prescriptions:** ${summary.totalPrescriptions}`
  );
}

function handleActiveMeds(summary: PatientHealthSummary): string {
  if (summary.activeMedicines.length === 0) {
    return 'You have **no active medications** at this time. All past prescriptions have been completed.';
  }
  const lines = [`You are currently on **${summary.activeMedicines.length} active medication(s)**:\n`];
  for (const med of summary.activeMedicines) {
    lines.push(`**${med.name}**`);
    lines.push(`  • ${med.dosage} — ${med.frequency}`);
    lines.push(`  • Prescribed by ${med.doctor} on ${formatDate(med.prescribedOn)}`);
  }
  return lines.join('\n');
}

function handleCompletedMeds(summary: PatientHealthSummary): string {
  if (summary.completedMedicines.length === 0) {
    return 'No completed medications in your history yet.';
  }
  const lines = [`You have completed **${summary.completedMedicines.length} past medication(s)**:\n`];
  for (const med of summary.completedMedicines) {
    lines.push(`• **${med.name}** (${med.dosage}, ${med.duration}) — prescribed by ${med.doctor}`);
  }
  return lines.join('\n');
}

function handleDiagnosisQuery(summary: PatientHealthSummary): string {
  if (summary.diagnoses.length === 0) {
    return 'No diagnoses are recorded in your health history yet.';
  }
  const lines = ['**Your diagnosis history:**\n'];
  for (const d of summary.diagnoses) {
    lines.push(`• **${d.diagnosis}** — diagnosed by ${d.doctor} on ${formatDate(d.date)} [${d.status}]`);
  }
  return lines.join('\n');
}

function handleGeneralSummary(summary: PatientHealthSummary): string {
  if (summary.totalPrescriptions === 0) {
    return 'Your health record is currently empty. Once your doctor issues prescriptions through DPHePP, I\'ll be able to provide you with a full health summary here.';
  }

  const activeDiagnoses = summary.diagnoses.filter((d) => d.status === 'active');
  const uniqueDiagnoses = [...new Set(summary.diagnoses.map((d) => d.diagnosis))];

  return (
    `**📋 Your Health Summary**\n\n` +
    `Hello! Here is an overview of your health records in the DPHePP portal:\n\n` +
    `**Overall Status**\n` +
    `• Total prescriptions on record: **${summary.totalPrescriptions}**\n` +
    `• Total medicines prescribed: **${summary.totalMedicines}**\n` +
    (summary.firstVisit ? `• Treatment started: **${formatDate(summary.firstVisit)}**\n` : '') +
    `\n**Diagnosed Conditions**\n` +
    (uniqueDiagnoses.length > 0
      ? uniqueDiagnoses.map((d) => `• ${d}`).join('\n')
      : '• No diagnoses recorded') +
    `\n\n**Current Medications (${summary.activeMedicines.length} active)**\n` +
    (summary.activeMedicines.length > 0
      ? summary.activeMedicines.map((m) => `• **${m.name}** — ${m.dosage}, ${m.frequency}`).join('\n')
      : '• No active medications') +
    (activeDiagnoses.length > 0
      ? `\n\n> ⚠️ You have **${activeDiagnoses.length}** active condition(s). Please follow your doctor's advice and complete any prescribed medication courses.`
      : '\n\n> ✅ All previous treatments appear to be completed. Maintain regular check-ups with your doctor.') +
    `\n\n💬 You can ask me questions like:\n• *"What are the side effects of Amoxicillin?"*\n• *"Are any of my medicines interacting?"*\n• *"Do I have any allergies listed?"*`
  );
}

function handleRemarksQuery(summary: PatientHealthSummary): string {
  const allRemarks: string[] = [];
  for (const doc of summary.treatingDoctors) {
    if (doc.remarks && doc.remarks.length > 0) {
      allRemarks.push(...doc.remarks);
    }
  }
  
  const uniqueRemarks = Array.from(new Set(allRemarks)).filter(Boolean);

  if (uniqueRemarks.length === 0) {
    return 'There are no special remarks, notes, or allergies listed in your health records.';
  }

  const lines = ['**Remarks and Allergies from your Doctors:**\n'];
  for (const r of uniqueRemarks) {
    lines.push(`• ${r}`);
  }
  lines.push('\n> Note: Always verify your allergies with your healthcare provider before starting new treatments.');
  return lines.join('\n');
}

function handleGreeting(patientName?: string): string {
  const name = patientName ? `, **${patientName}**` : '';
  return `Hello${name}! 👋 I\'m your **DPHePP Health Assistant**.\n\nI can help you understand your health records. Try asking me:\n• *"What are my current medications?"*\n• *"What side effects should I watch for?"*\n• *"When was my first visit?"*\n• *"Tell me about my diagnoses"*\n\nI work entirely from your health records — no internet connection needed!`;
}

function handleUnknown(): string {
  return (
    'I\'m not sure I understood that question. Here are things I can help with:\n\n' +
    '• **Medications** — current, completed, dosages\n' +
    '• **Side effects** — for any of your prescribed drugs\n' +
    '• **Drug interactions** — potential conflicts\n' +
    '• **Diagnoses** — your medical history\n' +
    '• **Doctors** — your treating physicians\n' +
    '• **Allergies & Remarks** — special notes from your doctors\n' +
    '• **Timeline** — when treatments started/ended\n\n' +
    'For medical decisions, always consult your doctor directly.'
  );
}

// ═══════════════════════════════════════════════════════════════════
// 4. PUBLIC API
// ═══════════════════════════════════════════════════════════════════

export interface AIChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

/**
 * Generates the initial AI health summary for the patient.
 * Replaces the old Gemini-powered generateAISummary().
 */
export async function generateAISummary(
  summary: PatientHealthSummary,
  patientName?: string
): Promise<string> {
  // Small artificial delay to feel like the AI is "thinking"
  await new Promise((r) => setTimeout(r, 600));
  return handleGeneralSummary(summary) +
    (patientName ? `\n\n> *Health summary generated for ${patientName} — powered by DPHePP AI (offline)*` : '');
}

/**
 * Answers a follow-up question from the patient.
 * Replaces the old Gemini-powered askFollowUp().
 */
export async function askFollowUp(
  summary: PatientHealthSummary,
  _chatHistory: AIChatMessage[],
  question: string,
  patientName?: string
): Promise<string> {
  // Simulate processing time
  await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));

  const intent = classifyIntent(question);

  switch (intent) {
    case 'greeting':
      return handleGreeting(patientName);
    case 'side_effects':
      return handleSideEffects(summary, question);
    case 'drug_interaction':
      return handleDrugInteractions(summary, question);
    case 'dosage_query':
      return handleDosageQuery(summary, question);
    case 'medication_info':
      return handleMedicationInfo(summary, question);
    case 'active_meds':
      return handleActiveMeds(summary);
    case 'completed_meds':
      return handleCompletedMeds(summary);
    case 'doctor_info':
      return handleDoctorInfo(summary);
    case 'timeline_query':
      return handleTimelineQuery(summary);
    case 'diagnosis_query':
      return handleDiagnosisQuery(summary);
    case 'remarks_query':
      return handleRemarksQuery(summary);
    case 'general_summary':
      return handleGeneralSummary(summary);
    default:
      return handleUnknown();
  }
}

// ── Compatibility stubs (Gemini key functions — now no-ops) ────────

/** @deprecated No longer needed — custom AI requires no API key */
export function getGeminiKey(): string | null { return null; }
/** @deprecated No longer needed */
export function setGeminiKey(_key: string): void { }
/** @deprecated No longer needed */
export function clearGeminiKey(): void { }
