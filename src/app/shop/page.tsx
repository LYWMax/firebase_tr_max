"use client";

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingBag, Star, Ticket, Search, Dumbbell } from "lucide-react";
import { usePoints } from "@/lib/state-store";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Image from "next/image";
import { Input } from '@/components/ui/input';

type Voucher = {
  id: string;
  name: string;
  description: string;
  cost: number;
  originalCost?: number;
  category: string;
  image: string;
  discount: string;
};

const VOUCHERS: Voucher[] = [
  {
    id: 'v1',
    name: '1 Month Gym Access',
    description: 'Full access to any participating local fitness center.',
    cost: 1000,
    originalCost: 1500,
    category: 'Access',
    discount: 'FREE MONTH',
    image: PlaceHolderImages.find(img => img.id === 'voucher-gym')?.imageUrl || ''
  },
  {
    id: 'v3',
    name: 'Personal Training Session',
    description: 'A 60-minute one-on-one session with a pro coach.',
    cost: 750,
    originalCost: 1200,
    category: 'Coaching',
    discount: 'FREE SESSION',
    image: PlaceHolderImages.find(img => img.id === 'voucher-gear')?.imageUrl || ''
  },
  {
    id: 'v2',
    name: 'Protein Bundle Pack',
    description: 'Get a 2kg tub of premium whey protein and a shaker.',
    cost: 400,
    originalCost: 800,
    category: 'Nutrition',
    discount: '50% OFF',
    image: PlaceHolderImages.find(img => img.id === 'voucher-protein')?.imageUrl || ''
  },
  {
    id: 'v4',
    name: 'Yoga Mat Premium',
    description: 'High-grip eco-friendly yoga mat for your practice.',
    cost: 250,
    originalCost: 360,
    category: 'Gear',
    discount: '30% OFF',
    image: PlaceHolderImages.find(img => img.id === 'voucher-gear')?.imageUrl || ''
  },
  {
    id: 'v5',
    name: 'BCAAs & Creatine Kit',
    description: 'A starter kit for your post-workout recovery needs.',
    cost: 150,
    originalCost: 200,
    category: 'Nutrition',
    discount: '25% OFF',
    image: PlaceHolderImages.find(img => img.id === 'voucher-protein')?.imageUrl || ''
  }
];

export default function ShopPage() {
  const { points, spendPoints } = usePoints();
  const { toast } = useToast();
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const handleRedeem = (voucher: Voucher) => {
    if (spendPoints(voucher.cost)) {
      toast({
        title: "Voucher Redeemed!",
        description: `You've successfully claimed: ${voucher.name}. Check your email for instructions.`,
      });
    } else {
      toast({
        title: "Insufficient Points",
        description: `You need ${voucher.cost - points} more points for this voucher.`,
        variant: "destructive"
      });
    }
  };

  const categories = ['All', ...new Set(VOUCHERS.map(v => v.category))];
  
  const filteredVouchers = VOUCHERS.filter(voucher => {
    const matchesCategory = filter === 'All' || voucher.category === filter;
    const matchesSearch = 
      voucher.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      voucher.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline mb-2 text-primary">NutriGuide Shop</h1>
          <p className="text-muted-foreground">Exchange your points for exclusive fitness rewards.</p>
        </div>
        <div className="bg-primary/10 border border-primary/20 px-6 py-3 rounded-2xl flex items-center gap-3 shadow-sm">
           <Star className="h-6 w-6 text-primary fill-primary" />
           <div>
              <p className="text-[10px] uppercase tracking-wider font-bold text-primary/70">Your Balance</p>
              <p className="text-2xl font-black text-primary leading-tight">{points} pts</p>
           </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search vouchers..." 
            className="pl-9 rounded-xl border-primary/20" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto w-full pb-2 sm:pb-0 scrollbar-hide">
          {categories.map(cat => (
            <Button
              key={cat}
              variant={filter === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(cat)}
              className="rounded-full shrink-0"
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredVouchers.map((voucher) => (
          <Card key={voucher.id} className="group overflow-hidden flex flex-col hover:ring-2 hover:ring-primary/20 transition-all border-none shadow-md bg-white">
            <div className="relative h-40 w-full bg-secondary/20">
              {voucher.image ? (
                <Image 
                  src={voucher.image} 
                  alt={voucher.name} 
                  fill 
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  data-ai-hint="fitness reward"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Dumbbell className="h-10 w-10 text-primary/20" />
                </div>
              )}
              <div className="absolute top-2 left-2">
                <Badge className="bg-accent text-accent-foreground font-bold">{voucher.discount}</Badge>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                <span className="text-white text-xs font-medium uppercase tracking-widest">{voucher.category}</span>
              </div>
            </div>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg leading-tight mb-1 font-headline">{voucher.name}</CardTitle>
              <CardDescription className="text-xs line-clamp-2">{voucher.description}</CardDescription>
            </CardHeader>
            <CardContent className="py-2 flex-grow">
               <div className="flex items-center gap-1.5">
                  <Ticket className="h-4 w-4 text-primary" />
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-primary">{voucher.cost} pts</span>
                    {voucher.originalCost && (
                      <span className="text-xs text-muted-foreground line-through decoration-destructive/40">
                        {voucher.originalCost} pts
                      </span>
                    )}
                  </div>
               </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button 
                className="w-full bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground font-bold rounded-xl transition-colors"
                onClick={() => handleRedeem(voucher)}
                disabled={points < voucher.cost}
              >
                {points >= voucher.cost ? 'Redeem Now' : 'Not Enough Points'}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {filteredVouchers.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed flex flex-col items-center">
          <ShoppingBag className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
          <p className="text-muted-foreground font-medium">No vouchers found matching your search.</p>
          <Button variant="link" onClick={() => {setSearchQuery(''); setFilter('All');}} className="text-primary mt-2">
            Clear all filters
          </Button>
        </div>
      )}

      <section className="bg-primary/5 rounded-3xl p-8 border border-primary/10 flex flex-col md:flex-row items-center justify-between gap-8 mt-12">
        <div className="max-w-md text-center md:text-left">
          <h3 className="text-2xl font-bold font-headline mb-3 text-primary">NutriGuide Rewards</h3>
          <p className="text-foreground/80 leading-relaxed">
            We're partnering with more local gyms and supplement brands to bring you even bigger rewards. Keep crushing those quizzes!
          </p>
        </div>
        <div className="flex -space-x-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="w-16 h-16 rounded-full border-4 border-white bg-secondary flex items-center justify-center overflow-hidden shadow-sm">
               <Image src={`https://picsum.photos/seed/buddy${i}/100/100`} alt="partner" width={100} height={100} />
            </div>
          ))}
          <div className="w-16 h-16 rounded-full border-4 border-white bg-primary text-primary-foreground flex items-center justify-center font-bold shadow-sm">
            +10
          </div>
        </div>
      </section>
    </div>
  );
}
