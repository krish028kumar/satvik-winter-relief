/**
 * SATVIK – Donation Details Page
 * Displays item info, donor/shelter info, vertical status timeline, and status actions.
 * Also gracefully displays a Shelter Request when linked via a request id.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Truck,
  CheckCircle,
  MapPin,
  User,
  Shield,
  ArrowLeft,
  Loader2,
  Phone,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { DashboardLayout } from "@/components/DashboardLayout";
import { GlassCard } from "@/components/GlassCard";
import {
  getDonations,
  getRequests,
  updateStatus,
  type Donation,
  type Request,
} from "@/api";
import { Button } from "@/components/ui/button";

const STATUS_ORDER: string[] = [
  "Available",
  "Requested",
  "Picked Up",
  "In Transit",
  "Delivered",
];

const statusBadgeStyles: Record<string, string> = {
  Available: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Requested: "bg-amber-100 text-amber-700 border-amber-200",
  "Picked Up": "bg-indigo-100 text-indigo-700 border-indigo-200",
  "In Transit": "bg-blue-100 text-blue-700 border-blue-200",
  Delivered: "bg-slate-100 text-slate-700 border-slate-200",
  Pending: "bg-amber-100 text-amber-700 border-amber-200",
  Approved: "bg-blue-100 text-blue-700 border-blue-200",
  Fulfilled: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Cancelled: "bg-rose-100 text-rose-700 border-rose-200",
};

export default function DonationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [requestRecord, setRequestRecord] = useState<Request | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [donations, requests] = await Promise.all([
        getDonations(),
        getRequests(),
      ]);
      const d = donations.find((don) => don.id === id) ?? null;
      const r = !d ? (requests.find((req) => req.id === id) ?? null) : null;
      setDonation(d);
      setRequestRecord(r);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load details.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleStatusChange(
    status: string,
    meta?: { shelterName?: string; volunteerName?: string }
  ) {
    if (!id) return;
    setUpdating(true);
    try {
      await updateStatus(id, status, meta);
      toast({
        title: "Status updated",
        description: `Item marked as ${status}.`,
      });
      await loadData();
    } catch (err) {
      toast({
        title: "Error",
        description:
          err instanceof Error
            ? err.message.replace(/^API \d+:\s*/, "")
            : "Failed to update status.",
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <div className="h-10 w-48 animate-pulse rounded-lg bg-slate-200/70" />
          <div className="h-80 w-full animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      </DashboardLayout>
    );
  }

  if (!donation && requestRecord) {
    return (
      <DashboardLayout>
        <div className="flex items-center gap-3 mb-8">
          <Button size="sm" variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-[#0B1B33]">Request Details</h1>
        </div>
        <GlassCard className="border-slate-200/60 max-w-2xl">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                Shelter Request &bull; {requestRecord.urgency} Urgency
              </span>
              <h2 className="text-2xl font-bold text-[#0B1B33] mt-1">
                {requestRecord.quantity} {requestRecord.itemType}
              </h2>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusBadgeStyles[requestRecord.status] ?? "bg-slate-100 text-slate-700"}`}>
              {requestRecord.status}
            </span>
          </div>
          <div className="space-y-3 text-sm text-slate-600">
            <p><strong className="text-[#0B1B33]">Shelter:</strong> {requestRecord.shelterName}</p>
            <p><strong className="text-[#0B1B33]">City:</strong> {requestRecord.shelterCity}</p>
            <p><strong className="text-[#0B1B33]">Address:</strong> {requestRecord.address}</p>
            <p><strong className="text-[#0B1B33]">Contact:</strong> {requestRecord.shelterContact}</p>
          </div>
          <div className="mt-6 flex gap-3 flex-wrap">
            {requestRecord.status === "Pending" && (
              <Button
                disabled={updating}
                onClick={() => handleStatusChange("Approved")}
                className="bg-gradient-to-r from-[#0B1B33] to-[#1F3A5F] text-white"
              >
                Approve Request
              </Button>
            )}
            {requestRecord.status === "Approved" && (
              <Button
                disabled={updating}
                onClick={() => handleStatusChange("Fulfilled")}
                className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white"
              >
                Mark Fulfilled
              </Button>
            )}
          </div>
        </GlassCard>
      </DashboardLayout>
    );
  }

  if (!donation) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center text-center py-20 gap-3">
          <Shield className="w-16 h-16 text-slate-300" />
          <h1 className="text-xl font-bold text-[#0B1B33]">Donation Not Found</h1>
          <p className="text-slate-600 mb-3">
            The donation you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button onClick={() => navigate("/admin")}>Back to Admin</Button>
        </div>
      </DashboardLayout>
    );
  }

  const currentStepIndex = STATUS_ORDER.indexOf(donation.status);

  return (
    <DashboardLayout>
      <div className="flex items-center gap-3 mb-8">
        <Button size="sm" variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-2xl font-bold text-[#0B1B33]">Donation Details</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Left: Item Info */}
        <GlassCard className="lg:col-span-2 border-slate-200/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                {donation.itemType}
              </span>
              <h2 className="text-2xl font-bold text-[#0B1B33] mt-1">
                {donation.quantity} units
              </h2>
            </div>
            <span
              className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold border ${
                statusBadgeStyles[donation.status] ?? "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {donation.status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/50">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Donor</p>
              <p className="text-lg font-bold text-[#0B1B33] mt-1">{donation.donorName}</p>
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                <User className="w-4 h-4 text-amber-600" />
                {donation.donorCity}
              </p>
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-amber-600" />
                {donation.donorContact}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/50">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Shelter &amp; Volunteer</p>
              <p className="text-lg font-bold text-[#0B1B33] mt-1">
                {donation.shelterName || "Not assigned yet"}
              </p>
              <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-600" />
                {donation.shelterName ? "Assigned shelter" : "Pending shelter request"}
              </p>
              {donation.volunteerName && (
                <p className="text-sm text-slate-600 mt-1 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-600" />
                  {donation.volunteerName}
                </p>
              )}
            </div>
            {donation.notes && (
              <div className="md:col-span-2 p-4 rounded-xl bg-amber-50/60 border border-amber-200/60">
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Notes</p>
                <p className="text-sm text-slate-700 mt-1">{donation.notes}</p>
              </div>
            )}
          </div>

          <div className="mt-8 p-5 rounded-xl bg-slate-50/70 border border-slate-200/50">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
              Delivery Timeline
            </p>
            <div className="space-y-0">
              {STATUS_ORDER.map((status, i) => {
                const isCompleted =
                  donation.status === "Delivered" || i < currentStepIndex;
                const isCurrent =
                  donation.status !== "Delivered" && i === currentStepIndex;
                return (
                  <div key={status} className="flex items-start gap-4 relative pb-6 last:pb-0">
                    {i < STATUS_ORDER.length - 1 && (
                      <div
                        className={`absolute left-5 top-10 bottom-0 w-[2px] -translate-x-1/2 ${
                          isCompleted ? "bg-emerald-500" : "bg-slate-200"
                        }`}
                      />
                    )}
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border shrink-0 z-10 ${
                        isCompleted
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : isCurrent
                            ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/30"
                            : "bg-white text-slate-400 border-slate-200"
                      }`}
                    >
                      {isCompleted ? <CheckCircle className="w-5 h-5" /> : i + 1}
                    </div>
                    <div className="pt-1.5">
                      <p
                        className={`text-sm font-semibold ${
                          isCurrent
                            ? "text-amber-700"
                            : isCompleted
                              ? "text-emerald-700"
                              : "text-slate-500"
                        }`}
                      >
                        {status}
                      </p>
                      <p className="text-xs text-slate-400">
                        {donation.status === "Delivered" || isCompleted
                          ? "Completed"
                          : isCurrent
                            ? "Current status"
                            : "Pending"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </GlassCard>

        {/* Right: Actions */}
        <GlassCard className="border-slate-200/60 h-fit lg:sticky lg:top-24">
          <h3 className="text-lg font-bold text-[#0B1B33] mb-6">Actions</h3>
          {donation.status === "Available" && (
            <Button
              disabled={updating}
              onClick={() => handleStatusChange("Requested", { shelterName: "Asha Shelter" })}
              className="w-full bg-gradient-to-r from-[#0B1B33] to-[#1F3A5F] text-white"
            >
              {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
              Request Donation
            </Button>
          )}
          {donation.status === "Requested" && (
            <div className="space-y-3">
              <Button
                disabled={updating}
                onClick={() => handleStatusChange("Picked Up", { volunteerName: "Rohan Mehta" })}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
              >
                {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
                Mark as Picked Up
              </Button>
              <Button
                disabled={updating}
                onClick={() => handleStatusChange("Available")}
                variant="outline"
                className="w-full"
              >
                Release Back to Available
              </Button>
            </div>
          )}
          {donation.status === "Picked Up" && (
            <Button
              disabled={updating}
              onClick={() => handleStatusChange("In Transit")}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
            >
              {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
              Mark In Transit
            </Button>
          )}
          {donation.status === "In Transit" && (
            <Button
              disabled={updating}
              onClick={() => handleStatusChange("Delivered")}
              className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white"
            >
              {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
              Mark Delivered
            </Button>
          )}
          {donation.status === "Delivered" && (
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <p className="text-sm text-emerald-700 font-medium">
                Delivery completed successfully!
              </p>
            </div>
          )}
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}
