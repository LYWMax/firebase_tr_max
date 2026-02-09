
"use client";

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trophy, Clock, CheckCircle2, ChevronRight, AlertCircle, RefreshCcw } from "lucide-react";
import { usePoints } from "@/lib/state-store";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Image from "next/image";

type Quiz = {
  id: string;
  title: string;
  description: string;
  points: number;
  time: string;
  image: string;
  questions: {
    question: string;
    options: string[];
    correct: number;
  }[];
};

const QUIZZES: Quiz[] = [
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
        correct: 2
      },
      {
        question: "What is the recommended daily intake of water for an average adult?",
        options: ["1 liter", "2-3 liters", "5 liters", "0.5 liters"],
        correct: 1
      },
      {
        question: "Which vitamin is primarily obtained from sunlight?",
        options: ["Vitamin C", "Vitamin A", "Vitamin D", "Vitamin B12"],
        correct: 2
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
        correct: 2
      },
      {
        question: "How long should you ideally rest between intense strength sets?",
        options: ["5 seconds", "30-90 seconds", "10 minutes", "None"],
        correct: 1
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
        correct: 1
      }
    ]
  }
];

export default function QuizzesPage() {
  const { addPoints } = usePoints();
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState<Set<string>>(new Set());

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
      const score = newAnswers.filter((ans, idx) => ans === activeQuiz?.questions[idx].correct).length;
      if (score === activeQuiz?.questions.length && !alreadyCompleted.has(activeQuiz.id)) {
        addPoints(activeQuiz.points);
        setAlreadyCompleted(prev => new Set(prev).add(activeQuiz.id));
      }
    }
  };

  if (activeQuiz) {
    const isFinished = answers.length === activeQuiz.questions.length;
    const score = answers.filter((ans, idx) => ans === activeQuiz.questions[idx].correct).length;
    const isPerfect = score === activeQuiz.questions.length;

    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
        <Button variant="ghost" onClick={() => setActiveQuiz(null)} className="mb-4">
          ← Back to Quizzes
        </Button>

        {!showResult ? (
          <Card className="shadow-lg border-primary/20">
            <CardHeader>
              <div className="flex justify-between items-center mb-2">
                <Badge variant="secondary">Question {currentQuestion + 1} of {activeQuiz.questions.length}</Badge>
                <div className="w-1/2 h-2 bg-secondary rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-300" 
                    style={{ width: `${((currentQuestion) / activeQuiz.questions.length) * 100}%` }}
                  />
                </div>
              </div>
              <CardTitle className="text-xl leading-snug">{activeQuiz.questions[currentQuestion].question}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeQuiz.questions[currentQuestion].options.map((option, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  className="w-full justify-start text-left h-auto py-4 px-6 hover:bg-primary/5 hover:border-primary border-2 transition-all"
                  onClick={() => handleAnswer(idx)}
                >
                  <span className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center mr-4 text-xs font-bold">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  {option}
                </Button>
              ))}
            </CardContent>
          </Card>
        ) : (
          <Card className="text-center p-8 shadow-xl border-primary/20">
            <div className="mb-6 flex justify-center">
              {isPerfect ? (
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center animate-bounce">
                  <Trophy className="w-10 h-10 text-primary" />
                </div>
              ) : (
                <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-10 h-10 text-accent" />
                </div>
              )}
            </div>
            <h2 className="text-3xl font-bold font-headline mb-2">
              {isPerfect ? "Perfect Score!" : "Good Effort!"}
            </h2>
            <p className="text-muted-foreground mb-6">
              You got {score} out of {activeQuiz.questions.length} questions correct.
            </p>
            {isPerfect && (
              <div className="bg-primary/10 p-4 rounded-xl mb-6 flex items-center justify-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <span className="font-bold text-primary">+{activeQuiz.points} Points Earned!</span>
              </div>
            )}
            <div className="flex gap-4 justify-center">
              <Button onClick={() => startQuiz(activeQuiz)} variant="outline">
                <RefreshCcw className="mr-2 h-4 w-4" /> Try Again
              </Button>
              <Button onClick={() => setActiveQuiz(null)}>
                Finish
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div>
        <h1 className="text-3xl font-bold font-headline mb-2">Fitness Quizzes</h1>
        <p className="text-muted-foreground">Test your knowledge and earn points to spend in the shop.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {QUIZZES.map((quiz) => (
          <Card key={quiz.id} className="overflow-hidden group hover:shadow-lg transition-all duration-300 flex flex-col border-none shadow-sm ring-1 ring-border">
            <div className="relative h-48 w-full overflow-hidden">
              <Image 
                src={quiz.image} 
                alt={quiz.title} 
                fill 
                className="object-cover group-hover:scale-110 transition-transform duration-500"
                data-ai-hint="fitness quiz"
              />
              <div className="absolute top-3 right-3">
                <Badge className="bg-white/90 text-primary hover:bg-white">{quiz.points} pts</Badge>
              </div>
            </div>
            <CardHeader>
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Clock className="h-3 w-3" />
                <span>{quiz.time}</span>
              </div>
              <CardTitle className="group-hover:text-primary transition-colors">{quiz.title}</CardTitle>
              <CardDescription>{quiz.description}</CardDescription>
            </CardHeader>
            <CardFooter className="mt-auto">
              <Button className="w-full group-hover:bg-accent group-hover:text-accent-foreground transition-colors" onClick={() => startQuiz(quiz)}>
                Start Quiz <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
