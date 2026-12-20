/**
 * SATVIK – Home Page
 * Landing page with lazy-loaded 3D hero, live stats from src/api.js,
 * how-it-works, 3D donation categories, role cards, recent activity, CTA banner, and footer.
 */

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import {
  ArrowRight,
  CheckCircle,
  Clock,
  Truck,
  Users,
  Shield,
  ChevronRight,
  Flame,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GlassCard, GlassCardDark } from "@/components/GlassCard";
import { PageTransition } from "@/components/PageTransition";
import { CanvasErrorBoundary } from "@/components/CanvasErrorBoundary";
import { getDonations, getStats, type Donation, type Stats } from "@/api";

const HeroCanvas = lazy(() => import("@/three/HeroCanvas"));
const DonationCards3D = lazy(() => import("@/three/DonationCards3D"));

const HeroStaticFallback = () => (
  <div className="absolute inset-0 bg-gradient-to-br from-[#0B1B33] via-[#1F3A5F] to-[#0B1B33]">
    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-amber-500/20 blur-3xl" />
  </div>
);

const DonationCardsStaticFallback = () => (
  <div className="p-8 bg-gradient-to-br from-[#0B1B33] to-[#1F3A5F] text-center text-white/80 text-sm">
    Loading winter essentials showcase...
  </div>
);

const HOW_IT_WORKS = [
  {
    step: 1,
    title: "Donor lists items",
    desc: "Donors register winter essentials — blankets, jackets, sweaters, and supplies — with quantity and location.",
    icon: <Users className="w-6 h-6" />,
  },
  {
    step: 2,
    title: "Shelter requests needs",
    desc: "Shelters and NGOs submit requests for specific items, urgency, and delivery address.",
    icon: <Shield className="w-6 h-6" />,
  },
  {
    step: 3,
    title: "Volunteer picks up",
    desc: "Volunteers accept delivery assignments, collect items, and transport them to shelters.",
    icon: <Truck className="w-6 h-6" />,
  },
  {
    step: 4,
    title: "Everyone tracks delivery",
    desc: "Donors, shelters, and volunteers follow the delivery status in real time until it's delivered.",
    icon: <CheckCircle className="w-6 h-6" />,
  },
];

const ROLE_CARDS = [
  {
    role: "Donor",
    path: "/donor",
    desc: "Donate blankets, jackets, sweaters, winter clothes, or supplies. List your items in minutes.",
    color: "bg-amber-500/10 text-amber-700 border-amber-200/50",
    icon: <Shield className="w-7 h-7" />,
  },
  {
    role: "Shelter / NGO",
    path: "/shelter",
    desc: "Request winter essentials for your community. Specify urgency, quantity, and delivery address.",
    color: "bg-blue-500/10 text-blue-700 border-blue-200/50",
    icon: <Users className="w-7 h-7" />,
  },
  {
    role: "Volunteer",
    path: "/volunteer",
    desc: "Pick up donations and deliver them to shelters. Track your impact across every step.",
    color: "bg-emerald-500/10 text-emerald-700 border-emerald-200/50",
    icon: <Truck className="w-7 h-7" />,
  },
  {
    role: "Admin",
    path: "/admin",
    desc: "Manage all donations, requests, and deliveries from a single dashboard with full visibility.",
    color: "bg-slate-500/10 text-slate-700 border-slate-200/50",
    icon: <Clock className="w-7 h-7" />,
  },
];

function statusBadge(status: string) {
  const config: Record<string, string> = {
    Available: "bg-emerald-100 text-emerald-700 border-emerald-200",
    Requested: "bg-amber-100 text-amber-700 border-amber-200",
    "Picked Up": "bg-indigo-100 text-indigo-700 border-indigo-200",
    "In Transit": "bg-blue-100 text-blue-700 border-blue-200",
    Delivered: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return `text-xs font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${
    config[status] ?? "bg-slate-100 text-slate-700 border-slate-200"
  }`;
}

export default function Index() {
  const pageRef = useRef<HTMLDivElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentDonations, setRecentDonations] = useState<Donation[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([getStats(), getDonations()])
      .then(([statsData, donationsData]) => {
        if (!active) return;
        setStats(statsData);
        setRecentDonations(donationsData.slice(0, 6));
      })
      .catch(() => {
        // Keep page functional even if stats fail to load
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !heroTextRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".reveal-line",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "opacity,transform",
        }
      );
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const statItems = [
    { label: "Blankets Donated", value: stats ? `${stats.blanketsDonated.toLocaleString()}` : "—" },
    { label: "Families Helped", value: stats ? `${stats.familiesHelped.toLocaleString()}` : "—" },
    { label: "Partner Shelters", value: stats ? `${stats.partnerShelters}` : "—" },
    { label: "Active Volunteers", value: stats ? `${stats.activeVolunteers}` : "—" },
  ];

  return (
    <PageTransition className="min-h-screen bg-[#FFF8F0] text-[#0B1B33] selection:bg-amber-200 selection:text-[#0B1B33]">
      <div ref={pageRef}>
        <Navbar />

        {/* Hero Section */}
        <section className="relative min-h-[640px] h-[90vh] max-h-[920px] flex items-center justify-center overflow-hidden bg-[#0B1B33]">
          <div className="absolute inset-0 z-0">
            <CanvasErrorBoundary fallback={<HeroStaticFallback />}>
              <Suspense fallback={<HeroStaticFallback />}>
                <HeroCanvas />
              </Suspense>
            </CanvasErrorBoundary>
          </div>
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0B1B33]/85 via-[#0B1B33]/40 to-[#0B1B33]/25 pointer-events-none" />
          <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 text-center">
            <div ref={heroTextRef}>
              <h1 className="reveal-line font-playfair text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-tight mb-6 text-shadow">
                Connecting Warmth.
                <br />
                <span className="gradient-amber">Spreading Hope.</span>
              </h1>
              <p className="reveal-line text-base sm:text-lg md:text-xl text-slate-200 max-w-2xl mx-auto mb-10 font-light">
                SATVIK connects donors of winter essentials with shelters and NGOs.
                Volunteers deliver blankets, jackets, sweaters, and supplies to those
                who need them most this winter.
              </p>
              <div className="reveal-line flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link
                  to="/donor"
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-full shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-[1.02] transition-all transform flex items-center justify-center gap-2"
                >
                  Donate Now <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/shelter"
                  className="w-full sm:w-auto px-8 py-4 bg-white/10 backdrop-blur-md border border-white/20 text-white font-semibold rounded-full hover:bg-white/20 hover:scale-[1.02] transition-all transform flex items-center justify-center gap-2"
                >
                  Request Essentials <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/volunteer"
                  className="w-full sm:w-auto px-8 py-4 bg-white/10 backdrop-blur-md border border-white/20 text-white font-semibold rounded-full hover:bg-white/20 hover:scale-[1.02] transition-all transform flex items-center justify-center gap-2"
                >
                  Become a Volunteer <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Watch the story (clean placeholder replacing broken Sketchfab embed) */}
        <section className="py-16 md:py-20 bg-white/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold text-[#0B1B33] mb-3">
                Watch the Story
              </h2>
              <p className="text-slate-600 max-w-2xl mx-auto">
                See how SATVIK delivers warmth to communities across India.
              </p>
            </div>
            <div className="glass rounded-2xl overflow-hidden shadow-xl max-w-4xl mx-auto bg-gradient-to-br from-[#0B1B33] via-[#1F3A5F] to-[#0B1B33] p-8 md:p-14 text-center text-white border border-white/20">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-amber-500/30">
                <Flame className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-playfair text-2xl md:text-3xl font-bold mb-3">
                From Your Wardrobe to a Warm Night
              </h3>
              <p className="text-slate-200 max-w-xl mx-auto text-sm md:text-base mb-8">
                Every listed donation is matched with a verified shelter and carried
                by a local volunteer from doorstep to shelter across Bengaluru, Delhi,
                Mumbai, Chennai, Shimla, Jaipur, Kolkata, Hyderabad, and Pune.
              </p>
              <Link
                to="/tracking"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-sm font-semibold transition-colors"
              >
                Track Active Deliveries <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Impact Stats */}
        <section className="py-16 md:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
              {statItems.map((stat) => (
                <GlassCard
                  key={stat.label}
                  padding="lg"
                  className="text-center border-amber-100/50 bg-white/80"
                >
                  <div className="flex flex-col">
                    <span className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#0B1B33] font-playfair">
                      {stat.value}
                    </span>
                    <span className="text-xs sm:text-sm md:text-base text-slate-600 mt-2 font-medium">
                      {stat.label}
                    </span>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 md:py-24 bg-[#FFF8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-[#0B1B33] mb-4">
                How It Works
              </h2>
              <p className="text-slate-600 max-w-2xl mx-auto">
                Simple steps that connect warmth with those who need it.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              {HOW_IT_WORKS.map((step) => (
                <div key={step.title} className="relative group">
                  <GlassCard padding="lg" className="border-amber-100/50 h-full">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-full bg-white border border-amber-200 flex items-center justify-center text-amber-600 shadow-sm shrink-0">
                        {step.icon}
                      </div>
                      <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                        Step {step.step}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#0B1B33] mb-2">
                      {step.title}
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      {step.desc}
                    </p>
                  </GlassCard>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What You Can Donate (3D) */}
        <section className="py-16 md:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-[#0B1B33] mb-4">
                What You Can Donate
              </h2>
              <p className="text-slate-600 max-w-2xl mx-auto">
                Every item counts. Donate winter essentials that bring comfort and warmth.
              </p>
            </div>
            <div className="rounded-2xl overflow-hidden shadow-2xl border border-slate-200/40">
              <CanvasErrorBoundary fallback={<DonationCardsStaticFallback />}>
                <Suspense fallback={<DonationCardsStaticFallback />}>
                  <DonationCards3D />
                </Suspense>
              </CanvasErrorBoundary>
            </div>
          </div>
        </section>

        {/* Role Cards */}
        <section className="py-16 md:py-24 bg-[#FFF8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-[#0B1B33] mb-4">
                Join the Mission
              </h2>
              <p className="text-slate-600 max-w-2xl mx-auto">
                There&apos;s a role for everyone in this winter relief initiative.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {ROLE_CARDS.map((role) => (
                <Link key={role.role} to={role.path} className="block group">
                  <GlassCard
                    padding="lg"
                    className={`text-center border h-full ${role.color}`}
                  >
                    <div
                      className={`w-14 h-14 rounded-2xl ${role.color} flex items-center justify-center mx-auto mb-6 shadow-sm`}
                    >
                      {role.icon}
                    </div>
                    <h3 className="text-xl font-bold text-[#0B1B33] mb-2">
                      {role.role}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {role.desc}
                    </p>
                  </GlassCard>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Activity (live from src/api.js) */}
        <section className="py-16 md:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#0B1B33]">
                  Recent Activity
                </h2>
                <p className="text-slate-600 text-sm sm:text-base">
                  Latest donations and deliveries across India
                </p>
              </div>
              <Link
                to="/admin"
                className="text-sm font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                View all <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentDonations.map((activity) => (
                <Link key={activity.id} to={`/donation/${activity.id}`} className="block">
                  <GlassCard padding="md" className="border-slate-200/50 h-full">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                          {activity.quantity} {activity.itemType}
                        </span>
                        <h3 className="text-lg font-bold text-[#0B1B33] mt-1 truncate">
                          {activity.shelterName ? `to ${activity.shelterName}` : "Open for shelters"}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1">
                          {activity.donorCity}
                        </p>
                      </div>
                      <span className={statusBadge(activity.status)}>
                        {activity.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Users className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        by {activity.volunteerName || activity.donorName}
                      </span>
                      <span>•</span>
                      <span className="whitespace-nowrap">
                        {new Date(activity.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </GlassCard>
                </Link>
              ))}
              {recentDonations.length === 0 && (
                <div className="col-span-full py-10 text-center text-slate-500 text-sm">
                  Loading recent activity...
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 md:py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <GlassCardDark padding="lg" className="text-center border-amber-200/30 relative overflow-hidden bg-[#0B1B33]/90">
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10">
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 font-playfair">
                  This winter, be someone&apos;s warmth.
                </h2>
                <p className="text-slate-200 mb-8 max-w-lg mx-auto text-sm sm:text-base">
                  Join SATVIK today. Donate, request help, or volunteer — every action
                  brings comfort to someone facing the cold.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link
                    to="/get-started"
                    className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold rounded-full shadow-lg shadow-amber-500/40 hover:shadow-amber-500/60 hover:scale-[1.02] transition-all transform"
                  >
                    Get Started
                  </Link>
                </div>
              </div>
            </GlassCardDark>
          </div>
        </section>

        <Footer />
      </div>
    </PageTransition>
  );
}
