'use server';

/**
 * @fileOverview This file contains the Genkit flow for generating inspirational fitness images using Imagen.
 *
 * - generateImage - A function that handles the image generation process.
 * - GenerateImageInput - The input type for the generateImage function.
 * - GenerateImageOutput - The return type for the generateImage function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('The description of the image to generate.'),
});
export type GenerateImageInput = z.infer<typeof GenerateImageInputSchema>;

const GenerateImageOutputSchema = z.object({
  imageUrl: z.string().describe('The generated image as a data URI.'),
});
export type GenerateImageOutput = z.infer<typeof GenerateImageOutputSchema>;

export async function generateImage(input: GenerateImageInput): Promise<GenerateImageOutput> {
  return generateImageFlow(input);
}

const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: GenerateImageInputSchema,
    outputSchema: GenerateImageOutputSchema,
  },
  async (input) => {
    try {
      // Using the correct Imagen 4 model ID as per documentation.
      // Note: This model usually requires a billed Google Cloud project.
      const { media } = await ai.generate({
        model: 'googleai/imagen-4.0-fast-generate-001',
        prompt: `Professional fitness photography style: ${input.prompt}. Inspirational, dynamic lighting, high resolution, fitness aesthetic.`,
      });

      if (!media || !media.url) {
        throw new Error('No media returned from generation');
      }

      return {
        imageUrl: media.url,
      };
    } catch (error: any) {
      console.error('Image generation error details:', error);
      
      const errorMessage = error.message || '';
      const isBillingError = errorMessage.includes('billed users') || 
                             errorMessage.includes('400') || 
                             error.status === 400;

      if (isBillingError) {
        throw new Error('Image generation (Imagen) currently requires a Google Cloud project with billing enabled. Please check your Firebase/Google Cloud console.');
      }
      
      if (errorMessage.includes('404') || error.status === 404) {
        throw new Error('The image generation model is currently unavailable. Please try again later or check your API configuration.');
      }
      
      throw new Error(errorMessage || 'Image generation failed');
    }
  }
);
