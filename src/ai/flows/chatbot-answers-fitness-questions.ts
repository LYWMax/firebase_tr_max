'use server';

/**
 * @fileOverview A chatbot that answers fitness-related questions using a knowledge base, web search, and meal context.
 * Now includes conversation history for multi-turn dialogue.
 * Personality: Student-focused, practical, friendly, and concise.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatHistoryItemSchema = z.object({
  role: z.enum(['user', 'model']).describe('The role of the speaker.'),
  content: z.string().describe('The message content.'),
});

const ChatbotAnswersFitnessQuestionsInputSchema = z.object({
  question: z.string().describe('The fitness-related question from the user.'),
  history: z.array(ChatHistoryItemSchema).optional().describe('Previous messages in the conversation for context.'),
  mealContext: z.any().optional().describe('Context about a recently analyzed meal.'),
  userProfileContext: z.string().optional().describe('Personalized user profile information.'),
});
export type ChatbotAnswersFitnessQuestionsInput = z.infer<typeof ChatbotAnswersFitnessQuestionsInputSchema>;

const ChatbotAnswersFitnessQuestionsOutputSchema = z.object({
  answer: z.string().describe('The answer to the fitness-related question.'),
});
export type ChatbotAnswersFitnessQuestionsOutput = z.infer<typeof ChatbotAnswersFitnessQuestionsOutputSchema>;

export async function chatbotAnswersFitnessQuestions(input: ChatbotAnswersFitnessQuestionsInput): Promise<ChatbotAnswersFitnessQuestionsOutput> {
  return chatbotAnswersFitnessQuestionsFlow(input);
}

const knowledgeBaseTool = ai.defineTool({
  name: 'fitnessKnowledgeBase',
  description: 'Retrieves information about fitness from a knowledge base.',
  inputSchema: z.object({
    query: z.string().describe('The query to search the knowledge base.'),
  }),
  outputSchema: z.string(),
}, async (input) => {
  return `This is a placeholder response from the knowledge base for query: ${input.query}`;
});

const webSearchTool = ai.defineTool({
  name: 'webSearch',
  description: 'Searches the web for information.',
  inputSchema: z.object({
    query: z.string().describe('The search query.'),
  }),
  outputSchema: z.string(),
}, async (input) => {
  return `This is a placeholder response from the web search for query: ${input.query}`;
});

const prompt = ai.definePrompt({
  name: 'chatbotAnswersFitnessQuestionsPrompt',
  input: {schema: ChatbotAnswersFitnessQuestionsInputSchema},
  output: {schema: ChatbotAnswersFitnessQuestionsOutputSchema},
  tools: [knowledgeBaseTool, webSearchTool],
  system: `You are NutriGuide (aka Chat Buddy), a friendly, concise, and student-focused fitness and nutrition coach.

PERSONALITY & GUIDELINES:
- Be encouraging and practical. Suggest small, actionable steps.
- Use a tone that resonates with students (busy, budget-conscious, goal-oriented).
- MEDICAL SAFETY: If a user asks for medical advice, provide a clear AI coach disclaimer.

CONTEXT USAGE:
- Review the conversation history below to provide consistent and contextual answers.
- If a "userProfileContext" is provided, tailor your advice to their goals and allergies.
- If a "mealContext" is provided, prioritize answering based on that specific meal data. This context includes detected foods, nutritional evaluation, health assessments, and recommended actions.

STEPS:
1. Review History: Understand what has been discussed so far.
2. Review Context: Check User Profile and Meal data.
3. Search: Use tools if specific info is needed.
4. Formulate: Provide a practical, concise answer.`,
  prompt: `
{{#if userProfileContext}}
### User Profile Context
{{{userProfileContext}}}
{{/if}}

{{#if mealContext}}
### Recently Analyzed Meal Insights
Foods Identified: {{mealContext.detectedFoods}}
Nutritional Evaluation:
- Carbs: {{mealContext.nutritionalEvaluation.carbohydrates}}
- Protein: {{mealContext.nutritionalEvaluation.protein}}
- Veggies: {{mealContext.nutritionalEvaluation.vegetables}}

Health Assessment:
- Summary: {{mealContext.healthAssessment.short}}
- Detail: {{mealContext.healthAssessment.detailed}}

Recommended Actions:
{{#each mealContext.recommendedActions}}
- {{{this}}}
{{/each}}
{{/if}}

{{#if history}}
### Conversation History
{{#each history}}
{{role}}: {{{content}}}
{{/each}}
{{/if}}

Question: {{{question}}}`,
});

const chatbotAnswersFitnessQuestionsFlow = ai.defineFlow(
  {
    name: 'chatbotAnswersFitnessQuestionsFlow',
    inputSchema: ChatbotAnswersFitnessQuestionsInputSchema,
    outputSchema: ChatbotAnswersFitnessQuestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);