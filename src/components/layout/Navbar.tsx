
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquare, Trophy, ShoppingBag, Home, Dumbbell, Utensils, Briefcase, Settings, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePoints } from '@/lib/state-store.tsx';
import { Badge } from '@/components/ui/badge';

const navItems = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Chat', href: '/chat', icon: MessageSquare },
  { label: 'Meal Lab', href: '/meal-analysis', icon: Utensils },
  { label: 'Meal Plan', href: '/meal-plan', icon: TrendingUp },
  { label: 'Quizzes', href: '/quizzes', icon: Trophy },
  { label: 'Shop', href: '/shop', icon: ShoppingBag },
  { label: 'Backpack', href: '/backpack', icon: Briefcase },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Navbar() {
  const pathname = usePathname();
  const { points } = usePoints();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <nav className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-primary font-bold text-xl">
          <Dumbbell className="h-8 w-8 text-primary" />
          <span className="font-headline tracking-tight hidden sm:block">NutriGuide</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-4">
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2",
                  pathname === item.href
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center bg-accent/20 px-3 py-1.5 rounded-full border border-accent/30 ml-2">
            <Trophy className="h-4 w-4 text-accent mr-2" />
            <span className="text-sm font-bold text-accent-foreground">{mounted ? points : 0} pts</span>
          </div>
        </div>
      </div>
      
      {/* Mobile Nav */}
      <div className="lg:hidden flex justify-around items-center border-t h-14 bg-white overflow-x-auto">
         {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center min-w-[60px] h-full transition-colors",
                  pathname === item.href
                    ? "text-primary"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </Link>
            ))}
      </div>
    </nav>
  );
}
