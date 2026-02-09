'use server';
/**
 * @fileOverview This file contains the Genkit flow for analyzing uploaded images of meals or workout form and providing feedback.
 *
 * - analyzeImage - A function that handles the image analysis process.
 * - AnalyzeImageInput - The input type for the analyzeImage function.
 * - AnalyzeImageOutput - The return type for the analyzeImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeImageInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "A photo of a meal or workout form, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  additionalInstructions: z
    .string()
    .optional()
    .describe('Any additional instructions for the analysis.'),
});
export type AnalyzeImageInput = z.infer<typeof AnalyzeImageInputSchema>;

const AnalyzeImageOutputSchema = z.object({
  feedback: z.string().describe('Feedback based on the image content.'),
});
export type AnalyzeImageOutput = z.infer<typeof AnalyzeImageOutputSchema>;

export async function analyzeImage(input: AnalyzeImageInput): Promise<AnalyzeImageOutput> {
  return analyzeImageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeImagePrompt',
  input: {schema: AnalyzeImageInputSchema},
  output: {schema: AnalyzeImageOutputSchema},
  prompt: `You are a fitness and nutrition expert. You will analyze the image provided by the user and provide feedback based on the content of the image.

Consider the following when providing feedback:

*   If the image is of a meal, analyze the nutritional content and provide suggestions for improvement.
*   If the image is of a workout form, analyze the technique and provide suggestions for improvement.
*   If the user provides additional instructions, take them into account when providing feedback.

Image: {{media url=imageDataUri}}

Additional instructions: {{{additionalInstructions}}}

Feedback:`,
});

const analyzeImageFlow = ai.defineFlow(
  {
    name: 'analyzeImageFlow',
    inputSchema: AnalyzeImageInputSchema,
    outputSchema: AnalyzeImageOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
