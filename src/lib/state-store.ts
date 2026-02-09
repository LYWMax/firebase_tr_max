
"use client";

import { useState, useEffect } from 'react';

const STORAGE_KEY = 'your_fitness_buddy_points';

export function usePoints() {
  const [points, setPoints] = useState<number>(0);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setPoints(parseInt(saved, 10));
    }
  }, []);

  const addPoints = (amount: number) => {
    setPoints(prev => {
      const newVal = prev + amount;
      localStorage.setItem(STORAGE_KEY, newVal.toString());
      return newVal;
    });
  };

  const spendPoints = (amount: number) => {
    if (points >= amount) {
      setPoints(prev => {
        const newVal = prev - amount;
        localStorage.setItem(STORAGE_KEY, newVal.toString());
        return newVal;
      });
      return true;
    }
    return false;
  };

  return { points, addPoints, spendPoints };
}
