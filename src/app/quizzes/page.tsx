"use client";

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Clock, CheckCircle2, ChevronRight, AlertCircle, RefreshCcw, HelpCircle, Dumbbell, Sparkles, BrainCircuit, Loader2, XCircle } from "lucide-react";
import { usePoints } from "@/lib/state-store.tsx";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { generatePersonalizedQuiz } from "@/ai/flows/generate-personalized-quiz-flow";
import { formatUserProfileForAI, getUserProfile } from "@/lib/user-profile";
import Image from "next/image";
import { cn } from "@/lib/utils";

type QuizQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

type Quiz = {
  id: string;
  title: string;
  description: string;
  points: number;
  time: string;
  image?: string;
  questions: QuizQuestion[];
};

const STATIC_QUIZZES: Quiz[] = [
  {
    id: 'q1',
    title: 'Nutrition Fundamentals',
    description: 'Learn the basics of macros, micros, and calorie management.',
    points: 100,
    time: '5 min',
    image: PlaceHolderImages.find(img => img.id === 'quiz-nutrition')?.imageUrl || '',
    questions: [
      {
        question: "Which macronutrient provides the most energy per gram?",
        options: ["Carbohydrates", "Protein", "Fats", "Fiber"],
        correctIndex: 2,
        explanation: "Fats provide 9 calories per gram, while carbs and protein only provide 4."
      },
      {
        question: "What is the recommended daily intake of water for an average adult?",
        options: ["1 liter", "2-3 liters", "5 liters", "0.5 liters"],
        correctIndex: 1,
        explanation: "Most health experts recommend around 2-3 liters for maintaining optimal hydration."
      },
      {
        question: "Which vitamin is primarily obtained from sunlight?",
        options: ["Vitamin C", "Vitamin A", "Vitamin D", "Vitamin B12"],
        correctIndex: 2,
        explanation: "Your skin produces Vitamin D when exposed to UVB rays from the sun."
      }
    ]
  },
  {
    id: 'q2',
    title: 'Strength Training 101',
    description: 'Master the principles of muscle growth and recovery.',
    points: 150,
    time: '8 min',
    image: PlaceHolderImages.find(img => img.id === 'quiz-strength')?.imageUrl || '',
    questions: [
      {
        question: "What is hypertrophy?",
        options: ["Muscle loss", "Fat loss", "Muscle growth", "Joint inflammation"],
        correctIndex: 2,
        explanation: "Hypertrophy is the increase in volume of organ or tissue due to the enlargement of its component cells, specifically muscle fibers in this context."
      },
      {
        question: "How long should you ideally rest between intense strength sets?",
        options: ["5 seconds", "30-90 seconds", "10 minutes", "None"],
        correctIndex: 1,
        explanation: "Resting for 30-90 seconds allows enough ATP recovery for subsequent sets without cooling down."
      }
    ]
  },
  {
    id: 'q3',
    title: 'Yoga & Mobility',
    description: 'Understand flexibility and the mind-body connection.',
    points: 50,
    time: '3 min',
    image: PlaceHolderImages.find(img => img.id === 'quiz-yoga')?.imageUrl || '',
    questions: [
      {
        question: "Which yoga pose is commonly known as 'Adho Mukha Svanasana'?",
        options: ["Child's Pose", "Downward Facing Dog", "Tree Pose", "Warrior I"],
        correctIndex: 1,
        explanation: "This is one of the most widely recognized yoga poses, focusing on full body stretch and strengthening."
      }
    ]
  }
];

export default function QuizzesPage() {
  const { addPoints, meals } = usePoints();
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState<Set<string>>(new Set());
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateAIQuiz = async () => {
    if (meals.length === 0) {
      alert("You need at least one analyzed meal to generate a personalized quiz!");
      return;
    }

    setIsGenerating(true);
    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);
    
    const mealHistorySummary = meals.map(m => 
      `- ${new Date(m.timestamp).toLocaleDateString()}: ${m.detectedFoods.join(', ')} (${m.nutritionalEvaluation.protein} protein, ${m.nutritionalEvaluation.carbohydrates} carbs)`
    ).join('\n');

    try {
      const result = await generatePersonalizedQuiz({
        mealHistorySummary,
        userProfileContext: profileSummary
      });
      
      const newQuiz: Quiz = {
        ...result.quiz,
        points: 200,
        time: '5 min',
      };
      
      startQuiz(newQuiz);
    } catch (error) {
      console.error(error);
      alert("Failed to generate AI quiz. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const startQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setCurrentQuestion(0);
    setAnswers([]);
    setShowResult(false);
  };

  const handleAnswer = (optionIndex: number) => {
    const newAnswers = [...answers, optionIndex];
    setAnswers(newAnswers);

    if (currentQuestion < (activeQuiz?.questions.length || 0) - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setShowResult(true);
      const score = newAnswers.filter((ans, idx) => ans === activeQuiz?.questions[idx].correctIndex).length;
      if (score === activeQuiz?.questions.length && !alreadyCompleted.has(activeQuiz.id)) {
        addPoints(activeQuiz.points);
        setAlreadyCompleted(prev => new Set(prev).add(activeQuiz.id));
      }
    }
  };

  if (activeQuiz) {
    const score = answers.filter((ans, idx) => ans === activeQuiz.questions[idx].correctIndex).length;
    const isPerfect = score === activeQuiz.questions.length;

    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6 animate-in slide-in-from-bottom-4 duration-500">
        <Button variant="ghost" onClick={() => setActiveQuiz(null)} className="mb-4 hover:bg-primary/10">
          ← Back to Quizzes
        </Button>

        {!showResult ? (
          <Card className="shadow-2xl border-primary/20 bg-white/80 backdrop-blur-md">
            <CardHeader className="space-y-4">
              <div className="flex justify-between items-center">
                <Badge variant="outline" className="px-3 py-1 border-primary/30 text-primary font-bold">
                  Question {currentQuestion + 1} of {activeQuiz.questions.length}
                </Badge>
                <div className="flex items-center gap-2">
                   <HelpCircle className="h-4 w-4 text-muted-foreground" />
                   <span className="text-xs text-muted-foreground font-medium">Difficulty: Dynamic</span>
                </div>
              </div>
              <div className="w-full h-2.5 bg-secondary/50 rounded-full overflow-hidden border">
                <div 
                  className="h-full bg-primary transition-all duration-500 ease-out shadow-[0_0_10px_rgba(139,92,246,0.3)]" 
                  style={{ width: `${((currentQuestion) / activeQuiz.questions.length) * 100}%` }}
                />
              </div>
              <CardTitle className="text-2xl font-bold font-headline leading-tight pt-2">
                {activeQuiz.questions[currentQuestion].question}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 p-6 pt-0">
              {activeQuiz.questions[currentQuestion].options.map((option, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left h-auto py-5 px-6 border-2 transition-all duration-200 group relative overflow-hidden",
                    "hover:bg-primary/5 hover:border-primary/50 hover:shadow-md",
                    "active:scale-[0.98]"
                  )}
                  onClick={() => handleAnswer(idx)}
                >
                  <span className="z-10 w-10 h-10 rounded-xl bg-secondary flex items-center justify-center mr-4 text-sm font-bold group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="z-10 font-medium text-base">{option}</span>
                </Button>
              ))}
            </CardContent>
          </Card>
        ) : (
          <Card className="text-center p-12 shadow-2xl border-primary/20 bg-white/90 backdrop-blur-xl animate-in zoom-in-95 duration-500">
            <div className="mb-8 flex justify-center">
              {isPerfect ? (
                <div className="relative">
                   <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-150 animate-pulse" />
                   <div className="relative w-24 h-24 bg-primary rounded-3xl flex items-center justify-center shadow-lg transform rotate-3">
                      <Trophy className="w-12 h-12 text-white" />
                   </div>
                </div>
              ) : (
                <div className="w-24 h-24 bg-accent/10 rounded-3xl flex items-center justify-center border-2 border-accent/20">
                  <AlertCircle className="w-12 h-12 text-accent" />
                </div>
              )}
            </div>
            <h2 className="text-4xl font-black font-headline mb-3 tracking-tight">
              {isPerfect ? "Legendary!" : "Great Try!"}
            </h2>
            <p className="text-lg text-muted-foreground mb-4 max-w-sm mx-auto">
              You correctly answered {score} out of {activeQuiz.questions.length} questions.
            </p>

            <div className="space-y-4 mb-8 text-left max-w-md mx-auto">
              {activeQuiz.questions.map((q, idx) => {
                const isCorrect = answers[idx] === q.correctIndex;
                return (
                  <div key={idx} className={cn(
                    "p-4 rounded-xl text-sm border-l-4",
                    isCorrect ? "bg-green-50 border-green-500" : "bg-red-50 border-red-500"
                  )}>
                    <p className="font-bold mb-1">{q.question}</p>
                    <p className="text-xs text-muted-foreground italic">{q.explanation}</p>
                  </div>
                )
              })}
            </div>

            {isPerfect && (
              <div className="bg-primary/10 border border-primary/20 p-5 rounded-2xl mb-8 flex items-center justify-center gap-3 animate-bounce">
                <CheckCircle2 className="h-6 w-6 text-primary" />
                <span className="font-bold text-xl text-primary">+{activeQuiz.points} Points Gained!</span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={() => startQuiz(activeQuiz)} variant="outline" size="lg" className="rounded-xl px-8 border-2">
                <RefreshCcw className="mr-2 h-5 w-5" /> Retake Quiz
              </Button>
              <Button onClick={() => setActiveQuiz(null)} size="lg" className="rounded-xl px-10 shadow-lg shadow-primary/25">
                Back to Dashboard
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-700 py-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-8 bg-primary/5 rounded-[2.5rem] border border-primary/10">
        <div className="max-w-xl">
          <h1 className="text-4xl font-black font-headline mb-3 text-primary tracking-tight">Fitness Mastery</h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Put your knowledge to the test. Every correct quiz earns you points for premium rewards in the buddy shop.
          </p>
        </div>
        <div className="flex gap-4">
           <div className="p-4 bg-white rounded-2xl shadow-sm border text-center min-w-[100px]">
              <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Total Quizzes</p>
              <p className="text-2xl font-black">{STATIC_QUIZZES.length + (meals.length > 0 ? 1 : 0)}</p>
           </div>
           <div className="p-4 bg-white rounded-2xl shadow-sm border text-center min-w-[100px]">
              <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Max Reward</p>
              <p className="text-2xl font-black text-accent">200</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* AI Personalized Quiz Card */}
        {meals.length > 0 && (
          <Card className="overflow-hidden group hover:shadow-2xl transition-all duration-500 flex flex-col border-none shadow-md ring-2 ring-accent/20 bg-gradient-to-br from-accent/5 to-white relative">
            <div className="relative h-56 w-full overflow-hidden bg-accent/10 flex items-center justify-center p-8">
              <div className="relative">
                <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full scale-150 animate-pulse" />
                <BrainCircuit className="h-24 w-24 text-accent relative z-10" />
              </div>
              <div className="absolute top-4 right-4">
                <Badge className="bg-accent text-white border-none px-3 py-1 text-sm font-bold shadow-lg flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  200 PTS
                </Badge>
              </div>
            </div>
            <CardHeader className="p-6">
              <CardTitle className="text-2xl font-bold font-headline text-accent flex items-center gap-2">
                AI Daily Challenge
                <Sparkles className="h-5 w-5" />
              </CardTitle>
              <CardDescription className="text-base line-clamp-2 mt-2 leading-relaxed">
                A custom quiz generated specifically from your recent meal history. Test your real-world knowledge!
              </CardDescription>
            </CardHeader>
            <CardFooter className="p-6 mt-auto pt-0">
              <Button 
                className="w-full h-12 text-base font-bold rounded-xl shadow-md bg-accent hover:bg-accent/90 transition-all gap-2" 
                onClick={handleGenerateAIQuiz}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    Generate AI Quiz
                    <ChevronRight className="h-5 w-5" />
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        )}

        {STATIC_QUIZZES.map((quiz) => (
          <Card key={quiz.id} className="overflow-hidden group hover:shadow-2xl transition-all duration-500 flex flex-col border-none shadow-md ring-1 ring-primary/5 bg-white relative">
            <div className="relative h-56 w-full overflow-hidden bg-secondary/20">
              {quiz.image ? (
                <Image 
                  src={quiz.image} 
                  alt={quiz.title} 
                  fill 
                  className="object-cover group-hover:scale-110 transition-transform duration-700"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Dumbbell className="h-12 w-12 text-primary/20" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute top-4 right-4">
                <Badge className="bg-primary/90 text-white backdrop-blur-sm border-none px-3 py-1 text-sm font-bold shadow-lg">
                  {quiz.points} PTS
                </Badge>
              </div>
              <div className="absolute bottom-4 left-4 flex items-center gap-2 text-white/90 font-medium">
                 <Clock className="h-4 w-4" />
                 <span className="text-sm">{quiz.time}</span>
              </div>
            </div>
            <CardHeader className="p-6">
              <CardTitle className="text-2xl font-bold font-headline group-hover:text-primary transition-colors duration-300">
                {quiz.title}
              </CardTitle>
              <CardDescription className="text-base line-clamp-2 mt-2 leading-relaxed">
                {quiz.description}
              </CardDescription>
            </CardHeader>
            <CardFooter className="p-6 mt-auto pt-0">
              <Button 
                className="w-full h-12 text-base font-bold rounded-xl shadow-md group-hover:bg-primary group-hover:shadow-primary/25 transition-all" 
                onClick={() => startQuiz(quiz)}
              >
                Start Journey <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {meals.length === 0 && (
        <Card className="border-2 border-dashed border-accent/20 bg-accent/5 rounded-[2.5rem] p-12 text-center flex flex-col items-center gap-4">
          <BrainCircuit className="h-12 w-12 text-accent opacity-30" />
          <div className="max-w-md">
            <h3 className="text-xl font-bold font-headline text-accent">Unlock AI Quizzes</h3>
            <p className="text-sm text-muted-foreground">
              Analyze at least one meal to unlock personalized AI-generated quizzes based on your own diet!
            </p>
          </div>
          <Button variant="outline" className="rounded-xl border-accent/20 text-accent" asChild>
            <a href="/meal-analysis">Go to Meal Lab</a>
          </Button>
        </Card>
      )}
    </div>
  );
}
