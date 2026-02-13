# Prompt Engineering Strategy - NutriGuide

NutriGuide employs a sophisticated prompt engineering framework to ensure AI responses are personalized, accurate, and safe. These strategies are implemented using the **Genkit** framework and **Handlebars** templating.

## 1. Role-Based Personas (System Instructions)
Every AI agent is assigned a specific professional identity.
- **NutriGuide Coach**: Defined as a "friendly, concise, and student-focused fitness coach."
- **Meal Analyst**: Defined as an "expert nutritionist and fitness coach."
- **Persona Impact**: This anchors the model's vocabulary, tone (practical and encouraging), and domain expertise.

## 2. Dynamic Context Injection
We use Handlebars templates to inject user-specific data into the prompt at the moment of execution.
- **User Profile**: Goals, activity levels, and physical stats are passed into the prompt.
- **Safety Filters**: Allergies are injected as high-priority constraints (e.g., "strictly avoid recommending these foods").
- **Stateful History**: For the chatbot, the last 10 turns of conversation are injected to provide multi-turn context.

## 3. Constraint-Based Engineering
To ensure safety and student-relevance, prompts include explicit constraints:
- **Medical Disclaimer**: Instructions to avoid formal medical diagnoses.
- **Style Constraints**: Commands like "max 15 words per point" or "no prefixes like A), B)" to ensure the UI renders correctly.
- **Student-First Logic**: Directives to prioritize budget-conscious and time-efficient advice.

## 4. Multimodal Fusion
Our "Meal Lab" uses vision-integrated prompts.
- **Media Mapping**: Images are passed as `{{media url=photoDataUri}}` alongside text instructions.
- **Contextual Vision**: The AI is instructed to look for specific macro-balances (Carbs, Protein, Veggies) based on the visual portion sizes in the photo.

## 5. Structured Schema Enforcement
We utilize Zod schemas to enforce "Output Guardrails."
- **Schema Validation**: The model is forced to return JSON that matches our application's `AnalyzeMealOutputSchema` or `QuizOutputSchema`.
- **Reliable UI**: This prevents "hallucinated" formats and ensures the web app never crashes due to an unexpected AI response.

## 6. Chain-of-Thought (CoT) Steering
For the fitness coach, we provide a logical step-list:
1. **Review History**: Understand the conversation so far.
2. **Review Context**: Check User Profile and Meal data.
3. **Search**: Use web search/knowledge tools if needed.
4. **Formulate**: Provide a practical, concise answer.