/**
 * SATVIK – Donor Dashboard
 * Dark-navy sidebar layout, stat cards, donation listing form, and donations table.
 */

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Package, CheckCircle, Clock, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { DashboardLayout } from "@/components/DashboardLayout";
import { GlassCard } from "@/components/GlassCard";
import {
  getDonations,
  addDonation,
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

const donationSchema = z.object({
  donorName: z.string().min(1, "Your name is required"),
  itemType: z.string().min(1, "Select an item type"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  city: z.string().min(1, "City is required"),
  contact: z.string().min(5, "Contact number is required"),
  notes: z.string().optional(),
});

const statusColors: Record<string, string> = {
  Available: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Requested: "bg-amber-100 text-amber-700 border-amber-200",
  "Picked Up": "bg-indigo-100 text-indigo-700 border-indigo-200",
  "In Transit": "bg-blue-100 text-blue-700 border-blue-200",
  Delivered: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function DonorDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [openForm, setOpenForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const donationsData = await getDonations();
      setDonations(donationsData);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load donations. Please refresh.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const form = useForm<z.infer<typeof donationSchema>>({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      donorName: "",
      itemType: "Blanket",
      quantity: 10,
      city: "",
      contact: "",
      notes: "",
    },
  });

  async function onSubmit(values: z.infer<typeof donationSchema>) {
    setSubmitting(true);
    try {
      await addDonation({
        donorName: values.donorName.trim(),
        donorCity: values.city.trim(),
        donorContact: values.contact.trim(),
        itemType: values.itemType as Donation["itemType"],
        quantity: values.quantity,
        notes: values.notes?.trim() || "",
        status: "Available",
      });
      toast({
        title: "Donation listed!",
        description: `${values.quantity} ${values.itemType} added to the available pool.`,
      });
      setOpenForm(false);
      form.reset({
        donorName: "",
        itemType: "Blanket",
        quantity: 10,
        city: "",
        contact: "",
        notes: "",
      });
      await loadData();
    } catch {
      toast({
        title: "Error",
        description: "Failed to list donation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1B33]">Donor Dashboard</h1>
          <p className="text-slate-600 text-sm sm:text-base">
            Manage your winter essential donations and track their delivery.
          </p>
        </div>
        <Button
          onClick={() => setOpenForm((prev) => !prev)}
          className="bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:opacity-95"
        >
          <Plus className="w-4 h-4 mr-2" />
          List Donation
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <StatCard
          title="Total Listed"
          value={donations.length}
          icon={<Package className="w-5 h-5" />}
          color="bg-blue-500/10 text-blue-600 border-blue-200/50"
          iconBg="bg-blue-500/15 text-blue-600"
        />
        <StatCard
          title="Available"
          value={donations.filter((d) => d.status === "Available").length}
          icon={<CheckCircle className="w-5 h-5" />}
          color="bg-emerald-500/10 text-emerald-600 border-emerald-200/50"
          iconBg="bg-emerald-500/15 text-emerald-600"
        />
        <StatCard
          title="In Progress"
          value={donations.filter((d) =>
            ["Requested", "Picked Up", "In Transit"].includes(d.status)
          ).length}
          icon={<Clock className="w-5 h-5" />}
          color="bg-amber-500/10 text-amber-600 border-amber-200/50"
          iconBg="bg-amber-500/15 text-amber-600"
        />
        <StatCard
          title="Delivered"
          value={donations.filter((d) => d.status === "Delivered").length}
          icon={<CheckCircle className="w-5 h-5" />}
          color="bg-slate-500/10 text-slate-700 border-slate-200/60"
          iconBg="bg-slate-500/15 text-slate-700"
        />
      </div>

      {/* List Donation Form */}
      {openForm && (
        <GlassCard className="mb-8 border-amber-200/60 bg-amber-50/40">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-[#0B1B33]">List a New Donation</h3>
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
                name="donorName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Donor Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Meera Nair" />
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
                      <Input type="number" min={1} {...field} placeholder="10" />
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
                      <Input {...field} placeholder="e.g. Bengaluru" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contact"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Contact Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="+91 98765 43210" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Notes (optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Condition, sizes, pickup window..." rows={2} />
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
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Listing...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" /> List Donation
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

      {/* Donations Table */}
      <GlassCard className="border-slate-200/50">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-[#0B1B33]">Listed Donations</h3>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-amber-600" />}
        </div>
        {loading ? (
          <div className="space-y-3 py-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 w-full animate-pulse rounded-xl bg-slate-200/70" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/70">
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Donor</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Item</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Qty</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">City</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((donation) => (
                  <tr
                    key={donation.id}
                    className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-4 text-sm text-slate-700">{donation.donorName}</td>
                    <td className="py-4 text-sm font-medium text-[#0B1B33]">
                      {donation.itemType}
                    </td>
                    <td className="py-4 text-sm text-slate-600">{donation.quantity}</td>
                    <td className="py-4 text-sm text-slate-600">{donation.donorCity}</td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${statusColors[donation.status] ?? "bg-slate-100 text-slate-700 border-slate-200"}`}>
                        {donation.status}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/donation/${donation.id}`)}
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
                {donations.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No donations yet. List your first winter essential!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </DashboardLayout>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
  iconBg,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  iconBg: string;
}) {
  return (
    <GlassCard padding="md" className={`border ${color}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs sm:text-sm font-medium text-slate-500">{title}</p>
          <p className="text-2xl font-bold text-[#0B1B33]">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </div>
      </div>
    </GlassCard>
  );
}
