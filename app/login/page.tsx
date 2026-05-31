"use client";

import { useState, Suspense } from "react";
import { supabase } from "../lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { CHECKOUT_PATH } from "../lib/checkout";
import { Eye, EyeOff, Lock, Mail, AlertTriangle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      alert("Please enter email and password");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      alert(error.message);
      return;
    }

    const ADMIN_EMAIL = "admin@gmail.com";

    if (email.toLowerCase().trim() === ADMIN_EMAIL) {
      window.location.href = "/admin-dashboard";
      return;
    }

    alert("Login successful!");
    router.push(redirectTo);
  };

  return (
    <div className="flex items-center justify-center min-h-[90vh] bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-lg border border-gray-150/80 animate-scaleIn">
        
        {/* Logo Icon and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 items-center justify-center border border-blue-100 mb-3">
            <Lock size={22} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent">
            Welcome Back
          </h1>
          <p className="text-xs text-gray-450 mt-1 font-semibold">Sign in to your E-Shop account</p>
        </div>

        {redirectTo === CHECKOUT_PATH && (
          <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-100 p-3.5 flex items-start gap-2.5 text-amber-800">
            <AlertTriangle className="flex-shrink-0 mt-0.5 text-amber-600" size={16} />
            <p className="text-xs font-semibold leading-relaxed">
              Login is required to complete your checkout. We have saved your cart!
            </p>
          </div>
        )}

        <div className="space-y-4 mb-6">
          {/* Email input */}
          <div>
            <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-11 pr-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
              />
            </div>
          </div>

          {/* Password input */}
          <div>
            <label className="block text-xxs font-bold text-gray-450 uppercase mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-11 pr-12 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-800 transition cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={handleLogin}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white w-full py-3.5 rounded-2xl font-bold text-sm shadow-md shadow-blue-500/10 hover:shadow-blue-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="mt-6 text-center text-xs font-semibold text-gray-500">
          Don&apos;t have an account?
          <span
            onClick={() =>
              router.push(
                `/signup?redirect=${encodeURIComponent(redirectTo)}`
              )
            }
            className="ml-1 cursor-pointer font-bold text-blue-600 hover:text-blue-700 transition"
          >
            Sign Up
          </span>
        </p>

      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[90vh] gap-3 bg-gray-50">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-semibold">Loading login form...</p>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}