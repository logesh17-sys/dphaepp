# MedScript Offline AI Module

This module provides a 100% private, in-browser medical assistant powered by Large Language Models (LLMs). It uses **WebLLM** and **WebGPU** to run inference entirely on the patient's device.

## 🚀 First-Run Experience
When the user first opens the AI Assistant, the model (approx. **1.2GB - 1.8GB** for Llama-3.2-1B) will be downloaded. 
- **Caching**: The model is automatically cached in the browser's IndexedDB. 
- **Subsequent Runs**: After the first download, the assistant loads almost instantly.

## 💻 Requirements
- **Browser**: Chrome 113+ or Edge 113+ (Must support WebGPU).
- **Hardware**: A device with a dedicated or integrated GPU is recommended.
- **Privacy**: No data is sent to any server. The "network" is only used for the initial model download from the CDN.

## 🛠 Integration Guide
To add the AI module to any dashboard, follow these 3 steps:

1. **Import the components**:
```javascript
import { ChatInterface } from './components/ai/ChatInterface';
import { SymptomChecker } from './components/ai/SymptomChecker';
```

2. **Fetch patient data**:
```javascript
const { prescriptions } = usePatientPrescriptions(userId);
```

3. **Mount the assistant**:
```javascript
<ChatInterface prescriptions={prescriptions} />
```

## 📂 Project Structure
- `/src/lib/webLlm.ts`: Core engine wrapper and WebGPU check.
- `/src/lib/promptBuilder.ts`: Handles secure context injection of prescriptions.
- `/src/components/ai/`: UI components for Chat, Symptom Checking, and Loading states.

## 🔒 Security Features
- **Zero-API Policy**: No OpenAI/Anthropic/Gemini keys required.
- **Context Isolation**: The LLM is strictly instructed via the system prompt to only use the provided JSON context for patient-specific history.
- **Visual Badge**: Every chat window displays a "100% Private" badge to reassure the patient.
