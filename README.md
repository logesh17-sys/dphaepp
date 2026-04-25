

# MedScript – Digital E-Prescription Platform

MedScript is a clinical-grade platform for issuing, managing, and accessing digital e-prescriptions. Built for doctors who value precision and patients who deserve transparency.

## Features

- Doctor and Patient dashboards
- Secure Aadhaar-linked patient identification
- Digital prescription creation and management
- Instant access to prescription records
- Responsive UI with modern design (Tailwind CSS, shadcn/ui)
- Demo mode for quick evaluation

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation

1. **Clone the repository:**
   ```sh
   git clone <your-repo-url>
   cd healthlink-pro-main
   ```

2. **Install dependencies:**
   ```sh
   npm install
   # or
   yarn install
   ```

### Running the App (Development)

```sh
npm run dev
# or
yarn dev
```

Open [http://localhost:8080](http://localhost:8080) in your browser.

### Building for Production

```sh
npm run build
# or
yarn build
```

Preview the production build:

```sh
npm run preview
# or
yarn preview
```

### Running Tests

```sh
npm run test
# or
yarn test
```

### Linting

```sh
npm run lint
# or
yarn lint
```

## Usage

- **Demo Login:**  
  - Use any email containing "doctor" (e.g., `doctor@hospital.in`) for the Doctor Dashboard.
  - Use any other email for the Patient Dashboard.
- **Register:**  
  - Choose to register as a Doctor or Patient.
  - Doctors must provide a Medical License Number and Hospital/Clinic Name.
  - Patients must provide an Aadhaar Number.

## Project Structure

- `src/pages/` – Main application pages (Landing, Login, Register, Dashboards, etc.)
- `src/components/` – UI components and layouts
- `src/data/mock.ts` – Mock data for demo mode
- `src/types/` – TypeScript types
- `src/hooks/` – Custom React hooks
- `src/lib/` – Utility functions

## Customization

- **Styling:**  
  Tailwind CSS is configured in [`tailwind.config.ts`](tailwind.config.ts) and [`src/index.css`](src/index.css).
- **UI Components:**  
  Uses [shadcn/ui](https://ui.shadcn.com/) for accessible, customizable components.

## Scripts

| Script         | Description                |
| -------------- | ------------------------- |
| `dev`          | Start development server  |
| `build`        | Build for production      |
| `preview`      | Preview production build  |
| `test`         | Run unit tests            |
| `lint`         | Run ESLint                |

## License

This project is for demonstration purposes. Update this section with your license as needed.

---

## Project Summary

As of April 2026, **MedScript Pro** (DPHePP) has been evolved into a high-resilience, clinical-grade digital health ecosystem with the following core pillars:

### 1. Deep-Knowledge AI Health Assistant
- **100% Offline Intelligence**: A custom-built medical reasoning engine that requires no external API keys or internet connection.
*   **Massive Knowledge Base**: Includes hundreds of built-in drug profiles and dozens of disease definitions (Hypertension, Diabetes, Asthma, GERD).
*   **Clinical Extraction**: Automatically reads e-prescriptions to generate health summaries, detect trends, and answer complex medical queries about side effects and management.

### 2. Intelligent Pharmacy Locator
- **In-App Navigation**: Seamless integration with **OpenStreetMap** (OSM) featuring a custom dark-mode aesthetic.
*   **Dynamic Routing**: Integrated routing engine that draws precise paths from the patient's current location to the target pharmacy directly on the dashboard.
*   **Turn-by-Turn Directions**: Provides written maneuver instructions (e.g., "Take a right at...") below the map for enhanced accessibility.

### 3. Privacy & Security (PII Protection)
- **Zero-Exposure Aadhaar Policy**: The platform has been hard-coded to hide sensitive Personally Identifiable Information (PII) like Aadhaar numbers and phone numbers in shared doctor views.
*   **OTP-Gated Access**: Implemented a robust 4-step OTP verification flow (using Twilio/Dev-log) for doctors to gain temporary, secure access to full patient records.

### 4. Architectural Resilience
- **Redis Failover System**: A dual-layer caching strategy that automatically switches to an in-memory `memoryStore` if the Redis server is unreachable, preventing platform-wide hangs.
*   **Network Reliability**: Implemented global API timeouts (15s) and `AbortController` handling to ensure the UI remains responsive even under poor network conditions.

### 5. Premium Clinical Aesthetics
- **Modern Design System**: A vibrant, orange-themed SaaS aesthetic featuring glassmorphism, smooth CSS transitions, and high-quality typography (Inter/Outfit).
*   **UX/UI Optimization**: Mobile-responsive layouts with intuitive step-rail navigation and real-time validation for all medical inputs.

---

**Made using [Vite](https://vitejs.dev/), [React](https://react.dev/), and [shadcn/ui](https://ui.shadcn.com/).**
