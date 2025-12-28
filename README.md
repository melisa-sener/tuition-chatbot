# Tuition AI Agent

This repository contains an AI-powered tuition management agent developed for the **SE4458 AI Agent** assignment.

The project demonstrates how a Large Language Model (LLM) can be used to understand user intent from natural language and interact with an existing backend system through an API-based architecture.

---

## Related Links

- **Midterm Backend API (Azure App Service):**  
  https://tuition-payment-api-ffcxa5dsbac0azf5.swedencentral-01.azurewebsites.net

- **Swagger Documentation:**  
  https://tuition-payment-api-ffcxa5dsbac0azf5.swedencentral-01.azurewebsites.net/swagger

---

## Project Description

The Tuition AI Agent provides a chat-based interface that allows users to:

- Query tuition and balance information for a student
- Pay tuition for a specific term
- Retrieve unpaid tuition lists (admin-only)

Users interact with the system using natural language. The AI agent extracts the user’s intent and parameters (such as student number, term, and amount) and then calls the appropriate backend API endpoints developed in the midterm project.

---

## System Design

### Architecture Overview

User (Chat UI)
↓
AI Agent (LLM-based Intent Extraction)
↓
API Gateway / Backend (Midterm Project - Azure)
↓
Tuition Payment APIs


### Key Design Points

- The frontend does **not** call backend APIs directly.
- All backend communication is handled server-side through a single chat API route.
- The AI agent acts as an intelligent layer that converts unstructured user input into structured API requests.
- Backend services are deployed on Azure App Service and reused from the midterm project.

---

## AI Usage

- The system uses an LLM (OpenAI) to extract:
  - User intent (query tuition, pay tuition, admin unpaid list)
  - Required parameters (student number, term, amount)
- Intent extraction is schema-based to ensure predictable and safe outputs.
- This approach allows flexible, natural language input instead of rigid command formats.

---

## Assumptions

- Student numbers are numeric identifiers (e.g., `1001`).
- Academic terms follow the format `YYYY-FALL`, `YYYY-SPRING`, etc.
- Admin credentials are predefined for testing purposes and stored securely using environment variables.
- The backend APIs are available and reachable during runtime.

---

## Issues Encountered

- Initial intent parsing was rule-based and required strict input formats.
- This was resolved by integrating an LLM-based intent extraction mechanism.
- Handling admin-only endpoints required authentication token management.
- Care was taken to avoid exposing credentials by using environment variables instead of hardcoding.

---

## Environment Variables

The following environment variables are required to run the project and are **not committed** to the repository:

OPENAI_API_KEY=...
GATEWAY_BASE_URL=...
ADMIN_USERNAME=...
ADMIN_PASSWORD=...


These values are stored in a `.env.local` file.

---

## Running the Project Locally

```bash
npm install
npm run dev
```

---

## Project Video

Video link: https://drive.google.com/file/d/12GKzYq5j6Hd5Mm96tbeTBbrilCG9E-G1/view?usp=sharing



