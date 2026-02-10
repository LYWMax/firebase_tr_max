'use server';
/**
 * @fileOverview A specialized AI agent for detailed meal analysis and nutritional evaluation.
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
});
export type AnalyzeMealInput = z.infer<typeof AnalyzeMealInputSchema>;

const AnalyzeMealOutputSchema = z.object({
  detectedFoods: z.array(z.string()).describe('List of food items identified in the image.'),
  nutritionalEvaluation: z.object({
    carbohydrates: z.enum(['Low', 'Moderate', 'High']).describe('Estimate of carbohydrate content.'),
    protein: z.enum(['Low', 'Moderate', 'High']).describe('Estimate of protein content.'),
    vegetables: z.enum(['Low', 'Moderate', 'High']).describe('Presence of vegetables/fiber.'),
  }),
  healthAssessment: z.string().describe('A paragraph explaining the overall healthiness of the meal.'),
  recommendedActions: z.array(z.string()).describe('Specific fitness or dietary actions to take after this meal.'),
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

Be precise in identifying food items. Estimate the macro balance (Carbs, Protein, Vegetables) based on visual portions.
Provide a clear, helpful health assessment and suggest 2-3 specific "Recommended Actions" (like a type of exercise or a dietary adjustment for the next meal).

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
