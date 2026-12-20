/**
 * SATVIK – Navbar
 * Glassmorphism navbar that blurs and shrinks on scroll.
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Flame, Shield, User, LogOut } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const NAV_LINKS = [
  { name: "Home", path: "/" },
  { name: "Donate", path: "/donate" },
  { name: "Request Help", path: "/request-help" },
  { name: "Volunteer", path: "/volunteer" },
  { name: "Admin", path: "/admin" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { toast } = useToast();

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 20);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav
      ref={navRef}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "glass-dark shadow-lg"
          : "bg-transparent"
      }`}
    >
      <div className="relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover:shadow-amber-500/50 transition-shadow">
                <Flame className="w-6 h-6 text-white" />
              </div>
              <span className="font-playfair text-xl font-bold tracking-tight text-white group-hover:text-amber-200 transition-colors">
                SATVIK
              </span>
            </Link>

            {/* Desktop links */}
            <div className="hidden md:flex items-center gap-8">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`text-sm font-medium transition-colors ${
                    isActive(link.path)
                      ? "text-amber-400"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <div className="flex items-center gap-4">
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-300 hover:text-white transition-colors px-4 py-2 rounded-full border border-slate-600/50 hover:border-amber-500/50"
                >
                  Login
                </Link>
                <Link
                  to="/get-started"
                  className="text-sm font-medium text-white bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2 rounded-full shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all transform hover:scale-[1.02]"
                >
                  Get Started
                </Link>
              </div>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={() => setOpen(!open)}
                className="text-slate-300 hover:text-white"
                aria-label="Toggle menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="glass-dark border-b border-white/10 md:hidden">
            <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setOpen(false)}
                  className={`block text-base font-medium py-3 px-4 rounded-xl transition-colors ${
                    isActive(link.path)
                      ? "bg-white/10 text-amber-400"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <div className="pt-4 space-y-3">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="block text-base font-medium py-3 px-4 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/get-started"
                  onClick={() => setOpen(false)}
                  className="block text-base font-medium py-3 px-4 rounded-xl text-white bg-gradient-to-r from-amber-500 to-orange-600 text-center transition-all transform hover:scale-[1.02]"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
