
"use client";

import { useState, useRef, useEffect } from 'react';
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
  Upload, 
  Loader2, 
  X,
  Sparkles,
  AlertCircle,
  Volume2,
  Utensils,
  Trash2
} from "lucide-react";
import { chatbotAnswersFitnessQuestions } from "@/ai/flows/chatbot-answers-fitness-questions";
import { analyzeImage } from "@/ai/flows/chatbot-analyzes-uploaded-images";
import { generateImage } from "@/ai/flows/generate-image";
import { textToSpeech } from "@/ai/flows/text-to-speech";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { usePoints } from "@/lib/state-store.tsx";

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type?: 'text' | 'image' | 'generated' | 'error' | 'context-info';
  imagePreview?: string;
  audioUrl?: string;
  isAudioLoading?: boolean;
};

export default function ChatPage() {
  const { toast } = useToast();
  const { lastMeal, clearLastMeal } = usePoints();
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: "Hi! I'm your NutriGuide coach. How can I help you today? You can ask me about workouts, nutrition, or upload a photo!" }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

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
  }, [messages, isTyping, isGenerating]);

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

  const handlePlayAudio = async (msg: Message) => {
    if (msg.audioUrl) {
      const audio = new Audio(msg.audioUrl);
      audio.play();
      return;
    }

    setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isAudioLoading: true } : m));

    try {
      const result = await textToSpeech({ text: msg.content });
      setMessages(prev => prev.map(m => 
        m.id === msg.id ? { ...m, audioUrl: result.audioDataUri, isAudioLoading: false } : m
      ));
      const audio = new Audio(result.audioDataUri);
      audio.play();
    } catch (error: any) {
      console.error(error);
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isAudioLoading: false } : m));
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

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: `Generate image: ${input}`,
    };

    setMessages(prev => [...prev, userMsg]);
    const promptText = input;
    setInput('');
    setIsGenerating(true);

    try {
      const result = await generateImage({ prompt: promptText });
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Here is the inspiration I generated for: "${promptText}"`,
        type: 'generated',
        imagePreview: result.imageUrl
      }]);
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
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
    if (!input.trim() && !selectedImage) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      type: selectedImage ? 'image' : 'text',
      imagePreview: selectedImage || undefined
    };

    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    setIsTyping(true);

    try {
      let response: { answer?: string; feedback?: string };
      
      if (selectedImage) {
        const result = await analyzeImage({
          imageDataUri: selectedImage,
          additionalInstructions: currentInput
        });
        response = { answer: result.feedback };
        setSelectedImage(null);
      } else {
        const result = await chatbotAnswersFitnessQuestions({ 
          question: currentInput,
          mealContext: lastMeal 
        });
        response = { answer: result.answer };
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.answer || "I'm sorry, I couldn't process that request."
      }]);
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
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
    <div className="max-w-4xl mx-auto h-[calc(100vh-10rem)] flex flex-col gap-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Bot className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-headline text-primary">NutriGuide AI</h1>
            <p className="text-xs text-muted-foreground">Expert guidance on training and nutrition</p>
          </div>
        </div>
      </div>

      <Card className="flex-1 overflow-hidden flex flex-col bg-white/50 backdrop-blur-sm shadow-xl border-primary/20">
        {lastMeal && (
          <div className="bg-primary/10 px-4 py-2 border-b border-primary/20 flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-8 h-8 rounded-md overflow-hidden shrink-0 border border-white">
                <img src={lastMeal.image} alt="Context meal" className="w-full h-full object-cover" />
              </div>
              <div className="text-[10px] truncate">
                <p className="font-bold text-primary">Discussing: {lastMeal.detectedFoods.slice(0, 2).join(', ')}...</p>
                <p className="text-muted-foreground opacity-70">Coach is reviewing this meal</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
              onClick={clearLastMeal}
              title="Clear meal context"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        )}

        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-6">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex w-full", msg.role === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "flex gap-3 max-w-[85%]",
                  msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}>
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm",
                    msg.role === 'user' ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
                  )}>
                    {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>
                  <div className="space-y-2 flex flex-col">
                    {msg.imagePreview && (
                      <div className={cn(
                        "relative rounded-xl overflow-hidden shadow-md border-2 border-white",
                        msg.type === 'generated' ? "w-full aspect-square md:w-80 md:h-80" : "w-48 h-48"
                      )}>
                        <img src={msg.imagePreview} alt="Content" className="object-cover w-full h-full" />
                      </div>
                    )}
                    {msg.content && (
                      <div className={cn(
                        "p-4 rounded-2xl shadow-sm relative group/msg",
                        msg.role === 'user' 
                          ? "bg-accent/10 border border-accent/20 rounded-tr-none" 
                          : msg.type === 'error'
                            ? "bg-destructive/10 border border-destructive/20 text-destructive rounded-tl-none flex items-start gap-2"
                            : "bg-white border border-primary/10 rounded-tl-none"
                      )}>
                        {msg.type === 'error' && <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />}
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        
                        {msg.role === 'assistant' && msg.type !== 'error' && (
                          <div className="absolute -right-10 top-0 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-full hover:bg-primary/10"
                              onClick={() => handlePlayAudio(msg)}
                              disabled={msg.isAudioLoading}
                            >
                              {msg.isAudioLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                              ) : (
                                <Volume2 className="h-4 w-4 text-primary" />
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
            {(isTyping || isGenerating) && (
              <div className="flex gap-3 justify-start items-center">
                 <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-primary/10 flex items-center gap-2 shadow-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-xs text-muted-foreground font-medium">
                      {isGenerating ? "Creating inspiration..." : "Coach is thinking..."}
                    </span>
                  </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-4 border-t bg-white/80 backdrop-blur-md">
          {selectedImage && (
            <div className="mb-4 relative inline-block">
              <img src={selectedImage} alt="Selected" className="h-20 w-20 object-cover rounded-lg border-2 border-primary/20 shadow-md" />
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-md hover:bg-destructive/90 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          
          <div className="flex gap-2 items-end">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleImageSelect}
            />
            <div className="flex gap-1 shrink-0">
              <Button 
                variant="outline" 
                size="icon" 
                className="h-10 w-10 border-primary/20 hover:bg-primary/5 hover:border-primary/40 rounded-xl"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon className="h-5 w-5 text-primary" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-10 w-10 border-accent/20 hover:bg-accent/5 hover:border-accent/40 rounded-xl"
                onClick={handleGenerateImage}
                disabled={isGenerating || isTyping}
                title="Generate Inspiration Image"
              >
                <Sparkles className="h-5 w-5 text-accent" />
              </Button>
            </div>
            <div className="relative flex-1">
              <Input
                placeholder={selectedImage ? "Describe this image..." : lastMeal ? "Ask about your meal..." : "Ask NutriGuide..."}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                className="pr-10 bg-secondary/30 border-none focus-visible:ring-primary h-10 rounded-xl"
              />
            </div>
            <Button onClick={handleSend} disabled={isTyping || isGenerating || (!input.trim() && !selectedImage)} className="h-10 px-4 rounded-xl shadow-lg">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
