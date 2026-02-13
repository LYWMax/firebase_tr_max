/**
 * @fileOverview Utility functions for handling user profile data and formatting it for AI context.
 */

export type AIProfile = {
  goal: string;
  activityLevel: string;
  trainingFrequency: string;
  timeAvailable: string;
  dietaryPreference: string[];
  allergies: string;
  heightCm: number | null;
  weightKg: number | null;
};

/**
 * Reads the user profile from localStorage and returns a normalized object with safe defaults.
 */
export function getUserProfile(): AIProfile {
  if (typeof window === 'undefined') {
    return {
      goal: 'not provided',
      activityLevel: 'not provided',
      trainingFrequency: 'not provided',
      timeAvailable: 'not provided',
      dietaryPreference: [],
      allergies: 'none',
      heightCm: null,
      weightKg: null,
    };
  }

  const saved = localStorage.getItem('nutriguide_user_profile');
  
  const defaults: AIProfile = {
    goal: 'not provided',
    activityLevel: 'not provided',
    trainingFrequency: 'not provided',
    timeAvailable: 'not provided',
    dietaryPreference: [],
    allergies: 'none',
    heightCm: null,
    weightKg: null,
  };

  if (!saved) return defaults;

  try {
    const data = JSON.parse(saved);
    return {
      goal: data.goal || 'not provided',
      activityLevel: data.activityLevel || 'not provided',
      trainingFrequency: data.trainingFrequency || 'not provided',
      timeAvailable: data.timeAvailable || 'not provided',
      dietaryPreference: data.dietaryPreferences || [],
      allergies: data.allergies || 'none',
      heightCm: data.height ? Number(data.height) : null,
      weightKg: data.weight ? Number(data.weight) : null,
    };
  } catch (e) {
    return defaults;
  }
}

/**
 * Formats a user profile into a compact summary string for AI prompts.
 */
export function formatUserProfileForAI(profile: AIProfile): string {
  const parts = [];
  
  parts.push(`User goal: ${profile.goal}.`);
  parts.push(`Activity: ${profile.activityLevel}.`);
  parts.push(`Training: ${profile.trainingFrequency}.`);
  parts.push(`Time available: ${profile.timeAvailable}.`);
  
  const dietStr = profile.dietaryPreference.length > 0 
    ? profile.dietaryPreference.join(', ') 
    : 'No specific preference';
  parts.push(`Diet: ${dietStr}.`);
  
  parts.push(`Allergies: ${profile.allergies || 'none'}.`);
  
  const hw = (profile.heightCm && profile.weightKg)
    ? `${profile.heightCm}cm / ${profile.weightKg}kg`
    : 'not provided';
  parts.push(`Height/Weight: ${hw}.`);

  return parts.join(' ');
}
