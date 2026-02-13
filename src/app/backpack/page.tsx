
"use client";

import { usePoints } from "@/lib/state-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, Ticket, Calendar, Copy, CheckCircle2, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

export default function BackpackPage() {
  const { vouchers } = usePoints();
  const { toast } = useToast();

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Code Copied!",
      description: "Claim code copied to clipboard.",
    });
  };

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-primary/10 rounded-xl">
                <Briefcase className="h-6 w-6 text-primary" />
             </div>
             <h1 className="text-4xl font-black font-headline text-primary tracking-tight">Voucher Backpack</h1>
          </div>
          <p className="text-muted-foreground text-lg">Your collection of earned and redeemed fitness rewards.</p>
        </div>
        <Link href="/shop">
          <Button variant="outline" className="rounded-xl px-6 h-12 border-primary/20 gap-2">
            <ShoppingBag className="h-5 w-5" />
            Get More Rewards
          </Button>
        </Link>
      </div>

      {vouchers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vouchers.map((v) => (
            <Card key={v.id} className="overflow-hidden border-none shadow-xl rounded-[2rem] bg-white group hover:scale-[1.02] transition-all">
              <div className="h-40 relative bg-secondary/20">
                {v.image ? (
                  <Image src={v.image} alt={v.name} fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Ticket className="h-10 w-10 text-primary/20" />
                  </div>
                )}
                <div className="absolute top-4 right-4">
                  <Badge className="bg-white/90 text-primary border-none font-bold backdrop-blur-sm shadow-sm">
                    {v.category}
                  </Badge>
                </div>
              </div>
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-bold font-headline">{v.name}</CardTitle>
                <CardDescription className="text-xs line-clamp-1">{v.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    Redeemed: {new Date(v.redeemedAt).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1.5 text-green-600">
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </div>
                </div>

                <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex flex-col gap-2 items-center">
                  <span className="text-[10px] uppercase font-bold text-primary/60">Claim Code</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-black font-code text-primary tracking-widest">{v.code}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-full hover:bg-primary/10 text-primary"
                      onClick={() => copyCode(v.code)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                <p className="text-[10px] text-center text-muted-foreground italic">
                  Show this code at participating locations to claim.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-[2.5rem] p-20 text-center flex flex-col items-center gap-6">
          <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center">
             <Ticket className="h-10 w-10 text-primary opacity-30" />
          </div>
          <div className="space-y-2 max-w-sm">
            <h3 className="text-2xl font-bold font-headline">Backpack is Empty</h3>
            <p className="text-muted-foreground">
              You haven't redeemed any vouchers yet. Complete quizzes to earn points and shop for rewards!
            </p>
          </div>
          <Link href="/shop">
            <Button className="rounded-xl px-10 h-12 shadow-lg shadow-primary/25">
              Explore the Shop
            </Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
