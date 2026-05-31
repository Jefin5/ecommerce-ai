"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Auth from "./components/Auth";
import ProductGrid from "./components/ProductGrid";
import { supabase } from "./lib/supabase";
import { 
  Smartphone, 
  Laptop, 
  Shirt, 
  Home as HomeIcon, 
  Tv, 
  Sparkles, 
  Clock, 
  Percent 
} from "lucide-react";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    // Deals countdown timer
    const calculateTimeLeft = () => {
      const now = new Date();
      const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
      const diff = endOfDay.getTime() - now.getTime();

      if (diff <= 0) {
        return "Ends soon";
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      return `${hours}h ${minutes}m ${seconds}s`;
    };

    setTimeLeft(calculateTimeLeft());
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const categories = [
    { name: "Mobiles", icon: Smartphone, color: "from-blue-500 to-indigo-500" },
    { name: "Electronics", icon: Laptop, color: "from-purple-500 to-pink-500" },
    { name: "Fashion", icon: Shirt, color: "from-pink-500 to-rose-500" },
    { name: "Home & Living", icon: HomeIcon, color: "from-amber-500 to-orange-500" },
    { name: "Appliances", icon: Tv, color: "from-teal-500 to-emerald-500" },
    { name: "Beauty & Toys", icon: Sparkles, color: "from-fuchsia-500 to-purple-500" },
  ];

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      
      {/* Category circle quick navigation */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="bg-white border border-gray-150 rounded-2xl p-4 shadow-sm flex items-center justify-around overflow-x-auto gap-4 scrollbar-none">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <a
                key={cat.name}
                href="#products-catalog"
                className="flex flex-col items-center gap-2 group cursor-pointer flex-shrink-0"
              >
                <div className={`w-14 h-14 rounded-full bg-gradient-to-br ${cat.color} flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-all duration-300`}>
                  <Icon size={24} />
                </div>
                <span className="text-xs font-bold text-gray-700 group-hover:text-blue-600 transition">
                  {cat.name}
                </span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Deals of the Day Banner */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-md flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2.5 rounded-2xl backdrop-blur-md">
              <Percent size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight">Deals of the Day</h2>
              <p className="text-xs text-blue-100 font-semibold mt-0.5">Top offers refreshed every day. Grab them before they end!</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white/10 px-4 py-2.5 rounded-2xl border border-white/10 backdrop-blur-md">
            <Clock size={16} className="text-yellow-300 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-blue-50">Ends in:</span>
            <span className="font-mono font-black text-sm text-yellow-300">{timeLeft || "14h 23m 10s"}</span>
          </div>
        </div>
      </div>

      {/* Premium Hero Section */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-gray-950 via-slate-900 to-indigo-950 px-8 py-16 md:py-24 shadow-xl flex flex-col items-center justify-center text-center">
          
          {/* Ambient Glow Orbs */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full filter blur-3xl opacity-60 -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full filter blur-3xl opacity-60 -ml-20 -mb-20"></div>
          
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-4 py-1.5 text-xs font-black tracking-widest text-blue-400 border border-blue-500/20 uppercase mb-6">
              ✨ Limited Time Exclusive Offers
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-tight mb-6">
              Big Billion <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">Day Sale</span>
            </h1>
            <p className="text-gray-300 text-sm md:text-base mb-10 max-w-md mx-auto leading-relaxed">
              Explore outstanding electronics, high-end smartphones, and premium essentials curated specifically for you.
            </p>
            <a 
              href="#products-catalog" 
              className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 hover:shadow-blue-600/30 transition-all cursor-pointer"
            >
              Start Exploring
            </a>
          </div>
        </div>
      </div>

      {/* Auth Card (only when logged out) */}
      {!user && (
        <div className="mt-12 px-6">
          <Auth />
        </div>
      )}

      {/* Products Catalog Anchor */}
      <div id="products-catalog" className="scroll-mt-24">
        <ProductGrid />
      </div>
    </main>
  );
}