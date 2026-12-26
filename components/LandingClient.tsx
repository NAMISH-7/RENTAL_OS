'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  FileSearch,
  KeyRound,
  Link2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
  Wrench,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { FadeIn } from '@/components/MotionPrimitives'

type RoleTab = 'landlord' | 'tenant'
type ReviewFilter = 'all' | 'landlord' | 'tenant'

const LANDLORD_BENTO = [
  {
    title: 'Portfolio & Invite Links',
    desc: 'Create units in seconds and share a one-click join link. Tenants onboard themselves and their first rent bill generates automatically.',
    icon: Link2,
    badge: 'Zero Spreadsheets',
    span: 'md:col-span-2',
  },
  {
    title: 'AI Maintenance Triage',
    desc: 'Incoming tenant photos are instantly categorized by urgency with recommended contractor steps.',
    icon: Wrench,
    badge: 'Gemini AI',
    span: 'md:col-span-1',
  },
  {
    title: 'Vision Move-In / Out Diff',
    desc: 'Compare move-in baselines against move-out photos to separate genuine damage from normal wear and tear.',
    icon: Camera,
    badge: 'Vision AI',
    span: 'md:col-span-1',
  },
  {
    title: 'Lease Red-Flag Scanner & Rent Ledger',
    desc: 'Generate monthly rent schedules with automated late flags and scan residential lease agreements for risky or unusual clauses.',
    icon: FileSearch,
    badge: 'Risk Protection',
    span: 'md:col-span-2',
  },
]

const TENANT_BENTO = [
  {
    title: 'Verified Tenant Passport',
    desc: 'Every on-time rent payment builds your portable reputation score—unlocking Silver and Gold tiers you can share with future landlords.',
    icon: ShieldCheck,
    badge: 'Portable Trust',
    span: 'md:col-span-2',
  },
  {
    title: 'Clear Rent Status',
    desc: 'See upcoming due dates, amounts, and complete payment history with one-click payment confirmation.',
    icon: Wallet,
    badge: 'Real-Time',
    span: 'md:col-span-1',
  },
  {
    title: 'Instant Issue Reporting',
    desc: 'Snap a photo of a leak or broken appliance and get immediate safety & next-step guidance.',
    icon: Wrench,
    badge: 'AI Guided',
    span: 'md:col-span-1',
  },
  {
    title: 'Transparent Tenancy Records',
    desc: 'Direct visibility into your residence details, landlord contact, and live maintenance ticket resolution status.',
    icon: KeyRound,
    badge: 'Resident Portal',
    span: 'md:col-span-2',
  },
]

const REVIEWS = [
  {
    name: 'Rohan Mehta',
    role: 'Property Manager · 14 Units',
    type: 'landlord' as const,
    rating: 5,
    quote:
      'We replaced four messy spreadsheets and endless WhatsApp threads in one afternoon. The one-click invite links and automated rent ledger saved me hours every month.',
  },
  {
    name: 'Ananya Sharma',
    role: 'Tenant · Gold Passport',
    type: 'tenant' as const,
    rating: 5,
    quote:
      'Having a shareable Tenant Passport helped me secure my new apartment without negotiating a higher deposit. My new landlord loved seeing verified on-time payments.',
  },
  {
    name: 'Vikram Nair',
    role: 'Landlord · 6 Apartments',
    type: 'landlord' as const,
    rating: 5,
    quote:
      'The Move-In / Move-Out AI inspection diff completely eliminated deposit disputes. It separates normal wall scuffs from real damage objectively.',
  },
  {
    name: 'Priya Krishnan',
    role: 'Tenant · Silver Passport',
    type: 'tenant' as const,
    rating: 5,
    quote:
      'When my kitchen sink started leaking at 10 PM, AI triage immediately told me which shutoff valve to turn and flagged it as high urgency for my landlord.',
  },
  {
    name: 'Siddharth Kapoor',
    role: 'Portfolio Owner · 22 Units',
    type: 'landlord' as const,
    rating: 5,
    quote:
      'Cleanest rental software I have ever used. Dark mode, instant filters for overdue rent, and lease red-flag scanning make it feel like Linear for real estate.',
  },
  {
    name: 'Meera Deshmukh',
    role: 'Tenant · Gold Passport',
    type: 'tenant' as const,
    rating: 5,
    quote:
      'Everything I need—rent due dates, maintenance updates, and my digital passport—is in one calm, uncluttered portal.',
  },
]

export function LandingClient({ dashboardHref }: { dashboardHref: string | null }) {
  const [heroRole, setHeroRole] = useState<RoleTab>('landlord')
  const [featureRole, setFeatureRole] = useState<RoleTab>('landlord')
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all')

  const visibleReviews = REVIEWS.filter((r) =>
    reviewFilter === 'all' ? true : r.type === reviewFilter
  )

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-white/10 bg-[#FAFAFA]/80 dark:bg-[#09090B]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo />

          <nav className="hidden md:flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <a
              href="#features"
              className="px-3 py-2 rounded-lg hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
            >
              Features
            </a>
            <button
              type="button"
              onClick={() => {
                setFeatureRole('landlord')
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="px-3 py-2 rounded-lg hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
            >
              For Landlords
            </button>
            <button
              type="button"
              onClick={() => {
                setFeatureRole('tenant')
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="px-3 py-2 rounded-lg hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer transition-colors"
            >
              For Tenants
            </button>
            <a
              href="#reviews"
              className="px-3 py-2 rounded-lg hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
            >
              Reviews
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-4 py-2 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-xs"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex items-center rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-4 py-2 text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-xs"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-80 max-w-3xl rounded-full bg-gradient-to-r from-indigo-500/15 via-emerald-500/10 to-sky-500/15 blur-3xl dark:from-indigo-500/20 dark:via-emerald-500/10 dark:to-purple-500/20"
        />

        <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <FadeIn className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-3.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span>AI-Native Property Operating System</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-zinc-950 dark:text-white leading-[1.08]">
                Modern renting, built on clarity and trust.
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
                Manage units, automate rent tracking, build verified Tenant Passports, and let AI handle maintenance triage, move-out damage diffs, and lease red flags.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {dashboardHref ? (
                  <Link
                    href={dashboardHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-5 py-3 text-sm font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 shadow-sm transition-all active:scale-[0.98]"
                  >
                    <span>Open Your Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-5 py-3 text-sm font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 shadow-sm transition-all active:scale-[0.98]"
                    >
                      <span>Start Free Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] px-5 py-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/10 shadow-xs transition-all active:scale-[0.98]"
                    >
                      <span>Sign in</span>
                    </Link>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  One-click tenant invites
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Gemini Vision inspections
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Shareable Tenant Passports
                </span>
              </div>
            </FadeIn>

            {/* Interactive Hero Showcase Card */}
            <FadeIn delay={0.1} className="lg:col-span-6">
              <div className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] shadow-xl shadow-zinc-950/5 dark:shadow-black/40 overflow-hidden">
                {/* Mock Window Chrome + Role Switcher */}
                <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B]/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-white/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-white/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-white/20" />
                  </div>

                  <div className="inline-flex rounded-xl bg-zinc-200/70 dark:bg-white/10 p-0.5">
                    {(['landlord', 'tenant'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setHeroRole(tab)}
                        className={`relative px-3 py-1 text-[11px] font-semibold rounded-lg cursor-pointer capitalize transition-colors ${
                          heroRole === tab
                            ? 'text-zinc-950 dark:text-white'
                            : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                        }`}
                      >
                        {heroRole === tab && (
                          <motion.span
                            layoutId="heroRolePill"
                            transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                            className="absolute inset-0 rounded-lg bg-white dark:bg-[#111113] shadow-xs"
                          />
                        )}
                        <span className="relative z-10">
                          {tab === 'landlord' ? 'Landlord View' : 'Tenant View'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 sm:p-6 min-h-[320px]">
                  <AnimatePresence mode="wait">
                    {heroRole === 'landlord' ? (
                      <motion.div
                        key="landlord-preview"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B] p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              Occupancy
                            </p>
                            <p className="text-lg font-bold mt-0.5">94%</p>
                          </div>
                          <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B] p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              Rent Roll
                            </p>
                            <p className="text-lg font-bold mt-0.5">₹2.4L</p>
                          </div>
                          <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/70 dark:bg-[#18181B] p-3">
                            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              AI Triage
                            </p>
                            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                              1 Open
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 p-4 space-y-3 bg-white dark:bg-[#18181B]/60">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                              <span className="text-xs font-semibold">Flat 4B · Plumbing</span>
                            </div>
                            <span className="rounded-full bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase">
                              High Urgency
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-300">
                            &ldquo;Water dripping from the P-trap under the kitchen sink.&rdquo;
                          </p>
                          <div className="rounded-lg bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 p-2.5 flex items-start gap-2 text-[11px] text-indigo-900 dark:text-indigo-200">
                            <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                            <span>
                              AI Advice: Shut off under-sink valve immediately and dispatch a plumber within 24 hours.
                            </span>
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 px-4 py-3 flex items-center justify-between text-xs">
                          <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            Flat 2A · Move-Out Inspection Diff
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            Normal Wear Only
                          </span>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="tenant-preview"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4"
                      >
                        <div className="rounded-2xl bg-gradient-to-br from-white via-white to-indigo-50/80 dark:from-zinc-950 dark:via-[#111113] dark:to-indigo-950/60 text-zinc-950 dark:text-white p-5 space-y-4 border border-zinc-200/90 dark:border-white/10">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              <ShieldCheck className="h-4 w-4" />
                              Verified Tenant Passport
                            </span>
                            <span className="rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 dark:border-amber-400/30 px-2.5 py-0.5 text-[10px] font-semibold">
                              Gold Tier
                            </span>
                          </div>
                          <div className="flex items-end justify-between">
                            <div>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Ananya Sharma
                              </p>
                              <p className="text-3xl font-extrabold tracking-tight mt-0.5">
                                60{' '}
                                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                  pts
                                </span>
                              </p>
                            </div>
                            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5" />6 on-time months
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-zinc-200/80 dark:bg-white/10 overflow-hidden">
                            <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 dark:from-emerald-400 dark:to-amber-300" />
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200/80 dark:border-white/10 p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                              <Clock className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold">Next Rent · ₹24,000</p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                Due 5th of next month · +10 pts on time
                              </p>
                            </div>
                          </div>
                          <span className="rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-3 py-1.5 text-[11px] font-semibold">
                            Mark Paid
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Role-Based Bento Feature Showcase */}
      <section
        id="features"
        className="py-20 border-t border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-[#0C0C0E]"
      >
        <div className="max-w-6xl mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Built for Both Sides of the Lease
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white">
                One platform. Two tailored experiences.
              </h2>
            </div>

            {/* Animated Role Tab Switcher */}
            <div className="inline-flex rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-zinc-100/80 dark:bg-[#111113] p-1 self-start">
              {(
                [
                  { key: 'landlord', label: 'Landlord Tools', icon: Building2 },
                  { key: 'tenant', label: 'Tenant Experience', icon: KeyRound },
                ] as const
              ).map((item) => {
                const Icon = item.icon
                const active = featureRole === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFeatureRole(item.key)}
                    className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'text-zinc-950 dark:text-white'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="featureBentoPill"
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                        className="absolute inset-0 rounded-xl bg-white dark:bg-[#1E1E22] shadow-xs border border-zinc-200/60 dark:border-white/10"
                      />
                    )}
                    <Icon className="h-3.5 w-3.5 relative z-10" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={featureRole}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {(featureRole === 'landlord' ? LANDLORD_BENTO : TENANT_BENTO).map((card) => {
                const Icon = card.icon
                return (
                  <motion.div
                    key={card.title}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.18 }}
                    className={`${card.span} group rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs hover:shadow-md hover:border-zinc-300 dark:hover:border-white/20 transition-all space-y-4`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-zinc-100 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                        {card.badge}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-zinc-950 dark:text-white">
                        {card.title}
                      </h3>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* User Reviews / Testimonials Section */}
      <section
        id="reviews"
        className="py-20 border-t border-zinc-200/70 dark:border-white/10 overflow-hidden"
      >
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Trusted by Landlords &amp; Tenants
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white">
                Loved on both sides of the door.
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-1 gap-1 self-start">
              {(
                [
                  { key: 'all', label: 'All Reviews' },
                  { key: 'landlord', label: 'Landlords' },
                  { key: 'tenant', label: 'Tenants' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setReviewFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    reviewFilter === f.key
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Smooth Pause-on-Hover Marquee when showing All, or Responsive Grid when filtered */}
          {reviewFilter === 'all' ? (
            <div className="relative -mx-6 px-6 overflow-hidden">
              <div className="flex gap-4 w-max animate-marquee">
                {[...REVIEWS, ...REVIEWS].map((rev, idx) => (
                  <div
                    key={`${rev.name}-${idx}`}
                    className="w-[330px] sm:w-[370px] shrink-0 rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs hover:border-zinc-300 dark:hover:border-white/25 transition-colors flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-0.5 text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide border ${
                            rev.type === 'landlord'
                              ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          }`}
                        >
                          {rev.type}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        &ldquo;{rev.quote}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center gap-3 pt-3 border-t border-zinc-100 dark:border-white/10">
                      <div className="h-9 w-9 rounded-full bg-zinc-900 dark:bg-white/10 text-white text-xs font-bold flex items-center justify-center">
                        {rev.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-zinc-900 dark:text-white">
                          {rev.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{rev.role}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {visibleReviews.map((rev) => (
                <motion.div
                  key={rev.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-zinc-200/90 dark:border-white/10 bg-white dark:bg-[#111113] p-6 shadow-xs flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide border ${
                          rev.type === 'landlord'
                            ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                        }`}
                      >
                        {rev.type}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                  <div className="flex items-center gap-3 pt-3 border-t border-zinc-100 dark:border-white/10">
                    <div className="h-9 w-9 rounded-full bg-zinc-900 dark:bg-white/10 text-white text-xs font-bold flex items-center justify-center">
                      {rev.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-900 dark:text-white">{rev.name}</p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{rev.role}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Final Conversion Banner */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-br from-white via-zinc-50 to-indigo-50/70 dark:from-[#111113] dark:via-[#111113] dark:to-indigo-950/40 border border-zinc-200/90 dark:border-white/10 text-zinc-950 dark:text-white p-8 sm:p-14 text-center space-y-6 relative overflow-hidden shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-56 w-96 rounded-full bg-indigo-500/15 dark:bg-indigo-500/25 blur-3xl"
          />
          <div className="relative space-y-3 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-white/10 border border-zinc-200/90 dark:border-white/10 px-3 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
              <ShieldAlert className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Ready in under 60 seconds</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Upgrade how you manage every lease.
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
              Create your landlord workspace or activate your verified Tenant Passport today.
            </p>
          </div>
          <div className="relative flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href={dashboardHref || '/signup'}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-6 py-3 text-sm font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-xs"
            >
              <span>{dashboardHref ? 'Open Dashboard' : 'Get Started Free'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!dashboardHref && (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/90 dark:border-white/15 bg-white dark:bg-white/5 px-6 py-3 text-sm font-semibold text-zinc-800 dark:text-white hover:bg-zinc-50 dark:hover:bg-white/10 transition-colors"
              >
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Structured Multi-Column Footer */}
      <footer className="border-t border-zinc-200/80 dark:border-white/10 bg-white dark:bg-[#09090B]">
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-xs">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <BrandLogo size="sm" />
            <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Executive property management powered by Supabase and Gemini AI.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-zinc-900 dark:text-white">Platform</p>
            <ul className="space-y-2 text-zinc-500 dark:text-zinc-400">
              <li>
                <a href="#features" className="hover:text-zinc-900 dark:hover:text-white transition">
                  Landlord Tools
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-zinc-900 dark:hover:text-white transition">
                  Tenant Passport
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-zinc-900 dark:hover:text-white transition">
                  Customer Reviews
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-zinc-900 dark:text-white">AI Modules</p>
            <ul className="space-y-2 text-zinc-500 dark:text-zinc-400">
              <li>Maintenance Triage</li>
              <li>Move-In / Out Diff</li>
              <li>Lease Red-Flag Scanner</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-zinc-900 dark:text-white">Account</p>
            <ul className="space-y-2 text-zinc-500 dark:text-zinc-400">
              <li>
                <Link href="/login" className="hover:text-zinc-900 dark:hover:text-white transition">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-zinc-900 dark:hover:text-white transition">
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-zinc-100 dark:border-white/5 py-5 px-6 text-center text-[11px] text-zinc-400">
          © {new Date().getFullYear()} Rental OS. Built for modern landlords and tenants.
        </div>
      </footer>
    </div>
  )
}
