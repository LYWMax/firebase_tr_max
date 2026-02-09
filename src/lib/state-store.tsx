"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const STORAGE_KEY = 'your_fitness_buddy_points';

type PointsContextType = {
  points: number;
  addPoints: (amount: number) => void;
  spendPoints: (amount: number) => boolean;
};

const PointsContext = createContext<PointsContextType | undefined>(undefined);

export function PointsProvider({ children }: { children: ReactNode }) {
  const [points, setPoints] = useState<number>(0);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setPoints(parseInt(saved, 10));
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

  return (
    <PointsContext.Provider value={{ points, addPoints, spendPoints }}>
      {children}
    </PointsContext.Provider>
  );
}

export function usePoints() {
  const context = useContext(PointsContext);
  if (context === undefined) {
    throw new Error('usePoints must be used within a PointsProvider');
  }
  return context;
}
