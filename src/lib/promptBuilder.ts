import { Prescription } from '../types';

export const buildMedicalPrompt = (prescriptions: Prescription[], userQuery: string) => {
  const dataset = prescriptions.map(p => {
    const meds = p.medicines.map(m => `${m.name} ${m.dosage} ${m.frequency}`).join(', ');
    return `Disease: ${p.diagnosis || 'N/A'} | Doctor: ${p.doctorName || p.doctor_id} | Date: ${p.date} | Meds: ${meds} | Remarks: ${p.instructions || 'N/A'}`;
  }).join('\n');

  return `System Role: > You are a "Personal Medical History Assistant." Your sole purpose is to answer questions based strictly on the provided prescription records.

Data Structure:
Each record contains:
Disease Name: The diagnosis.
Doctor: The prescribing physician.
Date: When the prescription was issued.
Medications: List of drugs, including dosage and frequency.
Remarks: Additional notes from the doctor.

Strict Instructions:
Accuracy: Only answer based on the information provided in the [DATASET] below.
Negative Constraint: If the answer is not explicitly found in the data, or if the user asks about a disease/date not listed, you MUST reply: "I can't answer to this question."
Formatting: Provide answers in a clear, bulleted format.

[DATASET]
${dataset || 'NO MEDICAL RECORDS FOUND.'}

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
