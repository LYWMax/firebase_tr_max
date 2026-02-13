
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { usePoints } from "@/lib/state-store";
import { useToast } from "@/hooks/use-toast";
import { Info, Settings, Save, RotateCcw, Target, Activity, Clock, Heart, Ruler, Weight, UserCheck, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const DIETARY_OPTIONS = [
  { id: "no_preference", label: "No preference" },
  { id: "halal", label: "Halal" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "no_pork", label: "No pork" },
  { id: "no_beef", label: "No beef" },
];

export default function SettingsPage() {
  const { userProfile, updateUserProfile, resetUserProfile } = usePoints();
  const { toast } = useToast();
  const [formData, setFormData] = useState(userProfile);

  // Sync internal form state with global state if it changes externally
  useEffect(() => {
    setFormData(userProfile);
  }, [userProfile]);

  const handleSave = () => {
    updateUserProfile(formData);
    toast({
      title: "Saved ✅",
      description: "Your fitness profile has been updated.",
    });
  };

  const handleReset = () => {
    resetUserProfile();
    toast({
      title: "Settings Reset",
      description: "Your preferences have been cleared.",
    });
  };

  const handleDietaryToggle = (id: string) => {
    setFormData((prev) => {
      const current = prev.dietaryPreferences || [];
      if (current.includes(id)) {
        return { ...prev, dietaryPreferences: current.filter((item) => item !== id) };
      } else {
        return { ...prev, dietaryPreferences: [...current, id] };
      }
    });
  };

  const isCoreComplete = formData.goal && formData.activityLevel;
  const isStatsComplete = formData.height && formData.weight;
  
  let completenessLabel = "Incomplete";
  let completenessDesc = "Please set your goal and activity level.";
  let completenessColor = "bg-muted text-muted-foreground";
  
  if (isCoreComplete && isStatsComplete) {
    completenessLabel = "Detailed";
    completenessDesc = "Perfect! Your AI coach has all the details needed for top-tier personalization.";
    completenessColor = "bg-green-500/10 text-green-600 border-green-200";
  } else if (isCoreComplete) {
    completenessLabel = "Basic";
    completenessDesc = "Good start! Add height and weight for even more precise advice.";
    completenessColor = "bg-blue-500/10 text-blue-600 border-blue-200";
  }

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-xl">
            <Settings className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-4xl font-black font-headline text-primary tracking-tight">Settings</h1>
        </div>
        <Badge className={cn("px-4 py-1.5 font-bold border rounded-xl", completenessColor)}>
          Profile: {completenessLabel}
        </Badge>
      </div>

      <div className="grid gap-4">
        <Alert className="bg-primary/5 border-primary/20 rounded-2xl">
          <Info className="h-4 w-4 text-primary" />
          <AlertTitle className="text-primary font-bold">Disclaimer</AlertTitle>
          <AlertDescription className="text-muted-foreground text-sm">
            Used to personalize recommendations. Outputs are estimates and not medical advice.
          </AlertDescription>
        </Alert>

        <Card className={cn(
          "border-2 transition-all duration-300 rounded-[2rem]",
          completenessLabel === 'Detailed' ? "border-green-100 bg-green-50/20" : "border-amber-100 bg-amber-50/20"
        )}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className={cn(
              "p-3 rounded-2xl",
              completenessLabel === 'Detailed' ? "bg-green-500/10" : "bg-amber-500/10"
            )}>
              {completenessLabel === 'Detailed' ? (
                <UserCheck className="h-6 w-6 text-green-600" />
              ) : (
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              )}
            </div>
            <div>
              <p className="font-bold text-sm">Profile Completeness: {completenessLabel}</p>
              <p className="text-xs text-muted-foreground">{completenessDesc}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
        <CardHeader className="bg-secondary/20 pb-6">
          <CardTitle className="text-xl font-bold font-headline flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Fitness Goals & Stats
          </CardTitle>
          <CardDescription>Tell us about your objectives and current physical status.</CardDescription>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="goal" className="font-bold flex items-center gap-2">
                <Target className="h-4 w-4 text-muted-foreground" /> Goal
              </Label>
              <Select value={formData.goal} onValueChange={(v) => setFormData({ ...formData, goal: v })}>
                <SelectTrigger id="goal" className="rounded-xl border-primary/10">
                  <SelectValue placeholder="Select goal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lose_weight">Lose weight</SelectItem>
                  <SelectItem value="maintain">Maintain</SelectItem>
                  <SelectItem value="gain_muscle">Gain muscle</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="activity" className="font-bold flex items-center gap-2">
                <Activity className="h-4 w-4 text-muted-foreground" /> Activity Level
              </Label>
              <Select value={formData.activityLevel} onValueChange={(v) => setFormData({ ...formData, activityLevel: v })}>
                <SelectTrigger id="activity" className="rounded-xl border-primary/10">
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="moderate">Moderate</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="frequency" className="font-bold flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-muted-foreground" /> Training Frequency
              </Label>
              <Select value={formData.trainingFrequency} onValueChange={(v) => setFormData({ ...formData, trainingFrequency: v })}>
                <SelectTrigger id="frequency" className="rounded-xl border-primary/10">
                  <SelectValue placeholder="How many days?" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0-1">0–1 days per week</SelectItem>
                  <SelectItem value="2-3">2–3 days per week</SelectItem>
                  <SelectItem value="4-5">4–5 days per week</SelectItem>
                  <SelectItem value="6-7">6–7 days per week</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time" className="font-bold flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" /> Exercise Time
              </Label>
              <Select value={formData.timeAvailable} onValueChange={(v) => setFormData({ ...formData, timeAvailable: v })}>
                <SelectTrigger id="time" className="rounded-xl border-primary/10">
                  <SelectValue placeholder="Time per session" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 min</SelectItem>
                  <SelectItem value="20">20 min</SelectItem>
                  <SelectItem value="30">30 min</SelectItem>
                  <SelectItem value="45+">45+ min</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="height" className="font-bold flex items-center gap-2">
                <Ruler className="h-4 w-4 text-muted-foreground" /> Height (cm)
              </Label>
              <Input
                type="number"
                id="height"
                placeholder="175"
                className="rounded-xl border-primary/10"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="weight" className="font-bold flex items-center gap-2">
                <Weight className="h-4 w-4 text-muted-foreground" /> Weight (kg)
              </Label>
              <Input
                type="number"
                id="weight"
                placeholder="70"
                className="rounded-xl border-primary/10"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden bg-white">
        <CardHeader className="bg-accent/10 pb-6">
          <CardTitle className="text-xl font-bold font-headline flex items-center gap-2">
            <Heart className="h-5 w-5 text-accent" />
            Dietary Preferences
          </CardTitle>
          <CardDescription>Customize your meal recommendations and nutritional advice.</CardDescription>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          <div className="space-y-4">
            <Label className="font-bold">Preferences (Multi-select)</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {DIETARY_OPTIONS.map((option) => (
                <div key={option.id} className="flex items-center space-x-3 bg-secondary/30 p-3 rounded-xl hover:bg-secondary/50 transition-colors">
                  <Checkbox
                    id={option.id}
                    checked={formData.dietaryPreferences?.includes(option.id)}
                    onCheckedChange={() => handleDietaryToggle(option.id)}
                    className="border-primary/30 data-[state=checked]:bg-primary"
                  />
                  <Label htmlFor={option.id} className="text-sm font-medium cursor-pointer">
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-primary/10">
            <Label htmlFor="allergies" className="font-bold">Allergies (Optional)</Label>
            <Input
              id="allergies"
              placeholder="e.g. Peanuts, Dairy, Shellfish"
              className="rounded-xl border-primary/10"
              value={formData.allergies}
              onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-4 pt-4">
        <Button onClick={handleSave} className="flex-1 h-14 rounded-2xl text-lg font-bold shadow-lg shadow-primary/25 gap-2">
          <Save className="h-5 w-5" />
          Save Settings
        </Button>
        <Button variant="outline" onClick={handleReset} className="px-8 h-14 rounded-2xl text-lg font-bold border-2 gap-2 text-muted-foreground hover:text-destructive hover:border-destructive/20 hover:bg-destructive/5 transition-all">
          <RotateCcw className="h-5 w-5" />
          Reset
        </Button>
      </div>
    </div>
  );
}
