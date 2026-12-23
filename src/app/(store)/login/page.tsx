import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthSwitchLink } from "@/components/auth/auth-switch-link";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 px-4 py-12 sm:py-16">
      <div className="w-full rounded-xl border border-border bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">PRIYA&apos;s Boutique account</p>
        <h1 className="mt-3 font-heading text-4xl font-medium">Sign in</h1>
        <div className="mt-6">
          <Suspense><AuthForm mode="login" /></Suspense>
        </div>
        <div className="mt-5 grid gap-2 text-sm">
          <Link className="text-brand-burgundy underline" href="/forgot-password">Forgot password?</Link>
          <Suspense fallback={<Link className="text-brand-burgundy underline" href="/register">Create an account</Link>}>
            <AuthSwitchLink mode="register" className="text-brand-burgundy underline">Create an account</AuthSwitchLink>
          </Suspense>
        </div>
      </div>
    </main>
  );
}
