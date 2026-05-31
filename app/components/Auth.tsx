"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { User } from "@supabase/supabase-js";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async () => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      alert(error.message);
    } else {
      alert("Signup successful! Check your email if confirmation is enabled.");
    }
  };

  const login = async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
    } else {
      alert("Login successful!");
      const isAdmin = email.toLowerCase().trim() === "admin@gmail.com";
      setEmail("");
      setPassword("");
      if (isAdmin) {
        window.location.href = "/admin-dashboard";
      }
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    alert("Logged out successfully!");
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow-lg mb-10">
      <h2 className="text-3xl font-bold mb-5 text-center text-blue-700">
        Login / Signup
      </h2>

      {user && (
        <div className="mb-5 text-center bg-green-50 border border-green-200 p-4 rounded-xl">
          <p className="mb-3 text-black">
            Logged in as:
            <br />
            <span className="font-semibold">{user.email}</span>
          </p>

          <button
            type="button"
            onClick={logout}
            className="bg-red-500 text-white px-5 py-2 rounded-xl hover:bg-red-600 transition"
          >
            Logout
          </button>
        </div>
      )}

      {!user && (
        <>
          <input
            type="email"
            placeholder="Enter email"
            className="mb-4 w-full rounded-xl border border-gray-300 bg-white p-3 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="relative mb-4">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              className="w-full rounded-xl border border-gray-300 bg-white p-3 pr-11 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={signUp}
              className="bg-green-600 text-white px-5 py-3 rounded-xl w-full font-semibold hover:bg-green-700 transition"
            >
              Sign Up
            </button>

            <button
              type="button"
              onClick={login}
              className="bg-blue-600 text-white px-5 py-3 rounded-xl w-full font-semibold hover:bg-blue-700 transition"
            >
              Login
            </button>
          </div>
        </>
      )}
    </div>
  );
}