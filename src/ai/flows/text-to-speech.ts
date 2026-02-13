'use server';

/**
 * @fileOverview A specialized AI agent for converting text to speech using Gemini TTS.
 * Includes improved error handling and retry logic for transient API errors.
 *
 * - textToSpeech - A function that handles the TTS process.
 * - TTSInput - The input type for the textToSpeech function.
 * - TTSOutput - The return type for the textToSpeech function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import * as wav from 'wav';

const TTSInputSchema = z.object({
  text: z.string().min(1).describe('The text to convert to speech.'),
});
export type TTSInput = z.infer<typeof TTSInputSchema>;

const TTSOutputSchema = z.object({
  audioDataUri: z.string().describe('The generated audio as a data URI.'),
});
export type TTSOutput = z.infer<typeof TTSOutputSchema>;

export async function textToSpeech(input: TTSInput): Promise<TTSOutput> {
  return ttsFlow(input);
}

const ttsFlow = ai.defineFlow(
  {
    name: 'ttsFlow',
    inputSchema: TTSInputSchema,
    outputSchema: TTSOutputSchema,
  },
  async (input) => {
    // Clean and trim text for the TTS model
    const cleanText = input.text.trim().substring(0, 5000);
    
    if (!cleanText) {
      throw new Error('Speech text cannot be empty.');
    }

    let media = null;
    let lastError = null;
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await ai.generate({
          model: 'googleai/gemini-2.5-flash-preview-tts',
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Algenib' },
              },
            },
          },
          prompt: cleanText,
        });

        media = result.media;
        if (media && media.url) {
          break; // Success!
        }
      } catch (error: any) {
        lastError = error;
        const isTransient = error.status === 500 || error.message?.includes('500');
        
        if (isTransient && attempt < maxAttempts) {
          // Wait 1 second before retrying on 500 errors
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
        break;
      }
    }

    if (!media || !media.url) {
      console.error('TTS generation failed after attempts:', lastError);
      const errorMessage = lastError?.message || 'No audio media returned from the model';
      
      if (errorMessage.includes('500')) {
        throw new Error('The Text-to-Speech service is temporarily unavailable (Internal Server Error). Please try again in a few moments.');
      }
      
      throw new Error(errorMessage);
    }

    try {
      const audioBuffer = Buffer.from(
        media.url.substring(media.url.indexOf(',') + 1),
        'base64'
      );

      const wavBase64 = await toWav(audioBuffer);

      return {
        audioDataUri: 'data:audio/wav;base64,' + wavBase64,
      };
    } catch (error: any) {
      console.error('PCM to WAV conversion error:', error);
      throw new Error('Failed to process generated audio format.');
    }
  }
);

/**
 * Converts PCM data to a WAV formatted base64 string.
 */
async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const writer = new wav.Writer({
        channels,
        sampleRate: rate,
        bitDepth: sampleWidth * 8,
      });

      let bufs: Buffer[] = [];
      writer.on('error', (err) => {
        console.error('Wav Writer internal error:', err);
        reject(err);
      });
      writer.on('data', (d: Buffer) => {
        bufs.push(d);
      });
      writer.on('end', () => {
        resolve(Buffer.concat(bufs).toString('base64'));
      });

      writer.write(pcmData);
      writer.end();
    } catch (err) {
      reject(err);
    }
  });
}
