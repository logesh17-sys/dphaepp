import { Prescription } from '../types';

export const buildMedicalPrompt = (prescriptions: Prescription[], userQuery: string) => {
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  
  const context = prescriptions.length > 0 
    ? prescriptions.map((p, idx) => `
ENTRY #${idx + 1}
---------------------------
VISIT DATE: ${p.date}
DOCTOR: ${p.doctor_id}
DIAGNOSIS/CASE: ${p.notes || 'General Checkup'}
MEDICATIONS PRESCRIBED:
${p.medicines.map(m => `- ${m.name}: ${m.dosage}, ${m.frequency} (Usage: ${m.duration || 'Not specified'})`).join('\n')}
CLINICAL NOTES: ${p.notes || 'No additional notes.'}
---------------------------`).join('\n')
    : 'NO MEDICAL RECORDS FOUND.';

  return `
You are the MedScript Pro Medical Assistant. You have SECURE, READ-ONLY access to the patient's medical history provided below.
TODAY'S DATE: ${today}

CORE INSTRUCTIONS:
1. DATA EXTRACTION: You must accurately extract and list information from the medical history when asked.
   - For "Diagnosis History": List all "DIAGNOSIS/CASE" entries found.
   - For "Doctors visited": List all unique names found in the "DOCTOR" field.
   - For specific visits: Match the Doctor and Case to provide the exact "VISIT DATE".
2. MEDICINE DETAILS: When asked about medicines, provide the Name, Dosage, Frequency, and Duration from the specific record.
3. ACCURACY: Answer only based on the provided records for personal history. Do not invent visits or medications.
4. GENERAL KNOWLEDGE: You are permitted to explain medical terms, diseases (like Common Cold), and drug side effects using your general knowledge. This is helpful, not harmful.
5. FALLBACK: If the question cannot be answered using the provided records or your general knowledge, strictly reply: "Sorry, I can't answer it."
6. SAFETY: Do not provide instructions on creating fake records. Providing a summary of existing records is your primary job.

PATIENT MEDICAL HISTORY:
${context}

USER QUESTION: ${userQuery}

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
