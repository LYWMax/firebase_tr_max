
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { type AnalyzeMealOutput } from "@/ai/flows/analyze-meal-flow";

const STORAGE_KEY = 'nutriguide_points';
const MEAL_KEY = 'nutriguide_last_meal';

export type MealContextData = AnalyzeMealOutput & { image: string; timestamp: number };

type GlobalContextType = {
  points: number;
  addPoints: (amount: number) => void;
  spendPoints: (amount: number) => boolean;
  lastMeal: MealContextData | null;
  setLastMeal: (meal: MealContextData | null) => void;
  clearLastMeal: () => void;
};

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export function PointsProvider({ children }: { children: ReactNode }) {
  const [points, setPoints] = useState<number>(0);
  const [lastMeal, setLastMealState] = useState<MealContextData | null>(null);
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
      localStorage.setItem(MEAL_KEY, JSON.stringify(meal));
    } else {
      localStorage.removeItem(MEAL_KEY);
    }
  };

  const clearLastMeal = () => setLastMeal(null);

  return (
    <GlobalContext.Provider value={{ 
      points, 
      addPoints, 
      spendPoints, 
      lastMeal, 
      setLastMeal, 
      clearLastMeal 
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
