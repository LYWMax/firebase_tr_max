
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
import { chatbotAnswersFitnessQuestions } from "@/ai/flows/chatbot-answers-fitness-questions";
import { analyzeImage } from "@/ai/flows/chatbot-analyzes-uploaded-images";
import { generateImage } from "@/ai/flows/generate-image";
import { textToSpeech } from "@/ai/flows/text-to-speech";
import { analyzeMeal } from "@/ai/flows/analyze-meal-flow";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { usePoints } from "@/lib/state-store.tsx";
import { getUserProfile, formatUserProfileForAI } from "@/lib/user-profile";

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type?: 'text' | 'image' | 'generated' | 'error' | 'context-info';
  imagePreview?: string;
  audioUrl?: string;
  isAudioLoading?: boolean;
  isAddedToMealPlan?: boolean;
};

type ChatSession = {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
};

const STORAGE_KEY = 'nutriguide_chat_history';

function ChatInterface() {
  const { toast } = useToast();
  const { lastMeal, clearLastMeal, setLastMeal } = usePoints();
  
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzingGenerated, setIsAnalyzingGenerated] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
        } else {
          createNewChat();
        }
      } catch (e) {
        createNewChat();
      }
    } else {
      createNewChat();
    }
  }, []);

  // Save to local storage with quota management
  useEffect(() => {
    if (sessions.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
      } catch (e) {
        // Handle localStorage quota exceeded
        if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
          console.warn("localStorage quota exceeded, pruning chat images...");
          
          // Pruning strategy: Remove image data from non-active sessions
          const prunedSessions = sessions.map(s => {
            if (s.id === activeSessionId) return s; // Keep active session intact
            return {
              ...s,
              messages: s.messages.map(m => {
                // If it's a large base64 image, clear it to save space
                if (m.imagePreview?.startsWith('data:')) {
                  return { ...m, imagePreview: undefined, content: m.content + " (Image cleared to save space)" };
                }
                return m;
              })
            };
          });

          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prunedSessions));
          } catch (innerE) {
            // If still too large, keep only the most recent sessions
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prunedSessions.slice(0, 5)));
          }
        } else {
          console.error("Failed to save chat history", e);
        }
      }
    }
  }, [sessions, activeSessionId]);

  const activeSession = useMemo(() => 
    sessions.find(s => s.id === activeSessionId) || null,
  [sessions, activeSessionId]);

  const createNewChat = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Coaching Session',
      messages: [{ 
        id: '1', 
        role: 'assistant', 
        content: "Hi! I'm your NutriGuide coach. How can I help you today? You can ask me about workouts, nutrition, or upload a photo!" 
      }],
      createdAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSessions = sessions.filter(s => s.id !== id);
    setSessions(newSessions);
    if (activeSessionId === id) {
      if (newSessions.length > 0) {
        setActiveSessionId(newSessions[0].id);
      } else {
        createNewChat();
      }
    }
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
  }, [activeSession?.messages, isTyping, isGenerating, isAnalyzingGenerated]);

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

  const updateSessionMessages = (sessionId: string, newMessages: Message[]) => {
    setSessions(prev => prev.map(s => {
      if (s.id === sessionId) {
        let newTitle = s.title;
        const firstUserMsg = newMessages.find(m => m.role === 'user');
        if (s.title === 'New Coaching Session' && firstUserMsg) {
          newTitle = firstUserMsg.content.slice(0, 30) + (firstUserMsg.content.length > 30 ? '...' : '');
        }
        return { ...s, messages: newMessages, title: newTitle };
      }
      return s;
    }));
  };

  const handleAddToMealPlan = async (msgId: string, imageUrl: string) => {
    if (!activeSessionId) return;
    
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

      updateSessionMessages(activeSessionId, activeSession!.messages.map(m => 
        m.id === msgId ? { ...m, isAddedToMealPlan: true } : m
      ));

      toast({
        title: "Uploaded to Meal Lab ✅",
        description: "Analysis complete. You can now view the full details in the dashboard.",
      });

      const followUp: Message = {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: `I've analyzed that image! It looks like you've got ${result.detectedFoods.join(', ')}. I've added it to your Meal Plan dashboard for a detailed review.`
      };
      updateSessionMessages(activeSessionId, [...activeSession!.messages.map(m => 
        m.id === msgId ? { ...m, isAddedToMealPlan: true } : m
      ), followUp]);

    } catch (error: any) {
      console.error(error);
      toast({
        title: "Analysis Failed",
        description: "Could not process the analysis for this image.",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzingGenerated(false);
    }
  };

  const handlePlayAudio = async (msg: Message) => {
    if (msg.audioUrl) {
      const audio = new Audio(msg.audioUrl);
      audio.play();
      return;
    }

    if (!activeSessionId) return;

    updateSessionMessages(activeSessionId, activeSession!.messages.map(m => 
      m.id === msg.id ? { ...m, isAudioLoading: true } : m
    ));

    try {
      const result = await textToSpeech({ text: msg.content });
      updateSessionMessages(activeSessionId, activeSession!.messages.map(m => 
        m.id === msg.id ? { ...m, audioUrl: result.audioDataUri, isAudioLoading: false } : m
      ));
      const audio = new Audio(result.audioDataUri);
      audio.play();
    } catch (error: any) {
      console.error(error);
      updateSessionMessages(activeSessionId, activeSession!.messages.map(m => 
        m.id === msg.id ? { ...m, isAudioLoading: false } : m
      ));
      toast({
        title: "Audio Failed",
        description: "Could not generate speech for this message.",
        variant: "destructive"
      });
    }
  };

  const handleGenerateImage = async () => {
    if (!input.trim()) {
      toast({
        title: "Prompt Required",
        description: "Please describe the image you want to generate in the text field first.",
        variant: "destructive"
      });
      return;
    }

    if (!activeSessionId) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: `Generate image: ${input}`,
    };

    const newMessages = [...activeSession!.messages, userMsg];
    updateSessionMessages(activeSessionId, newMessages);
    
    const promptText = input;
    setInput('');
    setIsGenerating(true);

    try {
      const result = await generateImage({ prompt: promptText });
      
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `I've generated this inspiration for: "${promptText}". Would you like to analyze this and add it to your Meal Plan?`,
        type: 'generated',
        imagePreview: result.imageUrl
      };
      
      updateSessionMessages(activeSessionId, [...newMessages, assistantMsg]);
    } catch (error: any) {
      console.error(error);
      updateSessionMessages(activeSessionId, [...newMessages, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        type: 'error',
        content: error.message || "I couldn't generate that image right now."
      }]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || !activeSessionId) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      type: selectedImage ? 'image' : 'text',
      imagePreview: selectedImage || undefined
    };

    const newMessages = [...activeSession!.messages, userMsg];
    updateSessionMessages(activeSessionId, newMessages);

    const currentInput = input;
    const currentImage = selectedImage;
    setInput('');
    setSelectedImage(null);
    setIsTyping(true);

    const profile = getUserProfile();
    const profileSummary = formatUserProfileForAI(profile);

    try {
      let response: { answer?: string; feedback?: string };
      
      if (currentImage) {
        const result = await analyzeImage({
          imageDataUri: currentImage,
          additionalInstructions: currentInput
        });
        response = { answer: result.feedback };
      } else {
        const result = await chatbotAnswersFitnessQuestions({ 
          question: currentInput,
          mealContext: lastMeal,
          userProfileContext: profileSummary
        });
        response = { answer: result.answer };
      }

      updateSessionMessages(activeSessionId, [...newMessages, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.answer || "I'm sorry, I couldn't process that request."
      }]);
    } catch (error: any) {
      console.error(error);
      updateSessionMessages(activeSessionId, [...newMessages, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        type: 'error',
        content: "Oops! Something went wrong."
      }]);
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
              {sessions.map((s) => (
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
                  <SidebarMenuAction 
                    onClick={(e) => deleteSession(s.id, e)}
                    showOnHover
                    className="hover:text-destructive transition-colors"
                  >
                    <X className="h-4 w-4" />
                    <span className="sr-only">Delete session</span>
                  </SidebarMenuAction>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </ScrollArea>
        </SidebarContent>
        <SidebarFooter className="p-4 border-t border-primary/10">
          <div className="flex items-center gap-2 px-2">
             <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                <History className="h-4 w-4 text-accent" />
             </div>
             <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-muted-foreground">Stats</span>
                <span className="text-xs font-black">{sessions.length} Sessions</span>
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
                <h1 className="font-bold text-lg font-headline leading-none">{activeSession?.title}</h1>
                <p className="text-xs text-muted-foreground mt-1">NutriGuide AI Coach</p>
             </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/meal-plan">
              <Button variant="ghost" size="sm" className="rounded-lg text-xs gap-1.5 h-8 font-bold text-primary hover:bg-primary/5">
                <History className="h-3.5 w-3.5" />
                Meal History
              </Button>
            </Link>
          </div>
        </div>

        {lastMeal && (
          <div className="bg-primary/5 px-4 py-2 border-b border-primary/10 flex items-center justify-between animate-in slide-in-from-top duration-300">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border-2 border-white shadow-sm bg-muted flex items-center justify-center relative">
                {lastMeal.image ? (
                  <Image 
                    src={lastMeal.image} 
                    alt="Context meal" 
                    fill 
                    className="object-cover" 
                    unoptimized={lastMeal.image.startsWith('data:')}
                  />
                ) : (
                  <Utensils className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <div className="text-xs truncate">
                <p className="font-bold text-primary">Active Analysis</p>
                <p className="text-muted-foreground opacity-70 truncate">{lastMeal.detectedFoods.join(', ')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/meal-analysis">
                <Button variant="outline" size="sm" className="h-7 text-[10px] font-bold border-primary/20 rounded-lg">
                  View Full Report
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                onClick={clearLastMeal}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="max-w-3xl mx-auto space-y-6">
            {activeSession?.messages.map((msg) => (
              <div key={msg.id} className={cn("flex w-full animate-in fade-in slide-in-from-bottom-2 duration-300", msg.role === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "flex gap-3 max-w-[90%] md:max-w-[80%]",
                  msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}>
                  <div className={cn(
                    "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                    msg.role === 'user' ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
                  )}>
                    {msg.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                  </div>
                  <div className="space-y-2 flex flex-col">
                    {msg.imagePreview && (
                      <div className={cn(
                        "relative rounded-2xl overflow-hidden shadow-lg border-4 border-white",
                        msg.type === 'generated' ? "w-full aspect-square md:w-96 md:h-96" : "w-64 h-64"
                      )}>
                        <Image 
                          src={msg.imagePreview} 
                          alt="Content" 
                          fill 
                          className="object-cover" 
                          unoptimized={msg.imagePreview.startsWith('data:')}
                        />
                      </div>
                    )}
                    {msg.content && (
                      <div className={cn(
                        "p-4 rounded-[1.5rem] shadow-sm relative group/msg",
                        msg.role === 'user' 
                          ? "bg-accent/5 border border-accent/20 rounded-tr-none text-right" 
                          : msg.type === 'error'
                            ? "bg-destructive/10 border border-destructive/20 text-destructive rounded-tl-none flex items-start gap-2"
                            : "bg-white border border-primary/10 rounded-tl-none"
                      )}>
                        {msg.type === 'error' && <AlertCircle className="h-4 w-4 mt-1 shrink-0" />}
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        
                        {msg.type === 'generated' && !msg.isAddedToMealPlan && (
                           <div className="mt-4 flex flex-wrap gap-2 animate-in fade-in slide-in-from-top-1 duration-500">
                             <Button 
                                size="sm" 
                                className="h-8 rounded-lg bg-primary text-[10px] font-bold gap-1.5 shadow-md shadow-primary/20"
                                onClick={() => handleAddToMealPlan(msg.id, msg.imagePreview!)}
                                disabled={isAnalyzingGenerated}
                             >
                               {isAnalyzingGenerated ? <Loader2 className="h-3 w-3 animate-spin" /> : <FlaskConical className="h-3 w-3" />}
                               Analyze & Save
                             </Button>
                             <Button 
                                variant="outline" 
                                size="sm" 
                                className="h-8 rounded-lg text-[10px] font-bold border-primary/20"
                                onClick={() => updateSessionMessages(activeSessionId!, activeSession!.messages.map(m => m.id === msg.id ? {...m, isAddedToMealPlan: true} : m))}
                                disabled={isAnalyzingGenerated}
                             >
                               No thanks
                             </Button>
                           </div>
                        )}

                        {msg.isAddedToMealPlan && (
                          <div className="mt-3 flex flex-col gap-2">
                             <div className="flex items-center gap-1.5 text-primary text-[10px] font-bold bg-primary/5 px-2 py-1 rounded-md border border-primary/10 w-fit">
                                <Check className="h-3 w-3" />
                                Added to Meal Plan
                             </div>
                             <Link href="/meal-analysis">
                                <Button variant="outline" size="sm" className="h-8 rounded-lg text-[10px] font-bold border-primary/20 gap-1.5 hover:bg-primary/5">
                                   <ExternalLink className="h-3 w-3" />
                                   View Full Dashboard Report
                                </Button>
                             </Link>
                          </div>
                        )}

                        {msg.role === 'assistant' && msg.type !== 'error' && (
                          <div className="absolute -right-12 top-0 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 rounded-full hover:bg-primary/10"
                              onClick={() => handlePlayAudio(msg)}
                              disabled={msg.isAudioLoading}
                            >
                              {msg.isAudioLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                              ) : (
                                <Volume2 className="h-5 w-5 text-primary" />
                              )}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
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
                      {isGenerating ? "Visualizing inspiration..." : isAnalyzingGenerated ? "Analyzing in Meal Lab..." : "NutriGuide is typing..."}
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
                  <Image 
                    src={selectedImage} 
                    alt="Selected" 
                    fill 
                    className="object-cover" 
                    unoptimized={selectedImage.startsWith('data:')}
                  />
                </div>
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1.5 shadow-lg hover:bg-destructive/90 transition-all hover:scale-110"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            
            <div className="flex gap-3 items-end">
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleImageSelect}
              />
              <div className="flex gap-2 shrink-0">
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-12 w-12 border-primary/20 hover:bg-primary/5 hover:border-primary/40 rounded-2xl transition-all"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon className="h-6 w-6 text-primary" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="h-12 w-12 border-accent/20 hover:bg-accent/5 hover:border-accent/40 rounded-2xl transition-all"
                  onClick={handleGenerateImage}
                  disabled={isGenerating || isTyping || isAnalyzingGenerated}
                  title="Generate Inspiration Image"
                >
                  <Sparkles className="h-6 w-6 text-accent" />
                </Button>
              </div>
              <div className="relative flex-1">
                <Input
                  placeholder={selectedImage ? "Tell me about this image..." : lastMeal ? "Ask a question about your meal..." : "How can I help you today?"}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  className="pr-12 bg-white/80 border-primary/10 focus-visible:ring-primary h-12 rounded-2xl text-base shadow-inner"
                />
                <Button 
                  onClick={handleSend} 
                  disabled={isTyping || isGenerating || isAnalyzingGenerated || (!input.trim() && !selectedImage)} 
                  className="absolute right-1.5 top-1.5 h-9 w-9 p-0 rounded-xl shadow-md"
                >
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
