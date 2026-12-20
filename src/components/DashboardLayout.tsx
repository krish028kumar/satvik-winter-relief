/**
 * SATVIK – DashboardLayout
 * Shared responsive sidebar + top bar + working role switcher for all dashboards.
 */

import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  HeartHandshake,
  Home,
  Building2,
  Truck,
  MapPin,
  Shield,
  LogOut,
  Menu,
  X,
  Flame,
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const ROLES = [
  { id: "donor", label: "Donor", path: "/donor", icon: <HeartHandshake className="w-4 h-4" /> },
  { id: "shelter", label: "Shelter / NGO", path: "/shelter", icon: <Building2 className="w-4 h-4" /> },
  { id: "volunteer", label: "Volunteer", path: "/volunteer", icon: <Truck className="w-4 h-4" /> },
  { id: "admin", label: "Admin", path: "/admin", icon: <Shield className="w-4 h-4" /> },
];

const SIDEBAR_ITEMS = [
  { id: "home", label: "Home", path: "/", icon: <Home className="w-5 h-5" /> },
  { id: "donor", label: "Donor Dashboard", path: "/donor", icon: <HeartHandshake className="w-5 h-5" /> },
  { id: "shelter", label: "Shelter / NGO", path: "/shelter", icon: <Building2 className="w-5 h-5" /> },
  { id: "volunteer", label: "Volunteer Pickups", path: "/volunteer", icon: <Truck className="w-5 h-5" /> },
  { id: "tracking", label: "Delivery Tracking", path: "/tracking", icon: <MapPin className="w-5 h-5" /> },
  { id: "admin", label: "Admin Overview", path: "/admin", icon: <LayoutDashboard className="w-5 h-5" /> },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const currentRole = location.pathname.startsWith("/shelter")
    ? "shelter"
    : location.pathname.startsWith("/volunteer") || location.pathname.startsWith("/tracking")
      ? "volunteer"
      : location.pathname.startsWith("/admin")
        ? "admin"
        : "donor";

  // Close mobile sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex flex-col">
      {/* Top Bar */}
      <header className="glass-dark border-b border-white/10 sticky top-0 z-40">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen((prev) => !prev)}
                className="md:hidden p-2 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
                aria-label="Toggle sidebar"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              <Link to="/" className="flex items-center gap-2 group">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
                  <Flame className="w-5 h-5 text-white" />
                </div>
                <span className="font-playfair font-bold text-white text-lg tracking-tight">
                  SATVIK
                </span>
              </Link>
            </div>

            {/* Role Switcher */}
            <div className="hidden lg:flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Role
              </span>
              <div className="flex items-center gap-1 rounded-xl bg-white/10 border border-white/10 p-1">
                {ROLES.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => navigate(role.path)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      currentRole === role.id
                        ? "bg-amber-500 text-white shadow-sm"
                        : "text-slate-300 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {role.icon}
                    <span>{role.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Profile */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <p className="text-sm font-medium text-white capitalize">{currentRole} View</p>
                <p className="text-xs text-slate-300">Winter Relief</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-sm font-semibold shadow-lg shadow-amber-500/30 uppercase">
                {currentRole.slice(0, 2)}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 top-16 z-30 w-64 bg-[#0B1B33] border-r border-white/10 transform transition-transform duration-300 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:translate-x-0 shrink-0`}
        >
          <div className="flex h-full flex-col">
            <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
              {SIDEBAR_ITEMS.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      active
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                        : "text-slate-300 hover:text-white hover:bg-white/5 border border-transparent"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  toast({
                    title: "Signed out",
                    description: "You have been logged out successfully.",
                  });
                  navigate("/login");
                }}
                className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 py-6 md:py-8 px-4 sm:px-6 lg:px-10">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
