"use client";

import { useState, Suspense } from "react";
import { supabase } from "../lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, UserPlus, Mail, Lock } from "lucide-react";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!email || !password) {
      alert("Please fill all fields");
      return;
    }

    if (password.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Signup successful!");

    router.push(`/login?redirect=${encodeURIComponent(redirectTo)}`);
  };

  return (
    <div className="flex items-center justify-center min-h-[90vh] bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-lg border border-gray-150/80 animate-scaleIn">

        {/* Logo Icon and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-green-50 text-green-600 items-center justify-center border border-green-100 mb-3">
            <UserPlus size={22} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
            Create Account
          </h1>
          <p className="text-xs text-gray-450 mt-1 font-semibold">Join E-Shop today for premium access</p>
        </div>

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
                className="pl-11 pr-4 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all shadow-sm"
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
                className="pl-11 pr-12 py-3 w-full rounded-2xl border border-gray-250 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all shadow-sm"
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
          onClick={handleSignup}
          disabled={loading}
          className="bg-green-600 hover:bg-green-700 text-white w-full py-3.5 rounded-2xl font-bold text-sm shadow-md shadow-green-500/10 hover:shadow-green-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? "Creating Account..." : "Sign Up"}
        </button>

        <p className="mt-6 text-center text-xs font-semibold text-gray-500">
          Already have an account?
          <span
            onClick={() =>
              router.push(
                `/login?redirect=${encodeURIComponent(redirectTo)}`
              )
            }
            className="ml-1 cursor-pointer font-bold text-blue-600 hover:text-blue-700 transition"
          >
            Login
          </span>
        </p>

      </div>
    </div>
  );
}

export default function Signup() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[90vh] gap-3 bg-gray-50">
        <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 font-semibold">Loading signup form...</p>
      </div>
    }>
      <SignupForm />
    </Suspense>
  );
}