"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, Lock, ShieldCheck, AlertCircle } from "lucide-react";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/donor";

  const [mode, setMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase Auth is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === "magic") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        });
        if (otpError) {
          setError(otpError.message);
        } else {
          setMessage(
            "Check your email! We sent a secure one-click sign-in link to your inbox."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(signInError.message);
        } else {
          router.push(next.startsWith("/") ? next : "/donor");
          router.refresh();
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="shadow-xl">
      <CardContent className="space-y-6 p-8">
        <div className="space-y-2 text-center">
          <Badge variant="emerald">
            <ShieldCheck className="h-3.5 w-3.5" />
            Supabase Secure Auth
          </Badge>
          <h1 className="text-2xl font-extrabold text-emerald-950 dark:text-emerald-50">
            Sign In to HopeBridge
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            Donors can use passwordless email links. Authorized administrators can sign in with credentials.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#faf8f2] p-1 dark:bg-[#0b1411]">
          <button
            type="button"
            onClick={() => setMode("magic")}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mode === "magic"
                ? "bg-emerald-800 text-white"
                : "text-gray-600 dark:text-gray-300"
            }`}
          >
            Passwordless Email
          </button>
          <button
            type="button"
            onClick={() => setMode("password")}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              mode === "password"
                ? "bg-emerald-800 text-white"
                : "text-gray-600 dark:text-gray-300"
            }`}
          >
            Admin Password
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="authEmail" className="mb-1.5 block text-xs font-semibold">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
              <Input
                id="authEmail"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {mode === "password" && (
            <div>
              <label htmlFor="authPassword" className="mb-1.5 block text-xs font-semibold">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                <Input
                  id="authPassword"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              {message}
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading
              ? "Processing..."
              : mode === "magic"
              ? "Send Magic Sign-In Link"
              : "Sign In"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-emerald-950/10" />}>
        <LoginFormContent />
      </Suspense>
    </div>
  );
}
