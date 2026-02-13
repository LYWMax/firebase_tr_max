
"use client";

import { usePoints } from "@/lib/state-store.tsx";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Utensils, 
  ArrowRight, 
  Plus, 
  Zap,
  TrendingUp,
  Trash2
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function MealPlanPage() {
  const { meals, setLastMeal, removeMealFromHistory } = usePoints();
  const { toast } = useToast();

  const handleSelectMeal = (meal: any) => {
    setLastMeal(meal);
  };

  const handleDeleteMeal = (e: React.MouseEvent, mealId: string) => {
    e.preventDefault();
    e.stopPropagation();
    removeMealFromHistory(mealId);
    toast({
      title: "Meal Removed",
      description: "The meal has been deleted from your history.",
    });
  };

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-primary/10 rounded-xl">
                <TrendingUp className="h-6 w-6 text-primary" />
             </div>
             <h1 className="text-4xl font-black font-headline text-primary tracking-tight">Meal Plan Dashboard</h1>
          </div>
          <p className="text-muted-foreground text-lg">Your history of analyzed meals and nutritional milestones.</p>
        </div>
        <Link href="/meal-analysis">
          <Button className="rounded-xl px-6 h-12 shadow-lg shadow-primary/20 gap-2">
            <Plus className="h-5 w-5" />
            Analyze New Meal
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Stats Column */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="border-none shadow-md bg-accent/5 rounded-[2rem]">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-accent/10 rounded-xl">
                  <Zap className="h-5 w-5 text-accent" />
                </div>
                <h3 className="font-bold text-sm">Overview</h3>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Total Analyzed</span>
                  <span className="font-bold">{meals.length}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Latest Entry</span>
                  <span className="font-bold">
                    {meals.length > 0 ? new Date(meals[0].timestamp).toLocaleDateString() : 'None'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Link href="/meal-analysis">
            <Button variant="outline" className="w-full h-24 rounded-[2rem] border-dashed border-2 border-primary/20 bg-primary/5 hover:bg-primary/10 flex flex-col gap-2 transition-all">
              <Utensils className="h-6 w-6 text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">Start Analysis</span>
            </Button>
          </Link>
        </div>

        {/* History Column */}
        <div className="lg:col-span-3 space-y-6">
          {meals.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {meals.map((meal) => (
                <Card key={meal.id} className="overflow-hidden border-none shadow-lg rounded-[2rem] bg-white group hover:scale-[1.02] transition-all relative">
                  <div className="h-40 relative bg-secondary/10 w-full">
                    {meal.image ? (
                      <Image 
                        src={meal.image} 
                        alt="Meal" 
                        fill 
                        className="object-cover"
                        unoptimized={meal.image.startsWith('data:')}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Utensils className="h-10 w-10 text-primary/20" />
                      </div>
                    )}
                    <div className="absolute top-4 right-4 flex gap-2">
                      <Badge className="bg-white/90 text-primary border-none font-bold backdrop-blur-sm shadow-sm text-[10px]">
                        {new Date(meal.timestamp).toLocaleDateString()}
                      </Badge>
                      <Button 
                        variant="destructive" 
                        size="icon" 
                        className="h-6 w-6 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => handleDeleteMeal(e, meal.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-bold font-headline truncate pr-8">
                      {meal.detectedFoods.join(', ')}
                    </CardTitle>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <Badge variant="secondary" className="bg-blue-50 text-blue-700 text-[10px]">
                        C: {meal.nutritionalEvaluation.carbohydrates}
                      </Badge>
                      <Badge variant="secondary" className="bg-orange-50 text-orange-700 text-[10px]">
                        P: {meal.nutritionalEvaluation.protein}
                      </Badge>
                      <Badge variant="secondary" className="bg-green-50 text-green-700 text-[10px]">
                        V: {meal.nutritionalEvaluation.vegetables}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
                      <p className="text-[10px] uppercase font-bold text-primary/60 mb-1">Health Assessment</p>
                      <p className="text-xs line-clamp-2 text-muted-foreground italic">
                        {meal.healthAssessment.short[0]}
                      </p>
                    </div>
                    
                    <Link href="/meal-analysis" onClick={() => handleSelectMeal(meal)}>
                      <Button className="w-full rounded-xl gap-2 font-bold h-10 shadow-sm">
                        View Detailed Dashboard
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2.5rem] p-20 text-center flex flex-col items-center gap-6">
              <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center">
                 <Utensils className="h-10 w-10 text-primary opacity-30" />
              </div>
              <div className="space-y-2 max-w-sm">
                <h3 className="text-2xl font-bold font-headline">No Meals Recorded</h3>
                <p className="text-muted-foreground">
                  Start by analyzing your plate in the Meal Lab or through our AI Coach!
                </p>
              </div>
              <Link href="/meal-analysis">
                <Button className="rounded-xl px-10 h-12 shadow-lg shadow-primary/25">
                  Analyze First Meal
                </Button>
              </Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
