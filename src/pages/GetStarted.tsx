/**
 * SATVIK – Get Started Page (simple placeholder)
 */

import { useNavigate } from "react-router-dom";
import { ArrowRight, Shield, Users, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/GlassCard";

const ROLES = [
  { name: "Donor", desc: "Donate blankets, jackets, sweaters, and supplies", icon: <Shield className="w-5 h-5" />, path: "/donor" },
  { name: "Shelter / NGO", desc: "Request winter essentials for your community", icon: <Users className="w-5 h-5" />, path: "/shelter" },
  { name: "Volunteer", desc: "Pick up and deliver donations to shelters", icon: <Truck className="w-5 h-5" />, path: "/volunteer" },
  { name: "Admin", desc: "Manage all donations and deliveries", icon: <Shield className="w-5 h-5" />, path: "/admin" },
];

export default function GetStarted() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center px-4">
      <GlassCard padding="lg" className="w-full max-w-md border-slate-200/50">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-4">
            <ArrowRight className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-[#0B1B33]">Get Started</h2>
          <p className="text-slate-600 mt-2">Choose your role in the SATVIK mission</p>
        </div>
        <div className="space-y-3">
          {ROLES.map((role) => (
            <Button
              key={role.name}
              onClick={() => navigate(role.path)}
              variant="outline"
              className="w-full flex items-center justify-between text-left border-slate-200/50 hover:border-amber-300/50 hover:bg-amber-50/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                {role.icon}
                <div>
                  <span className="text-sm font-medium text-[#0B1B33]">{role.name}</span>
                  <p className="text-xs text-slate-500">{role.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Button>
          ))}
        </div>
        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{" "}
          <button onClick={() => navigate("/login")} className="text-amber-600 font-medium hover:underline">
            Sign In
          </button>
        </p>
      </GlassCard>
    </div>
  );
}
