
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { type AnalyzeMealOutput } from "@/ai/flows/analyze-meal-flow";

const STORAGE_KEY = 'nutriguide_points';
const MEAL_KEY = 'nutriguide_last_meal';
const VOUCHERS_KEY = 'nutriguide_redeemed_vouchers';

export type MealContextData = AnalyzeMealOutput & { image?: string; timestamp: number };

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

type GlobalContextType = {
  points: number;
  addPoints: (amount: number) => void;
  spendPoints: (amount: number) => boolean;
  lastMeal: MealContextData | null;
  setLastMeal: (meal: MealContextData | null) => void;
  clearLastMeal: () => void;
  vouchers: RedeemedVoucher[];
  addRedeemedVoucher: (voucher: any) => void;
};

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export function PointsProvider({ children }: { children: ReactNode }) {
  const [points, setPoints] = useState<number>(0);
  const [lastMeal, setLastMealState] = useState<MealContextData | null>(null);
  const [vouchers, setVouchers] = useState<RedeemedVoucher[]>([]);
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

    const savedVouchers = localStorage.getItem(VOUCHERS_KEY);
    if (savedVouchers) {
      try {
        setVouchers(JSON.parse(savedVouchers));
      } catch (e) {
        console.error("Failed to parse saved vouchers", e);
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
      } catch (e) {
        // If storage fails (likely due to large image), try saving without the image
        try {
          const { image, ...mealWithoutImage } = meal;
          localStorage.setItem(MEAL_KEY, JSON.stringify(mealWithoutImage));
        } catch (innerError) {
          console.error("Failed to save even reduced meal data to localStorage", innerError);
        }
      }
    } else {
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

  return (
    <GlobalContext.Provider value={{ 
      points, 
      addPoints, 
      spendPoints, 
      lastMeal, 
      setLastMeal, 
      clearLastMeal,
      vouchers,
      addRedeemedVoucher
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
