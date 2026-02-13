'use server';
/**
 * @fileOverview A specialized AI agent for detailed meal analysis and nutritional evaluation.
 * Now includes personalized user profile context to tailor the assessment and educational quiz.
 * Provides two versions of health assessment: short (bullet points) and detailed.
 *
 * - analyzeMeal - A function that handles the meal analysis process.
 * - AnalyzeMealInput - The input type for the analyzeMeal function.
 * - AnalyzeMealOutput - The return type for the analyzeMeal function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeMealInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a meal, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  userProfileContext: z.string().optional().describe('Personalized user profile information.'),
});
export type AnalyzeMealInput = z.infer<typeof AnalyzeMealInputSchema>;

const AnalyzeMealOutputSchema = z.object({
  detectedFoods: z.array(z.string()).describe('List of food items identified in the image.'),
  nutritionalEvaluation: z.object({
    carbohydrates: z.enum(['Low', 'Moderate', 'High']).describe('Estimate of carbohydrate content.'),
    protein: z.enum(['Low', 'Moderate', 'High']).describe('Estimate of protein content.'),
    vegetables: z.enum(['Low', 'Moderate', 'High']).describe('Presence of vegetables/fiber.'),
  }),
  healthAssessment: z.object({
    short: z.array(z.string()).describe('A punchy summary of the meal\'s overall healthiness using 2-3 short bullet points (max 15 words per point).'),
    detailed: z.string().describe('A thorough explanation of the nutritional reasoning and impact (max 150 words).'),
  }).describe('The health assessment in two formats.'),
  recommendedActions: z.array(z.string()).describe('Specific fitness or dietary actions to take after this meal.'),
  educationalQuiz: z.object({
    title: z.string().describe('A title for the personalized quiz.'),
    questions: z.array(z.object({
      question: z.string().describe('The question text.'),
      options: z.array(z.string()).describe('Four possible answers.'),
      correctIndex: z.number().describe('The 0-based index of the correct answer.'),
      explanation: z.string().describe('A brief explanation of why this is the correct answer based on the meal.')
    })).describe('A set of 2-3 questions about the nutritional value of this specific meal.')
  }).describe('A personalized quiz based on the analyzed meal.')
});
export type AnalyzeMealOutput = z.infer<typeof AnalyzeMealOutputSchema>;

export async function analyzeMeal(input: AnalyzeMealInput): Promise<AnalyzeMealOutput> {
  return analyzeMealFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeMealPrompt',
  input: {schema: AnalyzeMealInputSchema},
  output: {schema: AnalyzeMealOutputSchema},
  prompt: `You are an expert nutritionist and fitness coach. Analyze the provided meal photo and provide a structured nutritional breakdown.

{{#if userProfileContext}}
### User Profile
{{{userProfileContext}}}

Use the profile above (goals, activity, diet, allergies) to make your assessment and recommendations highly personal. For example, if they want to gain muscle, focus on protein.
{{else}}
User profile data is missing.
{{/if}}

SAFETY AND STYLE CONSTRAINTS:
1. Do not provide medical diagnosis.
2. Give estimates, not guaranteed numbers.
3. If profile data is missing, ask ONE short clarifying question at the end of your assessment OR provide general advice.
4. If the user has allergies listed in the context, strictly avoid recommending those foods.
5. Use student-friendly, practical language.
6. QUIZ OPTIONS: Return only the answer text. DO NOT include prefixes like "A)", "B)", "1.", etc.

Be precise in identifying food items. Estimate the macro balance (Carbs, Protein, Vegetables) based on visual portions.
Provide a clear, helpful health assessment in two formats: a punchy summary using 2-3 bullet points and a detailed explanation.

Finally, generate a personalized "Educational Quiz" with 2-3 questions. The quiz questions MUST be directly related to the findings of this specific meal.

Photo: {{media url=photoDataUri}}`,
});

const analyzeMealFlow = ai.defineFlow(
  {
    name: 'analyzeMealFlow',
    inputSchema: AnalyzeMealInputSchema,
    outputSchema: AnalyzeMealOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
