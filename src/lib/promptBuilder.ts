import { Prescription } from '../types';

export const buildMedicalPrompt = (prescriptions: Prescription[], userQuery: string) => {
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  
  const dataset = prescriptions.map((p, idx) => {
    const meds = p.medicines.map(m => `${m.name} (${m.dosage}, ${m.frequency})`).join(', ');
    const formattedDate = new Date(p.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return `RECORD #${idx + 1}:
- DISEASE NAME: ${p.diagnosis || 'General Checkup'}
- DOCTOR: ${p.doctorName || 'Unknown'}
- DATE: ${formattedDate}
- MEDICATIONS: ${meds || 'None'}
- REMARKS: ${p.remarks || 'N/A'}`;
  }).join('\n\n');

  return `You are a "Personal Medical History Assistant." Your sole purpose is to answer questions based strictly on the provided medical records.
TODAY'S DATE: ${today}

STRICT RULES:
1. Use ONLY the [MEDICAL RECORDS] below.
2. If the answer is not in the records, strictly reply: "I can't answer to this question."
3. Formatting: Use a friendly, bulleted list.

[MEDICAL RECORDS]
${dataset || 'NO RECORDS FOUND.'}

User Question: ${userQuery}

ASSISTANT RESPONSE:`;
};

export const buildSymptomPrompt = (symptoms: string[], history: Prescription[]) => {
  const context = history.length > 0 
    ? history.map(p => `Past Case: ${p.notes} (Meds: ${p.medicines.map(m => m.name).join(', ')})`).join('\n')
    : 'No prior medical context available.';

  return `
You are the MedScript Pro Symptom Analysis Assistant. You are provided with a list of symptoms and the patient's medical context.

SYMPTOMS:
${symptoms.join(', ')}

PATIENT MEDICAL CONTEXT:
${context}

INSTRUCTIONS:
1. Provide a ranked list of potential conditions based on the symptoms.
2. If any past case in the "PATIENT MEDICAL CONTEXT" matches these symptoms, highlight it.
3. For each condition, provide a brief reasoning.
4. MANDATORY DISCLAIMER: "This is not a medical diagnosis. Please consult a licensed physician."
5. FALLBACK: If you cannot determine any likely conditions, strictly reply: "Sorry, I can't answer it."

FORMAT:
1. [Condition Name] - [Reasoning]
...
[Disclaimer]

ASSISTANT ANALYSIS:`;
};
