/**
 * SATVIK – Shelter / NGO Dashboard
 * Request winter essentials, browse available donations, request an available donation
 * (updating its status to Requested), and track requests.
 */

import { useState, useEffect, useCallback } from "react";
import { Plus, Truck, Shield, List, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { DashboardLayout } from "@/components/DashboardLayout";
import { GlassCard } from "@/components/GlassCard";
import {
  getDonations,
  getRequests,
  addRequest,
  updateStatus,
  type Request,
  type Donation,
} from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

const requestSchema = z.object({
  shelterName: z.string().min(1, "Shelter name is required"),
  city: z.string().min(1, "City is required"),
  itemType: z.string().min(1, "Select an item type"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  urgency: z.enum(["Low", "Medium", "High"]),
  address: z.string().min(1, "Address is required"),
});

const statusColors: Record<string, string> = {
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

export default function ShelterDashboard() {
  const { toast } = useToast();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [tab, setTab] = useState<"available" | "myrequests">("available");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [donationsData, requestsData] = await Promise.all([
        getDonations(),
        getRequests(),
      ]);
      setDonations(donationsData.filter((d) => d.status === "Available"));
      setRequests(requestsData);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load shelter data.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const form = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      shelterName: "Asha Shelter",
      city: "Bengaluru",
      itemType: "Blanket",
      quantity: 20,
      urgency: "Medium",
      address: "",
    },
  });

  async function onSubmit(values: z.infer<typeof requestSchema>) {
    setSubmitting(true);
    try {
      await addRequest({
        shelterName: values.shelterName.trim(),
        shelterCity: values.city.trim(),
        shelterContact: "+91 80 2233 4455",
        itemType: values.itemType as Request["itemType"],
        quantity: values.quantity,
        urgency: values.urgency,
        address: values.address.trim(),
        status: "Pending",
      });
      toast({
        title: "Request submitted!",
        description: `Requested ${values.quantity} ${values.itemType} for ${values.shelterName}.`,
      });
      setOpenForm(false);
      form.reset({
        shelterName: "Asha Shelter",
        city: "Bengaluru",
        itemType: "Blanket",
        quantity: 20,
        urgency: "Medium",
        address: "",
      });
      setTab("myrequests");
      await loadData();
    } catch {
      toast({
        title: "Error",
        description: "Failed to submit request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestDonation(donation: Donation) {
    if (requestingId) return;
    if (donation.status !== "Available") {
      toast({
        title: "Already requested",
        description: "This donation is no longer available for request.",
        variant: "destructive",
      });
      await loadData();
      return;
    }
    const existingPending = requests.find(
      (r) => r.donationId === donation.id && r.status === "Pending"
    );
    if (existingPending) {
      toast({
        title: "Duplicate request prevented",
        description: "A pending request already exists for this donation.",
        variant: "destructive",
      });
      return;
    }

    setRequestingId(donation.id);
    const shelterName = "Asha Shelter";
    try {
      await updateStatus(donation.id, "Requested", { shelterName });
      await addRequest({
        shelterName,
        shelterCity: donation.donorCity,
        shelterContact: "+91 80 2233 4455",
        itemType: donation.itemType,
        quantity: donation.quantity,
        urgency: "High",
        address: `${donation.donorCity} Relief Hub`,
        status: "Pending",
        donationId: donation.id,
      });
      toast({
        title: "Donation requested!",
        description: `${donation.quantity} ${donation.itemType} marked as Requested and queued for volunteer pickup.`,
      });
      await loadData();
    } catch (err) {
      toast({
        title: "Error",
        description:
          err instanceof Error
            ? err.message.replace(/^API \d+:\s*/, "")
            : "Failed to request donation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRequestingId(null);
    }
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1B33]">Shelter / NGO Dashboard</h1>
          <p className="text-slate-600 text-sm sm:text-base">
            Request winter essentials and track your fulfillment status.
          </p>
        </div>
        <Button
          onClick={() => setOpenForm((prev) => !prev)}
          className="bg-gradient-to-r from-[#0B1B33] to-[#1F3A5F] text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Request Essentials
        </Button>
      </div>

      {/* Request Form */}
      {openForm && (
        <GlassCard className="mb-8 border-blue-200/60 bg-blue-50/40">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-[#0B1B33]">Request Winter Essentials</h3>
            <button
              type="button"
              onClick={() => setOpenForm(false)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Close form"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="shelterName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shelter / NGO Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Asha Shelter" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Delhi" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="itemType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {["Blanket", "Jacket", "Sweater", "Winter Clothes", "Supplies"].map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} {...field} placeholder="20" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="urgency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Urgency</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select urgency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Low">Low</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="High">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Delivery Address</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Full delivery address" rows={2} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="md:col-span-2 flex flex-col sm:flex-row gap-3">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-gradient-to-r from-amber-500 to-orange-600 text-white"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>
                      <List className="w-4 h-4 mr-2" /> Submit Request
                    </>
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={() => setOpenForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </GlassCard>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-3 mb-8 border-b border-slate-200/70 pb-4">
        <button
          type="button"
          onClick={() => setTab("available")}
          className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === "available"
              ? "bg-amber-500/15 text-amber-800 border border-amber-300/70"
              : "text-slate-600 hover:text-slate-900 border border-transparent hover:bg-white/60"
          }`}
        >
          <Truck className="w-4 h-4 mr-2" />
          Available Donations ({donations.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("myrequests")}
          className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === "myrequests"
              ? "bg-blue-500/15 text-blue-800 border border-blue-300/70"
              : "text-slate-600 hover:text-slate-900 border border-transparent hover:bg-white/60"
          }`}
        >
          <List className="w-4 h-4 mr-2" />
          Shelter Requests ({requests.length})
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : tab === "available" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {donations.map((donation) => (
            <GlassCard key={donation.id} padding="md" className="border-slate-200/60 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                      {donation.itemType}
                    </span>
                    <h3 className="text-lg font-bold text-[#0B1B33] mt-1 truncate">
                      {donation.donorName}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      {donation.donorCity} &bull; {donation.quantity} units
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${statusColors[donation.status] ?? "bg-slate-100 text-slate-700"}`}>
                    {donation.status}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mb-5">{donation.notes || "Clean winter essentials ready for pickup."}</p>
              </div>
              <Button
                onClick={() => handleRequestDonation(donation)}
                disabled={requestingId !== null}
                className="w-full bg-gradient-to-r from-[#0B1B33] to-[#1F3A5F] text-white text-sm hover:opacity-95"
              >
                {requestingId === donation.id ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Requesting...
                  </>
                ) : (
                  "Request This Donation"
                )}
              </Button>
            </GlassCard>
          ))}
          {donations.length === 0 && (
            <div className="col-span-full py-16 text-center text-slate-500">
              <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No available donations right now. Check back soon or submit a custom request.</p>
            </div>
          )}
        </div>
      ) : (
        <GlassCard className="border-slate-200/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/70">
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Shelter</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Item</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Qty</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Urgency</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id} className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 text-sm text-slate-700">{req.shelterName}</td>
                    <td className="py-4 text-sm font-medium text-[#0B1B33]">{req.itemType}</td>
                    <td className="py-4 text-sm text-slate-600">{req.quantity}</td>
                    <td className="py-4 text-sm">
                      <span
                        className={`text-xs font-bold ${
                          req.urgency === "High"
                            ? "text-rose-600"
                            : req.urgency === "Medium"
                              ? "text-amber-600"
                              : "text-emerald-600"
                        }`}
                      >
                        {req.urgency}
                      </span>
                    </td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${statusColors[req.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="py-4 text-sm text-slate-500">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </DashboardLayout>
  );
}
