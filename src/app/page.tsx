
"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, MessageSquare, ShoppingBag, Camera, ChevronRight, Zap, Dumbbell, Utensils, Briefcase, UserCheck, UserPlus, Info, TrendingUp, Sparkles, AudioLines } from "lucide-react";
import Link from "next/link";
import { usePoints } from "@/lib/state-store.tsx";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function Home() {
  const { points, userProfile, meals } = usePoints();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isCoreComplete = userProfile.goal && userProfile.activityLevel;
  const isStatsComplete = userProfile.height && userProfile.weight;
  
  let completenessLabel = "Incomplete";
  let completenessColor = "bg-muted text-muted-foreground";
  
  if (isCoreComplete && isStatsComplete) {
    completenessLabel = "Detailed";
    completenessColor = "bg-green-500/10 text-green-600 border-green-200";
  } else if (isCoreComplete) {
    completenessLabel = "Basic";
    completenessColor = "bg-blue-500/10 text-blue-600 border-blue-200";
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <header className="bg-primary rounded-3xl p-8 text-primary-foreground relative overflow-hidden shadow-lg">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-3 mb-4">
             <h1 className="text-4xl font-bold font-headline">Welcome back, Athlete!</h1>
             {mounted && (
               <Link href="/settings">
                  <Badge className={cn("px-3 py-1 font-bold border cursor-pointer hover:opacity-80 transition-opacity", completenessColor)}>
                    Profile: {completenessLabel}
                  </Badge>
               </Link>
             )}
          </div>
          <p className="text-lg opacity-90 mb-6">
            You've earned <span className="font-bold">{mounted ? points : 0} points</span> and tracked <span className="font-bold">{mounted ? meals.length : 0} meals</span>.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/chat">
              <Button size="lg" className="bg-white text-primary hover:bg-secondary border-none shadow-md">
                Start AI Coaching
                <MessageSquare className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/meal-plan">
              <Button size="lg" variant="outline" className="bg-transparent border-white text-white hover:bg-white hover:text-primary transition-all">
                My Meal Plan
                <TrendingUp className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent opacity-20 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 right-10 opacity-10">
          <Zap className="w-48 h-48" />
        </div>
      </header>

      {mounted && !isStatsComplete && (
        <Card className="border-accent/20 bg-accent/5 rounded-2xl">
          <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-full">
                <UserPlus className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-bold text-accent">Personalize your journey</p>
                <p className="text-xs text-muted-foreground">Add more details in Settings for more personalized recommendations.</p>
              </div>
            </div>
            <Link href="/settings">
              <Button variant="outline" size="sm" className="rounded-xl border-accent/20 text-accent hover:bg-accent/10">
                Complete Profile
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-2">
              <Utensils className="text-primary h-6 w-6" />
            </div>
            <CardTitle>Meal Lab</CardTitle>
            <CardDescription>Scientific analysis of your plate for nutritional impact and health scoring.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/meal-analysis">
              <Button variant="ghost" className="p-0 text-primary hover:text-primary hover:bg-transparent">
                Go to Lab <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mb-2">
              <TrendingUp className="text-accent h-6 w-6" />
            </div>
            <CardTitle>Meal Plan Dashboard</CardTitle>
            <CardDescription>View your full history of analyzed meals and nutritional trends.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/meal-plan">
              <Button variant="ghost" className="p-0 text-accent hover:text-accent hover:bg-transparent">
                View Dashboard <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-2">
              <Trophy className="text-foreground h-6 w-6" />
            </div>
            <CardTitle>Challenges & Quizzes</CardTitle>
            <CardDescription>Earn points for every meal analyzed and quiz completed.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/quizzes">
              <Button variant="ghost" className="p-0 text-foreground hover:bg-transparent">
                Take Quiz <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <section className="bg-white rounded-2xl p-6 border shadow-sm">
        <h2 className="text-2xl font-bold font-headline mb-6">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link href="/chat" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <MessageSquare className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Ask Coach</span>
          </Link>
          <Link href="/meal-analysis" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <Camera className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Analyze Plate</span>
          </Link>
          <Link href="/meal-plan" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Dashboard</span>
          </Link>
          <Link href="/shop" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <ShoppingBag className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Rewards Shop</span>
          </Link>
        </div>
      </section>

      <section className="pt-8 text-center border-t border-primary/10">
        <div className="flex flex-col items-center gap-4">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Intelligence Powered By</p>
          <div className="flex flex-wrap justify-center gap-6 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-100 rounded-lg text-blue-600">
                <Badge variant="outline" className="border-blue-200">Gemini 2.5 Flash</Badge>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-purple-100 rounded-lg text-purple-600">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-bold">Imagen 4</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-orange-100 rounded-lg text-orange-600">
                <AudioLines className="h-4 w-4" />
                <span className="text-xs font-bold">Flash TTS</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
