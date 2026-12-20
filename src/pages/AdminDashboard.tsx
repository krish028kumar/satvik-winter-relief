/**
 * SATVIK – Admin Dashboard
 * Live KPI cards, category breakdown chart, and searchable activity table from src/api.js.
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Shield, Truck, Search, RefreshCw, Package, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { DashboardLayout } from "@/components/DashboardLayout";
import { GlassCard } from "@/components/GlassCard";
import {
  getDonations,
  getRequests,
  getStats,
  type Donation,
  type Request,
  type Stats,
} from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

const CATEGORIES: Donation["itemType"][] = [
  "Blanket",
  "Jacket",
  "Sweater",
  "Winter Clothes",
  "Supplies",
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState<Stats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, donationsData, requestsData] = await Promise.all([
        getStats(),
        getDonations(),
        getRequests(),
      ]);
      setStats(statsData);
      setDonations(donationsData);
      setRequests(requestsData);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load admin overview.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categoryTotals = useMemo(() => {
    const totals = CATEGORIES.map((cat) => ({
      label: cat,
      value: donations
        .filter((d) => d.itemType === cat)
        .reduce((sum, d) => sum + Number(d.quantity || 0), 0),
    }));
    const max = Math.max(...totals.map((t) => t.value), 1);
    return { totals, max };
  }, [donations]);

  const allActivity = useMemo(
    () =>
      [
        ...donations.map((d) => ({
          id: d.id,
          linkId: d.id,
          type: "Donation",
          item: `${d.quantity} ${d.itemType}`,
          from: d.donorName,
          to: d.shelterName || "—",
          city: d.donorCity,
          status: d.status,
          date: d.updatedAt,
        })),
        ...requests.map((r) => ({
          id: r.id,
          linkId: r.donationId || r.id,
          type: "Request",
          item: `${r.quantity} ${r.itemType}`,
          from: r.shelterName,
          to: "Shelter Need",
          city: r.shelterCity,
          status: r.status,
          date: r.updatedAt || r.createdAt,
        })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [donations, requests]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allActivity;
    return allActivity.filter(
      (a) =>
        a.item.toLowerCase().includes(q) ||
        a.from.toLowerCase().includes(q) ||
        a.to.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q)
    );
  }, [allActivity, search]);

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1B33]">Admin Dashboard</h1>
          <p className="text-slate-600 text-sm sm:text-base">
            Live overview of all donations, requests, and deliveries.
          </p>
        </div>
        <Button variant="outline" onClick={loadData} disabled={loading}>
          {loading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <KPICard
          title="Total Donations"
          value={stats?.totalDonations ?? 0}
          icon={<Package className="w-5 h-5" />}
          color="bg-blue-500/10 text-blue-600 border-blue-200/50"
          iconBg="bg-blue-500/15 text-blue-600"
        />
        <KPICard
          title="Open Requests"
          value={stats?.openRequests ?? 0}
          icon={<Shield className="w-5 h-5" />}
          color="bg-amber-500/10 text-amber-600 border-amber-200/50"
          iconBg="bg-amber-500/15 text-amber-600"
        />
        <KPICard
          title="Deliveries Completed"
          value={stats?.deliveriesCompleted ?? 0}
          icon={<Truck className="w-5 h-5" />}
          color="bg-emerald-500/10 text-emerald-600 border-emerald-200/50"
          iconBg="bg-emerald-500/15 text-emerald-600"
        />
        <KPICard
          title="Active Volunteers"
          value={stats?.activeVolunteers ?? 0}
          icon={<Users className="w-5 h-5" />}
          color="bg-purple-500/10 text-purple-600 border-purple-200/50"
          iconBg="bg-purple-500/15 text-purple-600"
        />
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      ) : (
        <>
          {/* Chart + Search */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <GlassCard className="lg:col-span-7 border-slate-200/60" padding="lg">
              <h3 className="text-lg font-bold text-[#0B1B33] mb-6">
                Units Donated by Category
              </h3>
              <div className="h-56 w-full flex items-end gap-3 sm:gap-5 px-2 pb-2">
                {categoryTotals.totals.map((item) => {
                  const height = Math.max((item.value / categoryTotals.max) * 100, item.value > 0 ? 8 : 2);
                  return (
                    <div
                      key={item.label}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-2"
                    >
                      <span className="text-xs font-semibold text-[#0B1B33]">
                        {item.value}
                      </span>
                      <div
                        className="w-full max-w-[60px] bg-gradient-to-t from-amber-500 to-orange-500 rounded-t-lg transition-all duration-500"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[11px] sm:text-xs text-slate-500 mt-3 px-1 gap-2">
                {categoryTotals.totals.map((item) => (
                  <span key={item.label} className="flex-1 text-center truncate">
                    {item.label}
                  </span>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-5 border-slate-200/60" padding="lg">
              <h3 className="text-lg font-bold text-[#0B1B33] mb-4">Quick Search</h3>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search item, donor, city, status..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <p className="text-xs text-slate-500 mb-3">
                Showing {filtered.length} of {allActivity.length} records
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {filtered.slice(0, 8).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-100 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0B1B33] truncate">{a.item}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {a.from} &bull; {a.city}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/donation/${a.linkId}`)}
                    >
                      View
                    </Button>
                  </div>
                ))}
                {filtered.length === 0 && (
                  <div className="py-6 text-center text-slate-500 text-sm">
                    No matching activities.
                  </div>
                )}
              </div>
            </GlassCard>
          </div>

          {/* Full Activity Table */}
          <GlassCard className="border-slate-200/60">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-[#0B1B33]">All Activity</h3>
              <span className="text-xs font-medium text-slate-500">
                {filtered.length} records
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/70">
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Item</th>
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">From</th>
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">To</th>
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">City</th>
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 text-sm text-slate-600">{a.type}</td>
                      <td className="py-4 text-sm font-medium text-[#0B1B33]">{a.item}</td>
                      <td className="py-4 text-sm text-slate-600">{a.from}</td>
                      <td className="py-4 text-sm text-slate-600">{a.to}</td>
                      <td className="py-4 text-sm text-slate-600">{a.city}</td>
                      <td className="py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${statusColors[a.status] ?? "bg-slate-100 text-slate-700 border-slate-200"}`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/donation/${a.linkId}`)}
                        >
                          Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">
                        No records match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </>
      )}
    </DashboardLayout>
  );
}

function KPICard({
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
