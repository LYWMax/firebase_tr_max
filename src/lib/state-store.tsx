
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { type AnalyzeMealOutput } from "@/ai/flows/analyze-meal-flow";

const STORAGE_KEY = 'nutriguide_points';
const MEAL_KEY = 'nutriguide_last_meal';
const MEALS_HISTORY_KEY = 'nutriguide_meals_history';
const VOUCHERS_KEY = 'nutriguide_redeemed_vouchers';
const PROFILE_KEY = 'nutriguide_user_profile';

export type MealContextData = AnalyzeMealOutput & { 
  id: string; 
  image?: string; 
  timestamp: number;
};

export type RedeemedVoucher = {
  id: string;
  voucherId: string;
  name: string;
  description: string;
  category: string;
  image: string;
  redeemedAt: number;
  code: string;
};

export type UserProfile = {
  goal: string;
  activityLevel: string;
  trainingFrequency: string;
  timeAvailable: string;
  dietaryPreferences: string[];
  allergies: string;
  height: string;
  weight: string;
};

const DEFAULT_PROFILE: UserProfile = {
  goal: '',
  activityLevel: '',
  trainingFrequency: '',
  timeAvailable: '',
  dietaryPreferences: [],
  allergies: '',
  height: '',
  weight: '',
};

type GlobalContextType = {
  points: number;
  addPoints: (amount: number) => void;
  spendPoints: (amount: number) => boolean;
  lastMeal: MealContextData | null;
  meals: MealContextData[];
  setLastMeal: (meal: MealContextData | null) => void;
  addMealToHistory: (meal: MealContextData) => void;
  removeMealFromHistory: (mealId: string) => void;
  clearLastMeal: () => void;
  vouchers: RedeemedVoucher[];
  addRedeemedVoucher: (voucher: any) => void;
  userProfile: UserProfile;
  updateUserProfile: (profile: UserProfile) => void;
  resetUserProfile: () => void;
};

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export function PointsProvider({ children }: { children: ReactNode }) {
  const [points, setPoints] = useState<number>(0);
  const [lastMeal, setLastMealState] = useState<MealContextData | null>(null);
  const [meals, setMeals] = useState<MealContextData[]>([]);
  const [vouchers, setVouchers] = useState<RedeemedVoucher[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedPoints = localStorage.getItem(STORAGE_KEY);
    if (savedPoints) {
      setPoints(parseInt(savedPoints, 10));
    }
    
    const savedMeal = localStorage.getItem(MEAL_KEY);
    if (savedMeal) {
      try {
        setLastMealState(JSON.parse(savedMeal));
      } catch (e) {
        console.error("Failed to parse saved meal", e);
      }
    }

    const savedHistory = localStorage.getItem(MEALS_HISTORY_KEY);
    if (savedHistory) {
      try {
        setMeals(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse meal history", e);
      }
    }

    const savedVouchers = localStorage.getItem(VOUCHERS_KEY);
    if (savedVouchers) {
      try {
        setVouchers(JSON.parse(savedVouchers));
      } catch (e) {
        console.error("Failed to parse saved vouchers", e);
      }
    }

    const savedProfile = localStorage.getItem(PROFILE_KEY);
    if (savedProfile) {
      try {
        setUserProfile(JSON.parse(savedProfile));
      } catch (e) {
        console.error("Failed to parse saved profile", e);
      }
    }
    
    setIsInitialized(true);
  }, []);

  const addPoints = (amount: number) => {
    setPoints(prev => {
      const newVal = prev + amount;
      localStorage.setItem(STORAGE_KEY, newVal.toString());
      return newVal;
    });
  };

  const spendPoints = (amount: number) => {
    let success = false;
    setPoints(prev => {
      if (prev >= amount) {
        const newVal = prev - amount;
        localStorage.setItem(STORAGE_KEY, newVal.toString());
        success = true;
        return newVal;
      }
      return prev;
    });
    return success;
  };

  const setLastMeal = (meal: MealContextData | null) => {
    setLastMealState(meal);
    if (meal) {
      try {
        localStorage.setItem(MEAL_KEY, JSON.stringify(meal));
        addMealToHistory(meal);
      } catch (e) {
        // If quota exceeded, strip image and try again
        if (e instanceof DOMException && e.name === 'QuotaExceededError') {
          try {
            const { image, ...mealWithoutImage } = meal;
            localStorage.setItem(MEAL_KEY, JSON.stringify(mealWithoutImage));
          } catch (innerError) {
            console.error("Failed to save even reduced meal data to localStorage", innerError);
          }
        }
      }
    } else {
      localStorage.removeItem(MEAL_KEY);
    }
  };

  const addMealToHistory = (meal: MealContextData) => {
    setMeals(prev => {
      const exists = prev.some(m => m.id === meal.id);
      if (exists) return prev;
      
      const newVal = [meal, ...prev].slice(0, 20); // Limit history size
      try {
        localStorage.setItem(MEALS_HISTORY_KEY, JSON.stringify(newVal));
      } catch (e) {
        if (e instanceof DOMException && e.name === 'QuotaExceededError') {
          // If quota exceeded, remove images from older history entries
          const prunedHistory = newVal.map((m, idx) => idx === 0 ? m : { ...m, image: undefined });
          try {
            localStorage.setItem(MEALS_HISTORY_KEY, JSON.stringify(prunedHistory));
          } catch (inner) {
            console.error("Failed to save history even after pruning", inner);
          }
        }
      }
      return newVal;
    });
  };

  const removeMealFromHistory = (mealId: string) => {
    setMeals(prev => {
      const newVal = prev.filter(m => m.id !== mealId);
      localStorage.setItem(MEALS_HISTORY_KEY, JSON.stringify(newVal));
      return newVal;
    });
    
    // Also clear lastMeal if it's the one being deleted
    if (lastMeal?.id === mealId) {
      setLastMealState(null);
      localStorage.removeItem(MEAL_KEY);
    }
  };

  const clearLastMeal = () => setLastMeal(null);

  const addRedeemedVoucher = (voucher: any) => {
    const newVoucher: RedeemedVoucher = {
      id: Math.random().toString(36).substring(7),
      voucherId: voucher.id,
      name: voucher.name,
      description: voucher.description,
      category: voucher.category,
      image: voucher.image,
      redeemedAt: Date.now(),
      code: `NG-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
    };
    
    setVouchers(prev => {
      const newVal = [newVoucher, ...prev];
      try {
        localStorage.setItem(VOUCHERS_KEY, JSON.stringify(newVal));
      } catch (e) {
        console.error("Failed to save vouchers to localStorage", e);
      }
      return newVal;
    });
  };

  const updateUserProfile = (profile: UserProfile) => {
    setUserProfile(profile);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  };

  const resetUserProfile = () => {
    setUserProfile(DEFAULT_PROFILE);
    localStorage.removeItem(PROFILE_KEY);
  };

  return (
    <GlobalContext.Provider value={{ 
      points, 
      addPoints, 
      spendPoints, 
      lastMeal, 
      meals,
      setLastMeal, 
      addMealToHistory,
      removeMealFromHistory,
      clearLastMeal,
      vouchers,
      addRedeemedVoucher,
      userProfile,
      updateUserProfile,
      resetUserProfile
    }}>
      {children}
    </GlobalContext.Provider>
  );
}

export function usePoints() {
  const context = useContext(GlobalContext);
  if (context === undefined) {
    throw new Error('usePoints must be used within a GlobalProvider');
  }
  return context;
}
