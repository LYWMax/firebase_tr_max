'use server';
/**
 * @fileOverview An AI agent that generates personalized fitness and nutrition quizzes 
 * based on the user's specific meal history and profile.
 *
 * - generatePersonalizedQuiz - A function that handles the quiz generation process.
 * - QuizInput - The input type for the function.
 * - QuizOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const QuizInputSchema = z.object({
  mealHistorySummary: z.string().describe('A summarized history of the user\'s recently analyzed meals.'),
  userProfileContext: z.string().optional().describe('Personalized user profile information.'),
});
export type QuizInput = z.infer<typeof QuizInputSchema>;

const QuizOutputSchema = z.object({
  quiz: z.object({
    id: z.string(),
    title: z.string().describe('A catchy title for the AI-generated quiz.'),
    description: z.string().describe('A brief description of why this quiz was generated for the user.'),
    questions: z.array(z.object({
      question: z.string().describe('The question text.'),
      options: z.array(z.string()).describe('Four possible answers.'),
      correctIndex: z.number().describe('The 0-based index of the correct answer.'),
      explanation: z.string().describe('A brief explanation of why this is the correct answer, referencing the user\'s meal history where applicable.')
    })).describe('A set of 3-5 challenging questions.')
  })
});
export type QuizOutput = z.infer<typeof QuizOutputSchema>;

export async function generatePersonalizedQuiz(input: QuizInput): Promise<QuizOutput> {
  return personalizedQuizFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePersonalizedQuizPrompt',
  input: {schema: QuizInputSchema},
  output: {schema: QuizOutputSchema},
  prompt: `You are an expert fitness coach and educator. Your goal is to create a highly personalized, high-quality quiz for a user based on their recent eating habits and profile.

### User Context
{{#if userProfileContext}}
Profile: {{{userProfileContext}}}
{{/if}}

### Meal History
{{{mealHistorySummary}}}

INSTRUCTIONS:
1. Review the meals the user has recently analyzed.
2. Identify nutritional patterns (e.g., "They are eating a lot of high-protein meals but low vegetables" or "They often have high-carb breakfasts").
3. Create 3-5 questions that specifically teach them something about their own habits or the nutritional science behind the foods they actually eat.
4. The "explanation" for each answer should feel like personal coaching (e.g., "You recently had [Food Name], and this is important because...").
5. Keep the tone encouraging, student-friendly, and practical.
6. Return only the quiz structure in JSON format as defined.`,
});

const personalizedQuizFlow = ai.defineFlow(
  {
    name: 'personalizedQuizFlow',
    inputSchema: QuizInputSchema,
    outputSchema: QuizOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
