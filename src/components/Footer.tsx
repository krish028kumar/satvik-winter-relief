/**
 * SATVIK – Footer
 */

import { Link } from "react-router-dom";
import { Flame, Shield, Mail, Phone, MapPin } from "lucide-react";

const FOOTER_LINKS = [
  { name: "Home", path: "/" },
  { name: "Donate", path: "/donate" },
  { name: "Request Help", path: "/request-help" },
  { name: "Volunteer", path: "/volunteer" },
  { name: "Admin", path: "/admin" },
];

const COMPANY_LINKS = [
  { name: "Donor Dashboard", path: "/donor" },
  { name: "Shelter Requests", path: "/shelter" },
  { name: "Delivery Tracking", path: "/tracking" },
  { name: "Get Started", path: "/get-started" },
];

export function Footer() {
  return (
    <footer className="bg-[#0B1B33] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="col-span-1 lg:col-span-1">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                <Flame className="w-5 h-5 text-white" />
              </div>
              <span className="font-playfair text-xl font-bold text-white tracking-tight">
                SATVIK
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              Connecting donors of winter essentials with shelters and NGOs,
              powered by volunteers who deliver warmth to those who need it most.
            </p>
            <div className="flex gap-4 mt-6">
              <Link
                to="/admin"
                aria-label="Admin Dashboard"
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors text-slate-300"
              >
                <Shield className="w-5 h-5" />
              </Link>
              <a
                href="mailto:hello@satvik.org"
                aria-label="Email SATVIK"
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors text-slate-300"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Nav links */}
          <div>
            <h3 className="text-white font-semibold mb-6">Explore</h3>
            <ul className="space-y-3">
              {FOOTER_LINKS.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-white font-semibold mb-6">Company</h3>
            <ul className="space-y-3">
              {COMPANY_LINKS.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-6">Contact</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-sm text-slate-400">
                <MapPin className="w-5 h-5 mt-1 flex-shrink-0 text-amber-500" />
                <p className="leading-relaxed">123 Warmth Street, Bengaluru, Karnataka 560001</p>
              </li>
              <li className="flex items-center gap-3 text-sm text-slate-400">
                <Phone className="w-5 h-5 flex-shrink-0 text-amber-500" />
                <p>+91 80 2233 4455</p>
              </li>
              <li className="flex items-center gap-3 text-sm text-slate-400">
                <Mail className="w-5 h-5 flex-shrink-0 text-amber-500" />
                <p>hello@satvik.org</p>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            <p className="text-xs text-slate-500">
              Built for AWS Winter Hacks 2026 &bull; SATVIK Winter Relief Initiative
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-200/90 bg-white/5 border border-amber-400/25 rounded-full px-3 py-1">
              Built for AWS: Lambda + API Gateway + DynamoDB (ap-south-1)
            </span>
          </div>
          <div className="flex gap-6 text-xs text-slate-500">
            <span>Donor</span>
            <span>Shelter</span>
            <span>Volunteer</span>
            <span>Admin</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
