/**
 * SATVIK – Volunteer Dashboard & Delivery Tracking
 * Accept requested deliveries and progress them:
 * Requested -> Picked Up -> In Transit -> Delivered.
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, MapPin, CheckCircle, List, ArrowRight, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { DashboardLayout } from "@/components/DashboardLayout";
import { GlassCard } from "@/components/GlassCard";
import { getDonations, updateStatus, type Donation } from "@/api";
import { Button } from "@/components/ui/button";

const STEPS = [
  { id: "Requested", label: "Requested" },
  { id: "Picked Up", label: "Picked Up" },
  { id: "In Transit", label: "In Transit" },
  { id: "Delivered", label: "Delivered" },
];

const statusBadgeColors: Record<string, string> = {
  Available: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Requested: "bg-amber-100 text-amber-700 border-amber-200",
  "Picked Up": "bg-indigo-100 text-indigo-700 border-indigo-200",
  "In Transit": "bg-blue-100 text-blue-700 border-blue-200",
  Delivered: "bg-slate-100 text-slate-700 border-slate-200",
};

interface VolunteerDashboardProps {
  initialView?: "pickup" | "tracking";
}

export default function VolunteerDashboard({ initialView = "pickup" }: VolunteerDashboardProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [view, setView] = useState<"pickup" | "tracking">(initialView);

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDonations();
      setDonations(data);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load deliveries.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function updateDeliveryStatus(donationId: string, status: string, volunteerName?: string) {
    setUpdatingId(donationId);
    try {
      await updateStatus(
        donationId,
        status,
        volunteerName ? { volunteerName } : undefined
      );
      toast({
        title: status === "Picked Up" ? "Delivery accepted!" : "Status updated",
        description: `Delivery marked as ${status}.`,
      });
      await loadData();
    } catch {
      toast({
        title: "Error",
        description: "Failed to update delivery status.",
        variant: "destructive",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  const pickupDonations = donations.filter((d) =>
    ["Requested", "Picked Up", "In Transit"].includes(d.status)
  );
  const trackingDonations = donations.filter((d) =>
    ["Requested", "Picked Up", "In Transit", "Delivered"].includes(d.status)
  );

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1B33]">
            {view === "tracking" ? "Delivery Tracking" : "Volunteer Dashboard"}
          </h1>
          <p className="text-slate-600 text-sm sm:text-base">
            Accept requested pickups and move deliveries from Requested to Delivered.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setView("pickup")}
            className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              view === "pickup"
                ? "bg-emerald-500/15 text-emerald-800 border-emerald-300/70"
                : "bg-white/60 text-slate-600 border-slate-200 hover:text-[#0B1B33]"
            }`}
          >
            <Truck className="w-4 h-4 mr-2" />
            Pickups ({pickupDonations.length})
          </button>
          <button
            type="button"
            onClick={() => setView("tracking")}
            className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              view === "tracking"
                ? "bg-blue-500/15 text-blue-800 border-blue-300/70"
                : "bg-white/60 text-slate-600 border-slate-200 hover:text-[#0B1B33]"
            }`}
          >
            <List className="w-4 h-4 mr-2" />
            Tracking ({trackingDonations.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : view === "pickup" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pickupDonations.map((donation) => {
            const action = getNextAction(donation.status);
            return (
              <GlassCard key={donation.id} padding="md" className="border-slate-200/60 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
                        {donation.itemType}
                      </span>
                      <h3 className="text-lg font-bold text-[#0B1B33] mt-1 truncate">
                        {donation.donorName}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        {donation.donorCity} &bull; {donation.quantity} units
                      </p>
                      {donation.notes && (
                        <p className="text-sm text-slate-500 mt-2">{donation.notes}</p>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
                        statusBadgeColors[donation.status] ?? "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {donation.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-5">
                    <MapPin className="w-4 h-4 shrink-0 text-amber-600" />
                    <span className="truncate">
                      Destination: {donation.shelterName || "Shelter TBD"}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {action && (
                    <Button
                      onClick={() =>
                        updateDeliveryStatus(
                          donation.id,
                          action.status,
                          donation.volunteerName || "Rohan Mehta"
                        )
                      }
                      disabled={updatingId === donation.id}
                      className="flex-1 bg-gradient-to-r from-amber-500 to-orange-600 text-white text-sm hover:opacity-95"
                    >
                      {updatingId === donation.id ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : null}
                      {action.label}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/donation/${donation.id}`)}
                  >
                    Details
                  </Button>
                </div>
              </GlassCard>
            );
          })}
          {pickupDonations.length === 0 && (
            <div className="col-span-full py-16 text-center text-slate-500">
              <Truck className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No active pickups right now. Request an available donation from the Shelter dashboard to test the flow.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {trackingDonations.map((donation) => {
              const progressPct = getProgressPercent(donation.status);
              const action = getNextAction(donation.status);
              return (
                <GlassCard key={donation.id} padding="lg" className="border-slate-200/60">
                  <div className="flex items-start justify-between gap-3 mb-6">
                    <div>
                      <h4 className="text-base font-bold text-[#0B1B33]">
                        {donation.itemType} &bull; {donation.quantity} units
                      </h4>
                      <p className="text-sm text-slate-600 mt-1">
                        {donation.donorCity} &rarr; {donation.shelterName || "Shelter TBD"}
                      </p>
                      {donation.volunteerName && (
                        <p className="text-xs text-slate-500 mt-1">
                          Volunteer: {donation.volunteerName}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
                        statusBadgeColors[donation.status] ?? "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {donation.status}
                    </span>
                  </div>

                  {/* Step Tracker */}
                  <div className="relative mb-6">
                    <div className="absolute left-4 right-4 top-4 h-1 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="relative z-10 flex items-start justify-between">
                      {STEPS.map((step, i) => {
                        const state = getStepStatus(donation.status, step.id);
                        return (
                          <div key={step.id} className="flex flex-col items-center gap-2 w-1/4 text-center">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                                state === "completed"
                                  ? "bg-emerald-600 text-white border-emerald-600"
                                  : state === "current"
                                    ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/30"
                                    : "bg-white text-slate-400 border-slate-200"
                              }`}
                            >
                              {state === "completed" ? (
                                <CheckCircle className="w-4 h-4" />
                              ) : (
                                i + 1
                              )}
                            </div>
                            <span
                              className={`text-[11px] sm:text-xs font-medium ${
                                state === "completed"
                                  ? "text-emerald-700"
                                  : state === "current"
                                    ? "text-amber-700"
                                    : "text-slate-400"
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {action && (
                      <Button
                        size="sm"
                        disabled={updatingId === donation.id}
                        onClick={() =>
                          updateDeliveryStatus(
                            donation.id,
                            action.status,
                            donation.volunteerName || "Rohan Mehta"
                          )
                        }
                        className="flex-1 bg-gradient-to-r from-[#0B1B33] to-[#1F3A5F] text-white"
                      >
                        {updatingId === donation.id ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : null}
                        {action.label} <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/donation/${donation.id}`)}
                    >
                      View Details
                    </Button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
          {trackingDonations.length === 0 && (
            <div className="py-16 text-center text-slate-500">
              No deliveries to track yet.
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

function getStepStatus(donationStatus: string, stepId: string): "completed" | "current" | "pending" {
  const order: Record<string, number> = {
    Requested: 0,
    "Picked Up": 1,
    "In Transit": 2,
    Delivered: 3,
  };
  const currentOrder = order[donationStatus] ?? 0;
  const stepOrder = order[stepId] ?? 0;
  if (donationStatus === "Delivered") return "completed";
  if (stepOrder < currentOrder) return "completed";
  if (stepOrder === currentOrder) return "current";
  return "pending";
}

function getProgressPercent(donationStatus: string): number {
  const percents: Record<string, number> = {
    Available: 0,
    Requested: 0,
    "Picked Up": 33,
    "In Transit": 66,
    Delivered: 100,
  };
  return percents[donationStatus] ?? 0;
}

function getNextAction(donationStatus: string): { label: string; status: string } | null {
  const actions: Record<string, { label: string; status: string }> = {
    Requested: { label: "Accept Delivery (Picked Up)", status: "Picked Up" },
    "Picked Up": { label: "Mark In Transit", status: "In Transit" },
    "In Transit": { label: "Mark Delivered", status: "Delivered" },
  };
  return actions[donationStatus] ?? null;
}
