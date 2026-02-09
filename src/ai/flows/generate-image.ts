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
      // Using Imagen 3 as it's widely available, but still may require a billed project
      const { media } = await ai.generate({
        model: 'googleai/imagen-3.0-generate-001',
        prompt: `Professional fitness photography style: ${input.prompt}. Inspirational, dynamic lighting, high resolution, fitness aesthetic.`,
      });

      if (!media || !media.url) {
        throw new Error('No media returned from generation');
      }

      return {
        imageUrl: media.url,
      };
    } catch (error: any) {
      console.error('Image generation error:', error);
      
      // Provide a more descriptive error if it's a known billing issue
      if (error.message?.includes('billed users') || error.status === 400) {
        throw new Error('Image generation (Imagen) currently requires a Google Cloud project with billing enabled. Please check your Firebase/Google Cloud console.');
      }
      
      throw new Error(error.message || 'Image generation failed');
    }
  }
);
