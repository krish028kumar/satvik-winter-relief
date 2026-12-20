/**
 * SATVIK – 404 Not Found
 */

import { Link } from "react-router-dom";
import { Flame, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/GlassCard";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center px-4">
      <GlassCard padding="lg" className="w-full max-w-md border-slate-200/50 text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center mx-auto mb-6">
          <Flame className="w-6 h-6 text-amber-600" />
        </div>
        <h1 className="text-3xl font-bold text-[#0B1B33] mb-2">Page Not Found</h1>
        <p className="text-slate-600 mb-8">The page you're looking for doesn't exist.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <Link to="/">Go Home</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/login">Sign In</Link>
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
