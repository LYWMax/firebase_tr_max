# Deployment Guide - NutriGuide

This document outlines the deployment strategy, environment setup, and access instructions for the NutriGuide application.

## 1. Hosting Infrastructure
NutriGuide is deployed using **Firebase App Hosting**, a next-generation platform designed specifically for modern Next.js applications.

- **Platform**: Google Cloud Platform (GCP) via Firebase.
- **Environment**: Node.js 20.x runtime.
- **Scaling**: Managed serverless architecture that scales automatically based on traffic.
- **Region**: US-Central1 (standard for Genkit and Google AI services).

## 2. Technical Stack
- **Framework**: Next.js 15 (App Router).
- **Frontend**: React 19, Tailwind CSS, ShadCN UI.
- **Backend Services**: 
    - **Firebase Authentication**: For anonymous and secure user sessions.
    - **Cloud Firestore**: Real-time NoSQL database for chat history and points.
    - **Genkit**: AI orchestration framework.
- **AI Integration**: Google Gemini 2.5 Flash (via `@genkit-ai/google-genai`).

## 3. Deployment Configuration
The deployment is governed by the `apphosting.yaml` file, which ensures high performance and correct resource allocation:

```yaml
runConfig:
  maxInstances: 1 # Configured for prototype cost-efficiency
```

## 4. Local Development Instructions
To run the application locally for demonstration or development:

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd nutriguide
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Environment Variables**:
   Create a `.env` file with the following keys:
   - `GOOGLE_GENAI_API_KEY`: Your Gemini API key.
   - `NEXT_PUBLIC_FIREBASE_CONFIG`: Your Firebase configuration JSON string.

4. **Run Development Server**:
   ```bash
   npm run dev
   ```
   Access the app at `http://localhost:9002`.

5. **Run Genkit Developer UI** (Optional):
   ```bash
   npm run genkit:dev
   ```

## 5. Production Access
The hosted application is accessible via the Firebase App Hosting URL provided during the project setup. 

- **Access URL**: [Provided by Firebase Console]
- **Authentication**: The app uses **Anonymous Sign-In**, so no initial registration is required for demonstration. Users can start analyzing meals and chatting with the AI coach immediately upon landing.

## 6. Security and Compliance
- **Firestore Security Rules**: Implemented to ensure that users can only read and write their own data (Chat Sessions, Points, and Meal History).
- **Environment Safety**: API keys for AI models are stored as secrets in Google Cloud Secret Manager and injected securely into the production environment.
