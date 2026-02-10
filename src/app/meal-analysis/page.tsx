"use client";

import { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Camera, 
  Upload, 
  Loader2, 
  CheckCircle2, 
  ArrowRight, 
  Utensils, 
  Activity, 
  HeartPulse,
  Zap,
  X,
  Trophy,
  BrainCircuit,
  HelpCircle,
  RefreshCcw
} from "lucide-react";
import { analyzeMeal, type AnalyzeMealOutput } from "@/ai/flows/analyze-meal-flow";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { usePoints } from "@/lib/state-store.tsx";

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
  const { toast } = useToast();
  const { addPoints } = usePoints();
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [result, setResult] = useState<AnalyzeMealOutput | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [currentQuizStep, setCurrentQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      reader.onloadend = () => {
        setImage(reader.result as string);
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

    try {
      const data = await analyzeMeal({ photoDataUri: image });
      setResult(data);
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
    setImage(null);
    setResult(null);
    setActiveStep(0);
    setIsAnalyzing(false);
    setShowQuiz(false);
    setQuizFinished(false);
    setCurrentQuizStep(0);
    setQuizAnswers([]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4 animate-in fade-in duration-700">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-black font-headline text-primary tracking-tight">NutriGuide Meal Lab</h1>
        <p className="text-muted-foreground text-lg">Upload your plate for scientific analysis and instant learning.</p>
      </div>

      {!result && !isAnalyzing ? (
        <Card className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2rem] overflow-hidden">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-6">
            {image ? (
              <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden shadow-2xl border-4 border-white">
                <img src={image} alt="Selected meal" className="object-cover w-full h-full" />
                <Button 
                  variant="destructive" 
                  size="icon" 
                  className="absolute top-2 right-2 rounded-full h-8 w-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImage(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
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
                {image ? "NutriGuide is ready to inspect your meal for balance and generate your quiz." : "Take a photo of your meal to get nutritional feedback and earn points."}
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
                <div className="h-48 relative">
                  <img src={image!} alt="Analyzed meal" className="w-full h-full object-cover" />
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
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <HeartPulse className="h-5 w-5 text-red-500" />
                    Health Assessment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-foreground/80">
                    {result.healthAssessment}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-none shadow-xl rounded-[2rem] bg-primary text-primary-foreground">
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
                </CardContent>
              </Card>
           </div>

           <div className="bg-accent/10 border-2 border-accent/20 rounded-[2rem] p-8 flex flex-col items-center gap-4 text-center">
              <BrainCircuit className="h-12 w-12 text-accent" />
              <div className="space-y-1">
                <h3 className="text-2xl font-black font-headline text-accent">Personalized Learning</h3>
                <p className="text-muted-foreground">Take a quick quiz based on this meal to earn 50 points!</p>
              </div>
              <Button size="lg" className="bg-accent hover:bg-accent/90 text-white rounded-xl px-12" onClick={() => setShowQuiz(true)}>
                Start Meal Quiz
                <Trophy className="ml-2 h-4 w-4" />
              </Button>
           </div>

           <div className="flex justify-center pt-4">
              <Button variant="outline" size="lg" className="rounded-xl px-12 border-primary/20 hover:bg-primary/5" onClick={reset}>
                Analyze Another Meal
              </Button>
           </div>
        </div>
      ) : result && showQuiz && (
        <div className="max-w-2xl mx-auto space-y-6 animate-in zoom-in-95 duration-500">
           {!quizFinished ? (
              <Card className="shadow-2xl border-primary/20 bg-white/80 backdrop-blur-md rounded-[2.5rem]">
                <CardHeader className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Badge variant="outline" className="px-3 py-1 border-primary/30 text-primary font-bold">
                      Meal Quiz: Question {currentQuizStep + 1} of {result.educationalQuiz.questions.length}
                    </Badge>
                  </div>
                  <div className="w-full h-2.5 bg-secondary/50 rounded-full overflow-hidden border">
                    <div 
                      className="h-full bg-primary transition-all duration-500 shadow-[0_0_10px_rgba(139,92,246,0.3)]" 
                      style={{ width: `${((currentQuizStep) / result.educationalQuiz.questions.length) * 100}%` }}
                    />
                  </div>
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
                      <span className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center mr-4 text-xs font-bold group-hover:bg-primary group-hover:text-white transition-colors">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="font-medium">{option}</span>
                    </Button>
                  ))}
                </CardContent>
              </Card>
           ) : (
              <Card className="text-center p-12 shadow-2xl border-primary/20 bg-white/90 backdrop-blur-xl rounded-[2.5rem] animate-in slide-in-from-bottom-4">
                <div className="mb-8 flex justify-center">
                   <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-150 animate-pulse" />
                      <div className="relative w-24 h-24 bg-primary rounded-3xl flex items-center justify-center shadow-lg transform rotate-3">
                         <Trophy className="w-12 h-12 text-white" />
                      </div>
                   </div>
                </div>
                
                <h2 className="text-4xl font-black font-headline mb-3 text-primary">Knowledge Gained!</h2>
                
                <div className="space-y-6 mb-10">
                  {result.educationalQuiz.questions.map((q, idx) => (
                    <div key={idx} className="bg-secondary/30 p-4 rounded-2xl text-left border border-white">
                      <div className="flex items-center gap-2 mb-2">
                        {quizAnswers[idx] === q.correctIndex ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                          <X className="h-5 w-5 text-red-500" />
                        )}
                        <span className="font-bold text-sm">{q.question}</span>
                      </div>
                      <p className="text-xs text-muted-foreground ml-7 leading-relaxed">
                        <span className="font-bold text-primary">Insight:</span> {q.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button onClick={() => setShowQuiz(false)} variant="outline" size="lg" className="rounded-xl px-8 border-2">
                    Review Analysis
                  </Button>
                  <Button onClick={reset} size="lg" className="rounded-xl px-10 shadow-lg shadow-primary/25">
                    Analyze Next Meal
                  </Button>
                </div>
              </Card>
           )}
        </div>
      )}
    </div>
  );
}
