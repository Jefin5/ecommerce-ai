"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { User } from "@supabase/supabase-js";
import {
  ShoppingCart,
  LogOut,
  LayoutDashboard,
  History,
  User as UserIcon,
  Heart,
  Sun,
  Moon,
} from "lucide-react";

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (savedTheme === "dark" || (!savedTheme && systemPrefersDark)) {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    } else {
      setTheme("light");
      document.documentElement.classList.remove("dark");
    }

    const updateCartCount = () => {
      const savedCart = localStorage.getItem("cartItems");
      if (savedCart) {
        try {
          const items = JSON.parse(savedCart);
          setCartCount(Array.isArray(items) ? items.length : 0);
        } catch {
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }
    };

    const updateWishlistCount = () => {
      const savedWishlist = localStorage.getItem("wishlistItems");
      if (savedWishlist) {
        try {
          const items = JSON.parse(savedWishlist);
          setWishlistCount(Array.isArray(items) ? items.length : 0);
        } catch {
          setWishlistCount(0);
        }
      } else {
        setWishlistCount(0);
      }
    };

    updateCartCount();
    updateWishlistCount();

    window.addEventListener("storage", updateCartCount);
    window.addEventListener("cart-updated", updateCartCount);

    window.addEventListener("storage", updateWishlistCount);
    window.addEventListener("wishlist-updated", updateWishlistCount);

    const checkAdmin = async (email: string) => {
      if (!email) {
        setIsAdmin(false);
        return;
      }
      const isSuperAdminEmail = email.toLowerCase().trim() === "admin@gmail.com";
      try {
        const { data, error } = await supabase
          .from("admins")
          .select("email")
          .eq("email", email.toLowerCase().trim())
          .single();
        if (error && isSuperAdminEmail) {
          setIsAdmin(true);
        } else {
          setIsAdmin(!!data);
        }
      } catch (err) {
        setIsAdmin(isSuperAdminEmail);
      }
    };

    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
      if (data.user) {
        await checkAdmin(data.user.email || "");
      } else {
        setIsAdmin(false);
      }
    };

    getUser();

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await checkAdmin(session.user.email || "");
        } else {
          setIsAdmin(false);
        }
      }
    );

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cart-updated", updateCartCount);

      window.removeEventListener("storage", updateWishlistCount);
      window.removeEventListener("wishlist-updated", updateWishlistCount);

      listener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const toggleTheme = () => {
    if (theme === "light") {
      setTheme("dark");
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      setTheme("light");
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-gray-150/80 px-6 py-4 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-1.5 hover:opacity-90 transition"
        >
          <span className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white text-base font-black">
            E
          </span>
          <span>
            Shop<span className="text-blue-600">.</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="text-sm font-bold text-gray-600 hover:text-blue-600 transition"
          >
            Home
          </Link>

          <Link
            href="/orders"
            className="text-sm font-bold text-gray-600 hover:text-blue-600 flex items-center gap-1.5 transition"
          >
            <History size={16} />
            Orders
          </Link>

          <Link
            href="/wishlist"
            className="relative p-2 text-gray-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition flex items-center"
            aria-label="View Wishlist"
          >
            <Heart size={22} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-xxs font-black text-white ring-2 ring-white animate-scaleIn">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            className="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-xl transition flex items-center"
            aria-label="View Cart"
          >
            <ShoppingCart size={22} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-xxs font-black text-white ring-2 ring-white animate-scaleIn">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            onClick={toggleTheme}
            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-xl transition cursor-pointer flex items-center"
            aria-label="Toggle Theme"
          >
            {theme === "dark" ? <Sun size={22} /> : <Moon size={22} />}
          </button>

          <div className="flex items-center gap-4 border-l border-gray-200 pl-4">
            {user ? (
              <>
                {isAdmin ? (
                  <Link
                    href="/admin-dashboard"
                    className="inline-flex items-center gap-1.5 bg-yellow-50 border border-yellow-200 text-yellow-700 px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-yellow-100 hover:text-yellow-800 transition shadow-sm"
                  >
                    <LayoutDashboard size={14} />
                    Admin Panel
                  </Link>
                ) : (
                  <Link
                    href="/profile"
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 border border-gray-250 text-gray-750 px-3.5 py-2 rounded-xl transition shadow-sm cursor-pointer"
                  >
                    <UserIcon size={12} />
                    Profile
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-150 text-rose-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-rose-100 hover:text-rose-800 transition cursor-pointer shadow-sm"
                >
                  <LogOut size={13} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs font-bold text-gray-600 hover:text-gray-900 transition"
                >
                  Login
                </Link>

                <Link
                  href="/signup"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 transition-all"
                >
                  Signup
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}