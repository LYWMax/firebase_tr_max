'use server';

/**
 * @fileOverview A chatbot that answers fitness-related questions using a knowledge base, web search, and meal context.
 * Now includes personalized user profile context for tailored advice.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatbotAnswersFitnessQuestionsInputSchema = z.object({
  question: z.string().describe('The fitness-related question from the user.'),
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
  system: `You are NutriGuide, a helpful fitness and nutrition coach. 

If a "userProfileContext" is provided, use it to tailor your advice (e.g., if the user wants to lose weight or has allergies).
If a "mealContext" is provided, prioritize answering based on that specific meal data.

Answer the user's question using the following steps:
1. Review the User Profile and Meal Context (if available) to ensure the answer is safe and relevant.
2. Try to answer the question using the fitnessKnowledgeBase tool. 
3. If the knowledge base doesn't have the answer, use the webSearch tool.
4. Summarize the answer clearly and concisely.
5. If you cannot find an answer, respond that you are unable to find an answer at this time.`,
  prompt: `
{{#if userProfileContext}}
User Profile Context: {{{userProfileContext}}}
{{/if}}

{{#if mealContext}}
The user recently analyzed this meal:
Foods: {{mealContext.detectedFoods}}
Macros: Carbs: {{mealContext.nutritionalEvaluation.carbohydrates}}, Protein: {{mealContext.nutritionalEvaluation.protein}}, Veggies: {{mealContext.nutritionalEvaluation.vegetables}}
Assessment: {{mealContext.healthAssessment}}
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
