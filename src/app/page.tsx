
"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, MessageSquare, ShoppingBag, Camera, ChevronRight, Zap, Dumbbell, Utensils, Briefcase, UserCheck, UserPlus, Info } from "lucide-react";
import Link from "next/link";
import { usePoints } from "@/lib/state-store.tsx";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function Home() {
  const { points, vouchers, userProfile } = usePoints();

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
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="bg-primary rounded-3xl p-8 text-primary-foreground relative overflow-hidden shadow-lg">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-3 mb-4">
             <h1 className="text-4xl font-bold font-headline">Welcome back, Athlete!</h1>
             <Link href="/settings">
                <Badge className={cn("px-3 py-1 font-bold border cursor-pointer hover:opacity-80 transition-opacity", completenessColor)}>
                  Profile: {completenessLabel}
                </Badge>
             </Link>
          </div>
          <p className="text-lg opacity-90 mb-6">
            You've earned <span className="font-bold">{points} points</span> so far. Ready to crush your fitness goals today?
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/chat">
              <Button size="lg" className="bg-white text-primary hover:bg-secondary border-none shadow-md">
                Start AI Coaching
                <MessageSquare className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/backpack">
              <Button size="lg" variant="outline" className="bg-transparent border-white text-white hover:bg-white hover:text-primary transition-all">
                My Backpack ({vouchers.length})
                <Briefcase className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent opacity-20 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 right-10 opacity-10">
          <Zap className="w-48 h-48" />
        </div>
      </header>

      {!isStatsComplete && (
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
              <Camera className="text-primary h-6 w-6" />
            </div>
            <CardTitle>AI Meal Analysis</CardTitle>
            <CardDescription>Upload a photo of your plate for instant nutritional feedback and advice.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/meal-analysis">
              <Button variant="ghost" className="p-0 text-primary hover:text-primary hover:bg-transparent">
                Analyze Meal <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mb-2">
              <Trophy className="text-accent h-6 w-6" />
            </div>
            <CardTitle>Daily Quizzes</CardTitle>
            <CardDescription>Test your knowledge and earn points for vouchers.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/quizzes">
              <Button variant="ghost" className="p-0 text-accent hover:text-accent hover:bg-transparent">
                View Quizzes <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-2">
              <Briefcase className="text-foreground h-6 w-6" />
            </div>
            <CardTitle>My Backpack</CardTitle>
            <CardDescription>View and claim your active fitness vouchers and rewards.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/backpack">
              <Button variant="ghost" className="p-0 text-foreground hover:bg-transparent">
                View Vouchers <ChevronRight className="ml-1 h-4 w-4" />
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
            <span className="text-sm font-medium">Ask Question</span>
          </Link>
          <Link href="/meal-analysis" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <Utensils className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Meal Lab</span>
          </Link>
          <Link href="/shop" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <ShoppingBag className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">Shop Rewards</span>
          </Link>
          <Link href="/backpack" className="flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-secondary transition-colors text-center group">
            <div className="p-3 bg-primary/5 rounded-full group-hover:bg-primary/10">
              <Briefcase className="h-6 w-6 text-primary" />
            </div>
            <span className="text-sm font-medium">My Backpack</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
