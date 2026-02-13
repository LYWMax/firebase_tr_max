"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
  AlertCircle,
  Volume2,
  Utensils,
  Trash2,
  Plus,
  History,
  Check,
  FlaskConical,
  ExternalLink
} from "lucide-react";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton,
  SidebarMenuAction,
  SidebarProvider,
  SidebarFooter,
  useSidebar
} from "@/components/ui/sidebar";
import { 
  collection, 
  doc, 
  query, 
  orderBy, 
  limit, 
  serverTimestamp,
  Firestore,
  setDoc,
  addDoc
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
import { textToSpeech } from "@/ai/flows/text-to-speech";
import { analyzeMeal } from "@/ai/flows/analyze-meal-flow";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { usePoints } from "@/lib/state-store.tsx";
import { getUserProfile, formatUserProfileForAI } from "@/lib/user-profile";

function ChatInterface() {
  const { toast } = useToast();
  const { lastMeal, clearLastMeal, setLastMeal } = usePoints();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzingGenerated, setIsAnalyzingGenerated] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Initialize Anonymous Auth if not logged in
  useEffect(() => {
    if (!isAuthLoading && !user && !isLoggingIn) {
      setIsLoggingIn(true);
      initiateAnonymousSignIn(auth);
    }
  }, [user, isAuthLoading, auth, isLoggingIn]);

  // Firestore Sessions Query
  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'chatSessions'),
      orderBy('startTime', 'desc'),
      limit(20)
    );
  }, [firestore, user]);

  const { data: sessions, isLoading: isSessionsLoading } = useCollection(sessionsQuery);

  // Firestore Messages Query
  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !user || !activeSessionId) return null;
    return query(
      collection(firestore, 'users', user.uid, 'chatSessions', activeSessionId, 'messages'),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, user, activeSessionId]);

  const { data: messages } = useCollection(messagesQuery);

  // Set first session as active if none selected
  useEffect(() => {
    if (sessions && sessions.length > 0 && !activeSessionId) {
      setActiveSessionId(sessions[0].id);
    }
  }, [sessions, activeSessionId]);

  const createNewChat = async () => {
    if (!firestore || !user) return;
    
    const sessionId = Date.now().toString();
    const sessionRef = doc(firestore, 'users', user.uid, 'chatSessions', sessionId);
    
    const sessionData = {
      id: sessionId,
      userId: user.uid,
      title: 'New Coaching Session',
      startTime: new Date().toISOString(),
    };

    await setDoc(sessionRef, sessionData);
    setActiveSessionId(sessionId);

    // Initial bot message
    const messageId = Date.now().toString();
    const msgRef = doc(firestore, 'users', user.uid, 'chatSessions', sessionId, 'messages', messageId);
    await setDoc(msgRef, {
      id: messageId,
      sessionId: sessionId,
      userId: user.uid,
      timestamp: new Date().toISOString(),
      sender: 'bot',
      messageText: "Hi! I'm your NutriGuide coach. How can I help you today? You can ask me about workouts, nutrition, or upload a photo!"
    });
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
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveMessage = async (role: 'user' | 'bot', text: string, type: string = 'text', image?: string) => {
    if (!firestore || !user || !activeSessionId) return;
    
    const messageId = Date.now().toString();
    const msgRef = doc(firestore, 'users', user.uid, 'chatSessions', activeSessionId, 'messages', messageId);
    
    await setDoc(msgRef, {
      id: messageId,
      sessionId: activeSessionId,
      userId: user.uid,
      timestamp: new Date().toISOString(),
      sender: role,
      messageText: text,
      imageUrl: image || null
    });

    // Update session title if it's the first user message
    if (role === 'user' && sessions?.find(s => s.id === activeSessionId)?.title === 'New Coaching Session') {
      const sessionRef = doc(firestore, 'users', user.uid, 'chatSessions', activeSessionId);
      const title = text.slice(0, 30) + (text.length > 30 ? '...' : '');
      setDoc(sessionRef, { title }, { merge: true });
    }
  };

  const handleAddToMealPlan = async (msgId: string, imageUrl: string) => {
    if (!activeSessionId || !user) return;
    
    setIsAnalyzingGenerated(true);
    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);

    try {
      const result = await analyzeMeal({ 
        photoDataUri: imageUrl,
        userProfileContext: profileSummary
      });
      
      setLastMeal({
        ...result,
        id: Math.random().toString(36).substring(7),
        image: imageUrl,
        timestamp: Date.now()
      });

      toast({
        title: "Uploaded to Meal Lab ✅",
        description: "Analysis complete. View details in the dashboard.",
      });

      await saveMessage('bot', `I've analyzed that image! It looks like you've got ${result.detectedFoods.join(', ')}. I've added it to your Meal Plan dashboard.`);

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

  const handleGenerateImage = async () => {
    if (!input.trim() || !activeSessionId) return;

    const promptText = input;
    setInput('');
    await saveMessage('user', `Generate image: ${promptText}`);
    setIsGenerating(true);

    try {
      const result = await generateImage({ prompt: promptText });
      await saveMessage('bot', `I've generated this inspiration for: "${promptText}".`, 'generated', result.imageUrl);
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

    await saveMessage('user', currentInput, currentImage ? 'image' : 'text', currentImage || undefined);

    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);

    // Map history for Genkit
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
          mealContext: lastMeal,
          userProfileContext: profileSummary
        });
        botResponse = result.answer;
      }

      await saveMessage('bot', botResponse);
    } catch (error: any) {
      await saveMessage('bot', "Oops! Something went wrong.");
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] w-full overflow-hidden rounded-[2rem] border bg-white/50 backdrop-blur-sm shadow-2xl">
      <Sidebar className="border-r border-primary/10 bg-white/30 backdrop-blur-md hidden md:flex" collapsible="none">
        <SidebarHeader className="p-4 border-b border-primary/10">
          <Button onClick={createNewChat} className="w-full rounded-xl gap-2 font-bold shadow-lg shadow-primary/20">
            <Plus className="h-4 w-4" /> New Chat
          </Button>
        </SidebarHeader>
        <SidebarContent>
          <ScrollArea className="h-full">
            <SidebarMenu className="p-2 gap-1">
              {sessions?.map((s) => (
                <SidebarMenuItem key={s.id} className="group/menu-item">
                  <SidebarMenuButton 
                    isActive={activeSessionId === s.id}
                    onClick={() => setActiveSessionId(s.id)}
                    className={cn(
                      "rounded-xl h-12 px-3 transition-all",
                      activeSessionId === s.id ? "bg-primary/10 text-primary font-bold shadow-sm" : "hover:bg-primary/5"
                    )}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 opacity-50" />
                    <span className="truncate text-sm">{s.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {isSessionsLoading && (
                <div className="p-4 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-primary" /></div>
              )}
            </SidebarMenu>
          </ScrollArea>
        </SidebarContent>
        <SidebarFooter className="p-4 border-t border-primary/10">
          <div className="flex items-center gap-2 px-2">
             <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                <History className="h-4 w-4 text-accent" />
             </div>
             <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">Status</span>
                <span className="text-xs font-black">{user ? "Connected" : "Guest Mode"}</span>
             </div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <div className="flex-1 flex flex-col relative min-w-0">
        <div className="flex items-center justify-between p-4 border-b border-primary/10 bg-white/50 backdrop-blur-sm z-10">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-primary/10 rounded-lg">
                <Bot className="h-5 w-5 text-primary" />
             </div>
             <div>
                <h1 className="font-bold text-lg font-headline leading-none">
                  {sessions?.find(s => s.id === activeSessionId)?.title || "AI Coach"}
                </h1>
                <p className="text-xs text-muted-foreground mt-1">Cloud Sync Enabled</p>
             </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="max-w-3xl mx-auto space-y-6">
            {messages?.map((msg) => (
              <div key={msg.id} className={cn("flex w-full animate-in fade-in slide-in-from-bottom-2 duration-300", msg.sender === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "flex gap-3 max-w-[90%] md:max-w-[80%]",
                  msg.sender === 'user' ? "flex-row-reverse" : "flex-row"
                )}>
                  <div className={cn(
                    "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                    msg.sender === 'user' ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
                  )}>
                    {msg.sender === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                  </div>
                  <div className="space-y-2 flex flex-col">
                    {msg.imageUrl && (
                      <div className="relative rounded-2xl overflow-hidden shadow-lg border-4 border-white w-64 h-64">
                        <Image 
                          src={msg.imageUrl} 
                          alt="Content" 
                          fill 
                          className="object-cover" 
                          unoptimized={msg.imageUrl.startsWith('data:')}
                        />
                      </div>
                    )}
                    <div className={cn(
                      "p-4 rounded-[1.5rem] shadow-sm relative group/msg",
                      msg.sender === 'user' 
                        ? "bg-accent/5 border border-accent/20 rounded-tr-none text-right" 
                        : "bg-white border border-primary/10 rounded-tl-none"
                    )}>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.messageText}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {(isTyping || isGenerating || isAnalyzingGenerated) && (
              <div className="flex gap-3 justify-start items-center">
                 <div className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div className="bg-white p-4 rounded-[1.5rem] rounded-tl-none border border-primary/10 flex items-center gap-3 shadow-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground font-medium italic">
                      {isGenerating ? "Visualizing inspiration..." : isAnalyzingGenerated ? "Analyzing in Meal Lab..." : "NutriGuide is thinking..."}
                    </span>
                  </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-6 border-t bg-white/50 backdrop-blur-md">
          <div className="max-w-3xl mx-auto">
            {selectedImage && (
              <div className="mb-4 relative inline-block animate-in zoom-in duration-200">
                <div className="h-24 w-24 relative rounded-2xl border-4 border-primary/20 shadow-xl overflow-hidden">
                  <Image src={selectedImage} alt="Selected" fill className="object-cover" unoptimized={true} />
                </div>
                <button onClick={() => setSelectedImage(null)} className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 shadow-lg"><X className="h-3 w-3" /></button>
              </div>
            )}
            
            <div className="flex gap-3 items-end">
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageSelect} />
              <div className="flex gap-2 shrink-0">
                <Button variant="outline" size="icon" className="h-12 w-12 border-primary/20 rounded-2xl" onClick={() => fileInputRef.current?.click()}><ImageIcon className="h-6 w-6 text-primary" /></Button>
                <Button variant="outline" size="icon" className="h-12 w-12 border-accent/20 rounded-2xl" onClick={handleGenerateImage} disabled={isGenerating || isTyping}><Sparkles className="h-6 w-6 text-accent" /></Button>
              </div>
              <div className="relative flex-1">
                <Input
                  placeholder="Ask your AI coach anything..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  className="pr-12 bg-white/80 border-primary/10 h-12 rounded-2xl text-base"
                />
                <Button onClick={handleSend} disabled={isTyping || isGenerating || (!input.trim() && !selectedImage)} className="absolute right-1.5 top-1.5 h-9 w-9 p-0 rounded-xl">
                  <Send className="h-4 w-4" />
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
      <ChatInterface />
    </SidebarProvider>
  );
}
