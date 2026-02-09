'use server';

/**
 * @fileOverview A chatbot that answers fitness-related questions using a knowledge base and web search.
 *
 * - chatbotAnswersFitnessQuestions - A function that handles answering fitness questions.
 * - ChatbotAnswersFitnessQuestionsInput - The input type for the chatbotAnswersFitnessQuestions function.
 * - ChatbotAnswersFitnessQuestionsOutput - The return type for the chatbotAnswersFitnessQuestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatbotAnswersFitnessQuestionsInputSchema = z.object({
  question: z.string().describe('The fitness-related question from the user.'),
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
  // TODO: Implement the knowledge base retrieval logic here.
  // For now, return a placeholder response.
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
  // TODO: Implement the web search logic here.
  // For now, return a placeholder response.
  return `This is a placeholder response from the web search for query: ${input.query}`;
});

const prompt = ai.definePrompt({
  name: 'chatbotAnswersFitnessQuestionsPrompt',
  input: {schema: ChatbotAnswersFitnessQuestionsInputSchema},
  output: {schema: ChatbotAnswersFitnessQuestionsOutputSchema},
  tools: [knowledgeBaseTool, webSearchTool],
  system: `You are a helpful fitness chatbot. Answer the user's question using the following steps:\n1. First, try to answer the question using the fitnessKnowledgeBase tool. If the tool returns a relevant answer, use it.\n2. If the knowledge base doesn't have the answer, use the webSearch tool to find the answer on the web.\n3. If you find an answer using either tool, summarize the answer and present it to the user in a clear and concise way.\n4. If you cannot find an answer using either tool, respond that you are unable to find an answer at this time.`,
  prompt: `Question: {{{question}}}`, // Removed redundant newline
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
