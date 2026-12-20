/**
 * SATVIK – Login Page (placeholder auth routing to Donor dashboard)
 */

import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/GlassCard";
import { useToast } from "@/components/ui/use-toast";

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center px-4 py-12">
      <GlassCard padding="lg" className="w-full max-w-md border-slate-200/50">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-[#0B1B33] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/25">
            <Flame className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-[#0B1B33]">Welcome back</h2>
          <p className="text-slate-600 mt-2">Sign in to your SATVIK account</p>
        </div>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            toast({ title: "Signed in", description: "Welcome back to SATVIK." });
            navigate("/donor");
          }}
        >
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Email</label>
            <Input type="email" placeholder="hello@satvik.org" required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Password</label>
            <Input type="password" placeholder="••••••••" required />
          </div>
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
          >
            Sign In
          </Button>
        </form>
        <p className="text-center text-sm text-slate-500 mt-6">
          Don&apos;t have an account?{" "}
          <button
            onClick={() => navigate("/get-started")}
            className="text-amber-600 font-medium hover:underline"
          >
            Get Started
          </button>
        </p>
      </GlassCard>
    </div>
  );
}
