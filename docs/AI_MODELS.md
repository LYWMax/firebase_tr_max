# AI Model Specifications - NutriGuide

NutriGuide utilizes a sophisticated multimodal AI architecture powered by Google's latest models via the Genkit framework.

## 1. Core Reasoning & Vision
**Model**: `gemini-2.5-flash`
- **Role**: Serves as the primary "Brain" of the application.
- **Capabilities**: 
  - **Multimodal Analysis**: Processes images of food to identify items and estimate nutritional values.
  - **Contextual Reasoning**: Remembers user profile data (goals, allergies) to provide tailored advice.
  - **Generative Logic**: Creates dynamic, personalized educational quizzes based on user history.
- **Why Flash?**: Optimized for low-latency responses, ensuring the "Chat Buddy" feels real-time and responsive.

## 2. Image Generation
**Model**: `imagen-4.0-fast-generate-001`
- **Role**: Creative visualization.
- **Capabilities**: Generates high-fidelity fitness and health-related imagery from natural language prompts.
- **Integration**: Accessed via the "Visual Inspiration" button in the Chat interface.

## 3. Speech Synthesis (TTS)
**Model**: `gemini-2.5-flash-preview-tts`
- **Role**: Audio accessibility and immersive coaching.
- **Capabilities**: Converts complex textual advice into high-quality audio using the `Algenib` voice profile.
- **Integration**: Used to provide an eyes-free coaching experience for busy students.

## 4. Pipeline Integration
All models are orchestrated through **Genkit**, which manages:
- **Prompt Engineering**: Structured templates (Handlebars) for consistent AI behavior.
- **Tool Calling**: Connecting the LLM to knowledge bases and web searches.
- **Type Safety**: Ensuring AI outputs strictly follow the application's data schemas (Zod).