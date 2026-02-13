
"use client";

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Camera, 
  Upload, 
  Loader2, 
  CheckCircle2, 
  XCircle,
  ArrowRight, 
  Utensils, 
  Activity, 
  HeartPulse,
  Zap,
  X,
  Trophy,
  BrainCircuit,
  MessageSquareShare,
  Info,
  FileText,
  AlignLeft,
  LayoutDashboard
} from "lucide-react";
import { analyzeMeal, type AnalyzeMealOutput } from "@/ai/flows/analyze-meal-flow";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { usePoints } from "@/lib/state-store.tsx";
import { getUserProfile, formatUserProfileForAI } from "@/lib/user-profile";

/**
 * Utility to compress data URIs to ensure they fit within storage limits.
 */
async function compressImage(dataUri: string, maxWidth = 800, quality = 0.7): Promise<string> {
  return new Promise((resolve) => {
    const img = new (window as any).Image();
    img.src = dataUri;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUri);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUri);
  });
}

type ProcessingStep = {
  id: number;
  label: string;
};

const STEPS: ProcessingStep[] = [
  { id: 1, label: "Detecting food items..." },
  { id: 2, label: "Estimating nutrition..." },
  { id: 3, label: "Evaluating healthiness..." },
  { id: 4, label: "Generating personalized quiz..." },
];

export default function MealAnalysisPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addPoints, setLastMeal, lastMeal, clearLastMeal } = usePoints();
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [result, setResult] = useState<AnalyzeMealOutput | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [currentQuizStep, setCurrentQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [assessmentView, setAssessmentView] = useState<'short' | 'detailed'>('short');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load from context on mount or context change
  useEffect(() => {
    if (lastMeal && !isAnalyzing && !result) {
      setResult(lastMeal);
      setImage(lastMeal.image || null);
    }
  }, [lastMeal, isAnalyzing, result]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAnalyzing && activeStep < STEPS.length) {
      interval = setInterval(() => {
        setActiveStep(prev => prev + 1);
      }, 1200);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing, activeStep]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const rawBase64 = reader.result as string;
        const compressed = await compressImage(rawBase64);
        setImage(compressed);
        setResult(null);
        setActiveStep(0);
        setShowQuiz(false);
        setQuizFinished(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartAnalysis = async () => {
    if (!image) return;

    setIsAnalyzing(true);
    setActiveStep(1);

    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);

    try {
      const data = await analyzeMeal({ 
        photoDataUri: image,
        userProfileContext: profileSummary
      });
      setResult(data);
      setLastMeal({
        ...data,
        id: Math.random().toString(36).substring(7),
        image,
        timestamp: Date.now()
      });
    } catch (error: any) {
      console.error(error);
      toast({
        title: "Analysis Failed",
        description: error.message || "Could not analyze the meal. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDiscussWithAI = () => {
    router.push('/chat');
  };

  const handleQuizAnswer = (index: number) => {
    const newAnswers = [...quizAnswers, index];
    setQuizAnswers(newAnswers);

    if (result && currentQuizStep < result.educationalQuiz.questions.length - 1) {
      setCurrentQuizStep(prev => prev + 1);
    } else {
      setQuizFinished(true);
      const score = newAnswers.filter((ans, idx) => ans === result?.educationalQuiz.questions[idx].correctIndex).length;
      if (score === result?.educationalQuiz.questions.length) {
        addPoints(50);
        toast({
          title: "Mastered!",
          description: "Perfect score! You've earned 50 points for learning about your meal.",
        });
      }
    }
  };

  const reset = () => {
    clearLastMeal();
    setImage(null);
    setResult(null);
    setActiveStep(0);
    setIsAnalyzing(false);
    setShowQuiz(false);
    setQuizFinished(false);
    setCurrentQuizStep(0);
    setQuizAnswers([]);
    setAssessmentView('short');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="text-left space-y-2">
          <h1 className="text-4xl font-black font-headline text-primary tracking-tight">NutriGuide Meal Lab</h1>
          <p className="text-muted-foreground text-lg">Scientific plate analysis and instant nutritional coaching.</p>
        </div>
        <Button 
          variant="outline" 
          className="rounded-xl border-primary/20 gap-2 h-10 font-bold"
          onClick={() => router.push('/meal-plan')}
        >
          <LayoutDashboard className="h-4 w-4" />
          Meal Dashboard
        </Button>
      </div>

      {!result && !isAnalyzing ? (
        <Card className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2rem] overflow-hidden">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-6">
            {image ? (
              <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden shadow-2xl border-4 border-white bg-muted">
                <Image 
                  src={image} 
                  alt="Selected meal" 
                  fill 
                  className="object-cover"
                  unoptimized={true}
                />
                <button 
                  className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-2 shadow-lg hover:bg-destructive/90 transition-all"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImage(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div 
                className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-10 w-10 text-primary" />
              </div>
            )}
            
            <div className="space-y-2">
              <h3 className="text-xl font-bold font-headline">{image ? "Ready to Analyze?" : "Select a Photo"}</h3>
              <p className="text-sm text-muted-foreground max-w-xs">
                Take a photo of your meal to get nutritional feedback and earn points.
              </p>
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleImageSelect}
            />

            <div className="flex gap-4">
              <Button 
                variant="outline" 
                className="rounded-xl px-8"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {image ? "Change Photo" : "Upload Image"}
              </Button>
              {image && (
                <Button 
                  className="rounded-xl px-8 shadow-lg shadow-primary/25"
                  onClick={handleStartAnalysis}
                >
                  Analyze Plate
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : isAnalyzing ? (
        <Card className="border-none shadow-2xl bg-white/80 backdrop-blur-md rounded-[2.5rem] p-12 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5" />
          <div className="relative z-10 flex flex-col items-center space-y-8">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full scale-150 animate-pulse" />
              <div className="w-24 h-24 bg-white rounded-3xl shadow-xl flex items-center justify-center">
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
              </div>
            </div>
            
            <div className="w-full max-w-xs space-y-4">
              {STEPS.map((step) => (
                <div 
                  key={step.id} 
                  className={cn(
                    "flex items-center gap-3 transition-all duration-500",
                    activeStep >= step.id ? "opacity-100 translate-x-0" : "opacity-30 -translate-x-4"
                  )}
                >
                  <div className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                    activeStep > step.id ? "bg-primary text-white" : "border-2 border-primary/30"
                  )}>
                    {activeStep > step.id ? <CheckCircle2 className="h-4 w-4" /> : <span className="text-[10px] font-bold">{step.id}</span>}
                  </div>
                  <span className={cn(
                    "text-sm font-medium",
                    activeStep === step.id ? "text-primary font-bold" : "text-muted-foreground"
                  )}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ) : result && !showQuiz ? (
        <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-700">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-1 overflow-hidden border-none shadow-xl rounded-[2rem]">
                <div className="h-48 relative w-full bg-muted flex items-center justify-center">
                  {image ? (
                    <Image 
                      src={image} 
                      alt="Analyzed meal" 
                      fill 
                      className="object-cover"
                      unoptimized={image.startsWith('data:')}
                    />
                  ) : (
                    <Utensils className="h-10 w-10 text-muted-foreground opacity-20" />
                  )}
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-bold flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-primary" />
                    Detected Foods
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {result.detectedFoods.map((food, i) => (
                      <Badge key={i} variant="secondary" className="rounded-lg px-3 py-1 bg-primary/5 text-primary border-primary/10">
                        {food}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2 border-none shadow-xl rounded-[2rem] bg-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-accent" />
                    Nutritional Evaluation
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Carbohydrates', value: result.nutritionalEvaluation.carbohydrates, color: 'bg-blue-500' },
                    { label: 'Protein', value: result.nutritionalEvaluation.protein, color: 'bg-orange-500' },
                    { label: 'Vegetables', value: result.nutritionalEvaluation.vegetables, color: 'bg-green-500' },
                  ].map((macro) => (
                    <div key={macro.label} className="bg-secondary/30 p-4 rounded-2xl text-center space-y-2">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground">{macro.label}</p>
                      <p className={cn(
                        "text-lg font-black",
                        macro.value === 'High' ? "text-primary" : macro.value === 'Moderate' ? "text-accent" : "text-muted-foreground"
                      )}>
                        {macro.value}
                      </p>
                      <div className="w-full h-1.5 bg-white rounded-full overflow-hidden">
                        <div 
                          className={cn("h-full", macro.color)} 
                          style={{ width: macro.value === 'High' ? '100%' : macro.value === 'Moderate' ? '60%' : '30%' }}
                        />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-xl rounded-[2rem] bg-gradient-to-br from-white to-primary/5">
                <CardHeader className="flex flex-col gap-4">
                  <CardTitle className="flex items-center gap-2">
                    <HeartPulse className="h-5 w-5 text-red-500" />
                    Health Assessment
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant={assessmentView === 'short' ? 'default' : 'outline'}
                      className="rounded-full px-4 h-8 text-xs font-bold gap-1.5"
                      onClick={() => setAssessmentView('short')}
                    >
                      <AlignLeft className="h-3 w-3" />
                      Key Points
                    </Button>
                    <Button 
                      size="sm" 
                      variant={assessmentView === 'detailed' ? 'default' : 'outline'}
                      className="rounded-full px-4 h-8 text-xs font-bold gap-1.5"
                      onClick={() => setAssessmentView('detailed')}
                    >
                      <FileText className="h-3 w-3" />
                      Detailed Summary
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="min-h-[120px]">
                  <div className="text-sm leading-relaxed text-foreground/80 animate-in fade-in duration-500">
                    {assessmentView === 'short' ? (
                      <ul className="space-y-2 list-disc pl-4">
                        {result.healthAssessment.short.map((point, idx) => (
                          <li key={idx} className="font-medium">{point}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>{result.healthAssessment.detailed}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-xl rounded-[2rem] bg-primary text-primary-foreground relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Zap className="w-24 h-24" />
                </div>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-white" />
                    Recommended Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.recommendedActions.map((action, i) => (
                    <div key={i} className="flex items-start gap-3 bg-white/10 p-3 rounded-xl border border-white/10">
                      <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                      <span className="text-sm font-medium">{action}</span>
                    </div>
                  ))}
                  <div className="pt-4 flex items-center gap-2 text-[10px] text-white/60 font-bold uppercase tracking-widest">
                    <Info className="h-3 w-3" />
                    Recommendations personalized using your Settings
                  </div>
                </CardContent>
              </Card>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <Card className="border-none shadow-xl rounded-[2rem] bg-accent/5 flex flex-col items-center justify-center p-8 text-center gap-4">
                <BrainCircuit className="h-10 w-10 text-accent" />
                <div className="space-y-1">
                  <h3 className="text-xl font-black font-headline text-accent">Personalized Quiz</h3>
                  <p className="text-xs text-muted-foreground">Test your knowledge for 50 pts!</p>
                </div>
                <Button className="bg-accent hover:bg-accent/90 w-full rounded-xl" onClick={() => setShowQuiz(true)}>
                  Start Meal Quiz
                </Button>
             </Card>

             <Card className="border-none shadow-xl rounded-[2rem] bg-primary/5 flex flex-col items-center justify-center p-8 text-center gap-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <MessageSquareShare className="h-8 w-8 text-primary" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black font-headline text-primary">Chat with Coach</h3>
                  <p className="text-xs text-muted-foreground">Discuss this meal with NutriGuide AI.</p>
                </div>
                <Button variant="outline" className="border-primary/20 text-primary w-full rounded-xl hover:bg-primary/10" onClick={handleDiscussWithAI}>
                  Talk to Coach
                </Button>
             </Card>
           </div>

           <div className="flex justify-center pt-4">
              <Button variant="ghost" className="rounded-xl px-12" onClick={reset}>
                Analyze Another Meal
              </Button>
           </div>
        </div>
      ) : result && showQuiz && (
        <div className="max-w-2xl mx-auto space-y-6 animate-in zoom-in-95 duration-500">
           {!quizFinished ? (
              <Card className="shadow-2xl border-primary/20 bg-white/80 backdrop-blur-md rounded-[2.5rem]">
                <CardHeader className="space-y-4">
                  <Badge variant="outline" className="px-3 py-1 border-primary/30 text-primary font-bold w-fit">
                    Meal Quiz: Q{currentQuizStep + 1}
                  </Badge>
                  <CardTitle className="text-2xl font-bold font-headline pt-2">
                    {result.educationalQuiz.questions[currentQuizStep].question}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 p-8 pt-0">
                  {result.educationalQuiz.questions[currentQuizStep].options.map((option, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      className="w-full justify-start text-left h-auto py-5 px-6 border-2 hover:bg-primary/5 hover:border-primary/50 rounded-2xl group transition-all"
                      onClick={() => handleQuizAnswer(idx)}
                    >
                      <span className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center mr-4 text-sm font-bold group-hover:bg-primary group-hover:text-white">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="font-medium">{option.replace(/^[A-Z][).]\s+/i, '')}</span>
                    </Button>
                  ))}
                </CardContent>
              </Card>
           ) : (
              <Card className="text-center p-12 shadow-2xl border-primary/20 bg-white/90 backdrop-blur-xl rounded-[2.5rem]">
                <Trophy className="w-16 h-16 text-primary mx-auto mb-6" />
                <h2 className="text-3xl font-black font-headline mb-3 text-primary">Knowledge Gained!</h2>
                <div className="space-y-4 mb-8">
                  {result.educationalQuiz.questions.map((q, idx) => {
                    const isCorrect = quizAnswers[idx] === q.correctIndex;
                    return (
                      <div key={idx} className={cn(
                        "p-4 rounded-xl text-left text-sm border-l-4 transition-all",
                        isCorrect ? "bg-green-500/5 border-green-500/50" : "bg-red-500/5 border-red-500/50"
                      )}>
                        <div className="flex items-center gap-3 mb-2">
                          {isCorrect ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                          )}
                          <p className="font-bold leading-tight">{q.question}</p>
                        </div>
                        
                        {!isCorrect && (
                          <div className="ml-8 mb-3 space-y-1">
                            <p className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Review</p>
                            <div className="flex flex-wrap gap-2 text-xs">
                              <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-md font-medium">
                                Your Pick: {q.options[quizAnswers[idx]].replace(/^[A-Z][).]\s+/i, '')}
                              </span>
                              <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-md font-medium">
                                Correct: {q.options[q.correctIndex].replace(/^[A-Z][).]\s+/i, '')}
                              </span>
                            </div>
                          </div>
                        )}
                        
                        <div className="ml-8 bg-white/50 p-3 rounded-lg border border-dashed">
                          <p className="text-xs text-muted-foreground leading-relaxed italic">{q.explanation}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-4 justify-center">
                  <Button onClick={() => setShowQuiz(false)} variant="outline" className="rounded-xl px-8">Review Analysis</Button>
                  <Button onClick={handleDiscussWithAI} className="rounded-xl px-8">Talk to Coach</Button>
                </div>
              </Card>
           )}
        </div>
      )}
    </div>
  );
}
