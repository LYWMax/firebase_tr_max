
"use client";

import { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  MessageSquare, 
  Image as ImageIcon, 
  Send, 
  User, 
  Bot, 
  Loader2, 
  X,
  Sparkles,
  Utensils,
  Trash2,
  Plus,
  History,
  FlaskConical,
  LayoutDashboard,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton,
  SidebarMenuAction,
  SidebarProvider,
  SidebarFooter
} from "@/components/ui/sidebar";
import { 
  collection, 
  doc, 
  query, 
  orderBy, 
  limit, 
  setDoc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { 
  useUser, 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  initiateAnonymousSignIn,
  useAuth
} from '@/firebase';
import { chatbotAnswersFitnessQuestions } from "@/ai/flows/chatbot-answers-fitness-questions";
import { analyzeImage } from "@/ai/flows/chatbot-analyzes-uploaded-images";
import { generateImage } from "@/ai/flows/generate-image";
import { analyzeMeal } from "@/ai/flows/analyze-meal-flow";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { usePoints, type MealContextData } from "@/lib/state-store.tsx";
import { getUserProfile, formatUserProfileForAI } from "@/lib/user-profile";
import Image from 'next/image';

/**
 * Utility to compress data URIs to ensure they fit within Firestore's 1MB limit.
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

function ChatInterface() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isNewSessionRequested = searchParams.get('new') === 'true';
  const hasCreatedNewSession = useRef(false);

  const { lastMeal, setLastMeal, meals, clearLastMeal } = usePoints();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzingGenerated, setIsAnalyzingGenerated] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showMealContext, setShowMealContext] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isAuthLoading && !user && !isLoggingIn) {
      setIsLoggingIn(true);
      initiateAnonymousSignIn(auth);
    }
  }, [user, isAuthLoading, auth, isLoggingIn]);

  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'chatSessions'),
      orderBy('startTime', 'desc'),
      limit(20)
    );
  }, [firestore, user]);

  const { data: sessions, isLoading: isSessionsLoading } = useCollection(sessionsQuery);

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !user || !activeSessionId) return null;
    return query(
      collection(firestore, 'users', user.uid, 'chatSessions', activeSessionId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, user, activeSessionId]);

  const { data: messages } = useCollection(messagesQuery);

  const currentSession = sessions?.find(s => s.id === activeSessionId);

  // Derive the active meal context specifically for THIS session
  const activeMealContext = useMemo(() => {
    if (!currentSession || !currentSession.title.startsWith('Analysis:')) return null;
    
    // 1. Try to find a meal in history that matches the session title exactly
    const foundMeal = meals.find(m => `Analysis: ${m.detectedFoods[0]}` === currentSession.title);
    if (foundMeal) return foundMeal;
    
    // 2. Fallback to lastMeal if it matches the current session's identity
    if (lastMeal && `Analysis: ${lastMeal.detectedFoods[0]}` === currentSession.title) {
      return lastMeal;
    }
    
    return null;
  }, [currentSession, meals, lastMeal]);

  const shouldShowMealCard = mounted && activeMealContext;

  // Handle automatic new chat creation or selection of existing meal chat
  useEffect(() => {
    if (isNewSessionRequested && user && firestore && !isSessionsLoading && !hasCreatedNewSession.current) {
      hasCreatedNewSession.current = true;
      
      const mealTitle = lastMeal ? `Analysis: ${lastMeal.detectedFoods[0]}` : null;
      const existingSession = mealTitle ? sessions?.find(s => s.title === mealTitle) : null;

      if (existingSession) {
        setActiveSessionId(existingSession.id);
        router.replace('/chat');
      } else {
        createNewChat(lastMeal).then(() => {
          router.replace('/chat');
        });
      }
    }
  }, [isNewSessionRequested, user, firestore, router, sessions, isSessionsLoading, lastMeal]);

  useEffect(() => {
    if (sessions && sessions.length > 0 && !activeSessionId && !isNewSessionRequested) {
      setActiveSessionId(sessions[0].id);
    }
  }, [sessions, activeSessionId, isNewSessionRequested]);

  const createNewChat = async (mealToUse: MealContextData | null = null) => {
    if (!firestore || !user) return;
    
    const sessionId = Date.now().toString();
    const sessionRef = doc(firestore, 'users', user.uid, 'chatSessions', sessionId);
    
    const profile = getUserProfile();
    const greeting = mealToUse 
      ? `Hi! I've loaded your analysis for the ${mealToUse.detectedFoods.join(', ')}. How can I help you optimize this meal for your ${profile.goal.replace('_', ' ')} goals?`
      : "Hi! I'm your NutriGuide coach. How can I help you today? You can ask me about workouts, nutrition, or upload a photo!";

    const sessionData = {
      id: sessionId,
      userId: user.uid,
      title: mealToUse ? `Analysis: ${mealToUse.detectedFoods[0]}` : 'New Coaching Session',
      startTime: new Date().toISOString(),
    };

    await setDoc(sessionRef, sessionData);
    setActiveSessionId(sessionId);

    const messageId = Date.now().toString();
    const msgRef = doc(firestore, 'users', user.uid, 'chatSessions', sessionId, 'messages', messageId);
    await setDoc(msgRef, {
      id: messageId,
      sessionId: sessionId,
      userId: user.uid,
      timestamp: new Date().toISOString(),
      sender: 'bot',
      messageText: greeting
    });
  };

  const deleteSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (!firestore || !user) return;
    const sessionRef = doc(firestore, 'users', user.uid, 'chatSessions', sessionId);
    await deleteDoc(sessionRef);
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
    toast({ title: "Session deleted" });
  };

  const startEditing = (s: any) => {
    setEditingSessionId(s.id);
    setEditingTitle(s.title);
  };

  const saveRename = async (sessionId: string) => {
    if (!firestore || !user || !editingTitle.trim()) {
      setEditingSessionId(null);
      return;
    }
    const sessionRef = doc(firestore, 'users', user.uid, 'chatSessions', sessionId);
    await updateDoc(sessionRef, { title: editingTitle.trim() });
    setEditingSessionId(null);
    toast({ title: "Session renamed" });
  };

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, isGenerating, isAnalyzingGenerated]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const rawBase64 = reader.result as string;
        const compressed = await compressImage(rawBase64);
        setSelectedImage(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveMessage = async (role: 'user' | 'bot', text: string, image?: string) => {
    if (!firestore || !user || !activeSessionId) return;
    
    let processedImage = image;
    if (image && image.startsWith('data:') && image.length > 500000) {
      processedImage = await compressImage(image);
    }
    
    const messageId = Date.now().toString();
    const msgRef = doc(firestore, 'users', user.uid, 'chatSessions', activeSessionId, 'messages', messageId);
    
    await setDoc(msgRef, {
      id: messageId,
      sessionId: activeSessionId,
      userId: user.uid,
      timestamp: new Date().toISOString(),
      sender: role,
      messageText: text,
      imageUrl: processedImage || null
    });

    if (role === 'user' && sessions?.find(s => s.id === activeSessionId)?.title === 'New Coaching Session') {
      const sessionRef = doc(firestore, 'users', user.uid, 'chatSessions', activeSessionId);
      const title = text.slice(0, 30) + (text.length > 30 ? '...' : '');
      updateDoc(sessionRef, { title });
    }
    return messageId;
  };

  const handleAddToMealPlan = async (imageUrl: string, messageId: string) => {
    if (!activeSessionId || !user || !firestore) return;
    
    setIsAnalyzingGenerated(true);
    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);

    try {
      const result = await analyzeMeal({ 
        photoDataUri: imageUrl,
        userProfileContext: profileSummary
      });
      
      const mealData: MealContextData = {
        ...result,
        id: Math.random().toString(36).substring(7),
        image: imageUrl,
        timestamp: Date.now()
      };
      
      setLastMeal(mealData);

      const msgRef = doc(firestore, 'users', user.uid, 'chatSessions', activeSessionId, 'messages', messageId);
      await updateDoc(msgRef, {
        imageAnalysisResult: result.healthAssessment.short[0],
        mealId: mealData.id
      });

      toast({
        title: "Analysis Complete!",
        description: "You can now view the full nutritional report.",
      });

      await saveMessage('bot', `Great! I've analyzed that meal. It looks like it has ${result.detectedFoods.join(', ')}. You can see the full dashboard breakdown or ask me questions about it here.`);

    } catch (error: any) {
      console.error(error);
      toast({
        title: "Analysis Failed",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzingGenerated(false);
    }
  };

  const handleViewFullReport = (message: any) => {
    const meal = meals.find(m => m.id === message.mealId || m.image === message.imageUrl);
    
    if (!meal) {
      toast({
        title: "Report Unavailable",
        description: "This meal analysis is no longer accessible or has been deleted from your dashboard.",
        variant: "destructive"
      });
      return;
    }

    setLastMeal(meal);
    router.push('/meal-analysis');
  };

  const handleGenerateImage = async () => {
    if (!input.trim() || !activeSessionId) return;

    const promptText = input;
    setInput('');
    await saveMessage('user', `Visualize: ${promptText}`);
    setIsGenerating(true);

    try {
      const result = await generateImage({ prompt: promptText });
      const compressedUrl = await compressImage(result.imageUrl);
      await saveMessage('bot', `Here is your visual inspiration for: "${promptText}".`, compressedUrl);
    } catch (error: any) {
      await saveMessage('bot', error.message || "I couldn't generate that image right now.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || !activeSessionId || !user) return;

    const currentInput = input;
    const currentImage = selectedImage;
    setInput('');
    setSelectedImage(null);
    setIsTyping(true);

    await saveMessage('user', currentInput, currentImage || undefined);

    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);

    const history = messages?.map(m => ({
      role: m.sender === 'user' ? 'user' as const : 'model' as const,
      content: m.messageText
    })).slice(-10) || [];

    try {
      let botResponse = "";
      if (currentImage) {
        const result = await analyzeImage({
          imageDataUri: currentImage,
          additionalInstructions: currentInput
        });
        botResponse = result.feedback;
      } else {
        const result = await chatbotAnswersFitnessQuestions({ 
          question: currentInput,
          history: history,
          mealContext: activeMealContext,
          userProfileContext: profileSummary
        });
        botResponse = result.answer;
      }

      await saveMessage('bot', botResponse);
    } catch (error: any) {
      await saveMessage('bot', "I'm having trouble connecting right now.");
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] w-full overflow-hidden rounded-[2.5rem] border bg-white/40 backdrop-blur-xl shadow-2xl">
      <Sidebar className="border-r border-primary/10 bg-white/20 hidden md:flex" collapsible="none">
        <SidebarHeader className="p-6 border-b border-primary/5">
          <Button onClick={() => createNewChat(null)} className="w-full h-12 rounded-2xl gap-2 font-black shadow-xl shadow-primary/20">
            <Plus className="h-5 w-5" /> New Session
          </Button>
        </SidebarHeader>
        <SidebarContent>
          <ScrollArea className="h-full">
            <SidebarMenu className="p-4 gap-2">
              {sessions?.map((s) => (
                <SidebarMenuItem key={s.id} className="group/menu-item relative">
                  {editingSessionId === s.id ? (
                    <div className="px-2 py-1">
                      <Input
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveRename(s.id);
                          if (e.key === 'Escape') setEditingSessionId(null);
                        }}
                        onBlur={() => saveRename(s.id)}
                        autoFocus
                        className="h-10 rounded-xl border-primary/20 bg-white focus-visible:ring-primary/20"
                      />
                    </div>
                  ) : (
                    <>
                      <SidebarMenuButton 
                        isActive={activeSessionId === s.id}
                        onClick={() => setActiveSessionId(s.id)}
                        onDoubleClick={() => startEditing(s)}
                        className={cn(
                          "rounded-2xl h-14 px-4 transition-all duration-300",
                          activeSessionId === s.id ? "bg-primary/15 text-primary font-black shadow-inner" : "hover:bg-primary/5"
                        )}
                        tooltip="Double click to rename"
                      >
                        <MessageSquare className="h-4 w-4 shrink-0 opacity-50" />
                        <span className="truncate text-sm">{s.title}</span>
                      </SidebarMenuButton>
                      <SidebarMenuAction 
                        onClick={(e) => deleteSession(e, s.id)}
                        className="opacity-0 group-hover/menu-item:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-4 w-4 text-destructive/50 hover:text-destructive" />
                      </SidebarMenuAction>
                    </>
                  )}
                </SidebarMenuItem>
              ))}
              {isSessionsLoading && (
                <div className="p-4 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary opacity-20" /></div>
              )}
            </SidebarMenu>
          </ScrollArea>
        </SidebarContent>
        <SidebarFooter className="p-6 border-t border-primary/5">
          <div className="flex items-center gap-3 px-2">
             <div className="w-10 h-10 rounded-2xl bg-accent/20 flex items-center justify-center">
                <History className="h-5 w-5 text-accent" />
             </div>
             <div className="flex flex-col">
                <span className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">Status</span>
                <span className="text-xs font-bold">{user ? "Cloud Sync ON" : "Connecting..."}</span>
             </div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <div className="flex-1 flex flex-col relative min-w-0 bg-gradient-to-b from-transparent to-white/30">
        <div className="flex items-center justify-between p-6 border-b border-primary/5 bg-white/40 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
             <div className="p-3 bg-primary/10 rounded-2xl">
                <Bot className="h-6 w-6 text-primary" />
             </div>
             <div>
                <h1 className="font-black text-xl font-headline leading-tight">
                  {currentSession?.title || "AI Coaching"}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                   <Badge variant="outline" className="text-[10px] uppercase font-bold text-green-600 bg-green-50 border-green-100">Live AI</Badge>
                   {shouldShowMealCard && <Badge variant="outline" className="text-[10px] uppercase font-bold text-primary bg-primary/5 border-primary/10">Meal Context Active</Badge>}
                </div>
             </div>
          </div>
          <div className="flex items-center gap-3">
             <Button 
                variant="outline" 
                size="sm" 
                onClick={() => router.push('/meal-analysis')}
                className="hidden sm:flex rounded-xl font-bold border-primary/20 text-primary gap-2"
             >
                <LayoutDashboard className="h-4 w-4" />
                Meal Lab
             </Button>
             <Button 
                variant="outline" 
                size="sm" 
                onClick={() => router.push('/meal-plan')}
                className="hidden sm:flex rounded-xl font-bold border-accent/20 text-accent gap-2"
             >
                <Utensils className="h-4 w-4" />
                Meal Plan
             </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6" ref={scrollAreaRef}>
          <div className="max-w-3xl mx-auto space-y-8">
            {shouldShowMealCard && (
              <div className="animate-in slide-in-from-top-4 duration-500">
                <Card className="border-primary/20 bg-primary/5 rounded-[1.5rem] overflow-hidden">
                  <div className="p-4 flex items-center justify-between bg-primary/10">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="h-4 w-4 text-primary" />
                      <span className="text-sm font-black text-primary uppercase tracking-wider">Active Meal Context</span>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-full" onClick={() => setShowMealContext(!showMealContext)}>
                        {showMealContext ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 rounded-full hover:bg-destructive/10 hover:text-destructive" onClick={() => clearLastMeal()}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {showMealContext && (
                    <CardContent className="p-4 flex gap-4">
                      {activeMealContext.image && (
                        <div className="h-20 w-20 relative rounded-xl overflow-hidden shrink-0 border-2 border-white shadow-sm">
                          <Image src={activeMealContext.image} alt="Context" fill className="object-cover" unoptimized />
                        </div>
                      )}
                      <div className="space-y-1">
                        <p className="font-bold text-sm text-primary leading-tight">Discussing: {activeMealContext.detectedFoods.join(', ')}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2 italic">"{activeMealContext.healthAssessment.short[0]}"</p>
                        <Button variant="link" className="p-0 h-auto text-[10px] font-bold uppercase tracking-widest gap-1" onClick={() => router.push('/meal-analysis')}>
                          View Dashboard <ArrowRight className="h-2.5 w-2.5" />
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>
              </div>
            )}

            {messages?.map((msg) => (
              <div key={msg.id} className={cn("flex w-full animate-in fade-in slide-in-from-bottom-4 duration-500", msg.sender === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "flex gap-4 max-w-[85%] md:max-w-[75%]",
                  msg.sender === 'user' ? "flex-row-reverse" : "flex-row"
                )}>
                  <div className={cn(
                    "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-lg border-2",
                    msg.sender === 'user' ? "bg-accent border-accent/20 text-white" : "bg-primary border-primary/20 text-white"
                  )}>
                    {msg.sender === 'user' ? <User className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
                  </div>
                  <div className="space-y-3 flex flex-col items-start">
                    {msg.imageUrl && (
                      <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white aspect-square w-72 md:w-80 group/img">
                        <Image 
                          src={msg.imageUrl} 
                          alt="AI Content" 
                          fill 
                          className="object-cover transition-transform duration-700 group-hover/img:scale-110" 
                          unoptimized={true}
                        />
                      </div>
                    )}
                    
                    <div className={cn(
                      "p-5 rounded-[2rem] shadow-sm relative",
                      msg.sender === 'user' 
                        ? "bg-accent/5 border border-accent/20 rounded-tr-none text-right" 
                        : "bg-white border border-primary/10 rounded-tl-none"
                    )}>
                      <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap font-medium">{msg.messageText}</p>
                    </div>

                    {msg.imageUrl && (
                       <Card className="w-full border-none shadow-xl bg-primary/5 rounded-[2rem] overflow-hidden animate-in fade-in zoom-in duration-500">
                         <CardContent className="p-6 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                               <div className="p-3 bg-primary/10 rounded-2xl">
                                  {msg.imageAnalysisResult ? <LayoutDashboard className="h-6 w-6 text-primary" /> : <Utensils className="h-6 w-6 text-primary" />}
                               </div>
                               <div>
                                  <p className="font-black text-sm text-primary">{msg.imageAnalysisResult ? "Analysis Ready!" : "Found a meal?"}</p>
                                  <p className="text-xs text-muted-foreground">{msg.imageAnalysisResult ? "View your detailed nutritional dashboard." : "Analyze this image for nutritional stats."}</p>
                               </div>
                            </div>
                            {msg.imageAnalysisResult ? (
                              <Button 
                                size="sm" 
                                onClick={() => handleViewFullReport(msg)}
                                className="rounded-xl font-bold bg-primary shadow-lg shadow-primary/25 gap-2"
                              >
                                <LayoutDashboard className="h-4 w-4" />
                                View Full Report
                              </Button>
                            ) : (
                              <Button 
                                size="sm" 
                                onClick={() => handleAddToMealPlan(msg.imageUrl!, msg.id)}
                                className="rounded-xl font-bold bg-primary shadow-lg shadow-primary/25 gap-2"
                                disabled={isAnalyzingGenerated}
                              >
                                {isAnalyzingGenerated ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
                                Start Analysis
                              </Button>
                            )}
                         </CardContent>
                       </Card>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {(isTyping || isGenerating || isAnalyzingGenerated) && (
              <div className="flex gap-4 justify-start items-center">
                 <div className="w-11 h-11 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg border-2 border-primary/20">
                    <Bot className="h-6 w-6" />
                  </div>
                  <div className="bg-white p-5 rounded-[2rem] rounded-tl-none border border-primary/10 flex items-center gap-4 shadow-xl">
                    <div className="flex gap-1">
                       <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                       <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                       <span className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                    </div>
                    <span className="text-sm text-muted-foreground font-black uppercase tracking-widest italic">
                      {isGenerating ? "Visualizing..." : isAnalyzingGenerated ? "Analyzing Lab Data..." : "NutriGuide is thinking..."}
                    </span>
                  </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-8 bg-white/60 backdrop-blur-xl border-t border-primary/5">
          <div className="max-w-3xl mx-auto">
            {selectedImage && (
              <div className="mb-6 relative inline-block animate-in zoom-in duration-300">
                <div className="h-32 w-32 relative rounded-[2rem] border-4 border-primary/20 shadow-2xl overflow-hidden">
                  <Image src={selectedImage} alt="Selection" fill className="object-cover" unoptimized={true} />
                </div>
                <button 
                  onClick={() => setSelectedImage(null)} 
                  className="absolute -top-3 -right-3 bg-destructive text-white rounded-full p-2 shadow-xl hover:scale-110 transition-transform"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            
            <div className="flex gap-4 items-end">
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageSelect} />
              <div className="flex gap-3 shrink-0">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-14 w-14 border-primary/10 rounded-[1.5rem] bg-white hover:bg-primary/5 transition-all shadow-sm" 
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon className="h-6 w-6 text-primary" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-14 w-14 border-accent/10 rounded-[1.5rem] bg-white hover:bg-accent/5 transition-all shadow-sm" 
                  onClick={handleGenerateImage} 
                  disabled={isGenerating || isTyping}
                >
                  <Sparkles className="h-6 w-6 text-accent" />
                </Button>
              </div>
              <div className="relative flex-1 group">
                <Input
                  placeholder={shouldShowMealCard ? `Ask me about the ${activeMealContext?.detectedFoods[0]}!` : "Chat with your coach or generate inspiration..."}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  className="pr-16 bg-white border-primary/10 h-14 rounded-[1.5rem] text-lg font-medium shadow-inner transition-all focus:ring-4 focus:ring-primary/10"
                />
                <Button 
                  onClick={handleSend} 
                  disabled={isTyping || isGenerating || (!input.trim() && !selectedImage)} 
                  className="absolute right-2 top-2 h-10 w-10 p-0 rounded-2xl shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <SidebarProvider>
      <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
        <ChatInterface />
      </Suspense>
    </SidebarProvider>
  );
}
