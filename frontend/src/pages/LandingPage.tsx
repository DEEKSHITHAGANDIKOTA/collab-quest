import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Code2,
  Coins,
  Compass,
  Sparkles,
  Star,
  Terminal,
  Trophy,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MatchPeer } from '../types';

const QUICK_SKILLS = ['System Design', 'React', 'Spring Boot', 'Docker', 'DSA', 'UI/UX', 'Python'];

export const LandingPage: React.FC = () => {
  const { user, login, showToast } = useAuth();
  const navigate = useNavigate();

  const [wantSkill, setWantSkill] = useState('System Design');
  const [activeTab, setActiveTab] = useState<'match' | 'chat' | 'reminders'>('match');

  const { data: liveMatches } = useQuery<{ items: MatchPeer[]; total: number }>({
    queryKey: ['landing-live-matches', wantSkill],
    queryFn: () => apiRequest(`/matches?q=${encodeURIComponent(wantSkill)}`),
  });

  const handleDemo = async (email: string) => {
    try {
      await login(email, 'Demo@1234');
      showToast('Signed into Collab Quest demo!');
      navigate('/discover');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Demo login failed');
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Centered Webflow Bento Hero (Distinct from 2-col split layouts) */}
      <section className="cq-subtle-grid border-b border-slate-200 bg-gradient-to-b from-slate-50/80 via-white to-white pt-14 pb-16 sm:pt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Centered Headline Block */}
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 shadow-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Peer-to-Peer Skill Exchange · 24 Active Mentors Online
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-950 sm:text-6xl">
              Learn Any Skill by Teaching What You Know.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Trade 1-on-1 mentorship sessions using atomic Skill Credits, collaborate in real-time
              Socket.IO code rooms, and unlock weekly XP quests.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-blue-600"
              >
                <Compass className="h-4 w-4" />
                Explore Skill Matches
              </Link>
              <Link
                to="/quests"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3.5 text-sm font-bold text-slate-900 transition hover:bg-slate-50"
              >
                View Leaderboard
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            {!user && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  1-Click Demo:
                </span>
                <button
                  onClick={() => handleDemo('alex@collabquest.dev')}
                  className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm transition hover:border-blue-500 hover:text-blue-700"
                >
                  Deekshitha (Spring Boot + React)
                </button>
                <button
                  onClick={() => handleDemo('aarav@collabquest.dev')}
                  className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm transition hover:border-emerald-500 hover:text-emerald-700"
                >
                  Aarav (System Design + Docker)
                </button>
              </div>
            )}
          </div>

          {/* Full-Width Webflow Bento Mosaic Grid (Photos + Live Widget) */}
          <div className="mt-14 grid gap-4 md:grid-cols-12">
            {/* Tall Left Photo Tile */}
            <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 md:col-span-5">
              <img
                src="/images/collab-pair.jpg"
                alt="1-on-1 Developer Pair Programming"
                className="h-80 w-full object-cover transition duration-500 group-hover:scale-105 md:h-[420px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur">
                  1-on-1 Live Mentorship
                </span>
                <h2 className="font-display mt-2 text-xl font-bold">
                  Pair-Programming &amp; Architecture Reviews
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Jitsi video rooms + live synced Socket.IO session notepads.
                </p>
              </div>
            </div>

            {/* Center Live Skill-Matcher Mosaic Column */}
            <div className="flex flex-col justify-between gap-4 md:col-span-4">
              <div className="flex-1 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    Live Smart Matcher
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    ● Real-Time API
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {QUICK_SKILLS.slice(0, 5).map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => setWantSkill(sk)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                        wantSkill === sk
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {sk}
                    </button>
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  {(liveMatches?.items ?? []).slice(0, 2).map((peer) => (
                    <div
                      key={peer._id}
                      className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">{peer.name}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {peer.skillsOffered.map((s) => s.name).slice(0, 2).join(' · ')}
                        </p>
                      </div>
                      <span className="ml-2 shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                        {peer.matchScore}%
                      </span>
                    </div>
                  ))}
                </div>

                <Link
                  to="/discover"
                  className="mt-4 block w-full rounded-xl bg-blue-600 py-2 text-center text-xs font-bold text-white transition hover:bg-blue-700"
                >
                  Open Full Match Feed →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-3xl border border-slate-200 bg-slate-950 p-4 text-white">
                  <Coins className="h-5 w-5 text-amber-400" />
                  <p className="mt-2 text-xl font-extrabold">1:1</p>
                  <p className="text-[11px] text-slate-400">Atomic Credit Economy</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-blue-50 p-4">
                  <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
                  <p className="mt-2 text-xl font-extrabold text-slate-900">4.8★</p>
                  <p className="text-[11px] text-slate-600">Verified Peer Ratings</p>
                </div>
              </div>
            </div>

            {/* Right Stacked Photo Column */}
            <div className="flex flex-col gap-4 md:col-span-3">
              <div className="group relative flex-1 overflow-hidden rounded-3xl border border-slate-200">
                <img
                  src="/images/collab-workshop.jpg"
                  alt="UI/UX & Code Critique Workshop"
                  className="h-48 w-full object-cover transition duration-500 group-hover:scale-105 md:h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 text-white">
                  <p className="text-xs font-bold">Code &amp; Design Critiques</p>
                </div>
              </div>

              <div className="group relative h-44 overflow-hidden rounded-3xl border border-slate-200">
                <img
                  src="/images/quest-badges.jpg"
                  alt="Weekly Quests & XP Badges"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 text-white">
                  <p className="text-xs font-bold">Weekly Quests &amp; Badges</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Interactive Architecture Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              UNDER THE HOOD
            </span>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-slate-950 sm:text-4xl">
              Engineered for Real-Time Collaboration
            </h2>
          </div>

          <div className="flex rounded-full border border-slate-200 bg-slate-100 p-1">
            {[
              { id: 'match', label: '01. Smart Match' },
              { id: 'chat', label: '02. Live Code Chat' },
              { id: 'reminders', label: '03. Reminders & Quests' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as 'match' | 'chat' | 'reminders')}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-10">
          {activeTab === 'match' && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Bidirectional Matching + Atomic Skill Credits
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Ranks mentors where your wanted skills overlap their offered skills and vice
                  versa. Bookings check time-slot conflicts and deduct 1 Skill Credit atomically.
                </p>
                <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 shadow-sm">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Zero Double-Bookings
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 shadow-sm">
                    <ArrowLeftRight className="h-3.5 w-3.5 text-blue-600" /> Mutual Skill Swaps
                  </span>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Match Compatibility Scoring
                </p>
                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="font-semibold">They teach your wanted skill</span>
                    <span className="font-bold text-blue-600">+35 pts</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="font-semibold">You teach their wanted skill</span>
                    <span className="font-bold text-emerald-600">+30 pts</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="font-semibold">Peer rating &amp; verified XP weight</span>
                    <span className="font-bold text-amber-600">+29 pts</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
                  <Code2 className="h-5 w-5" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Socket.IO Real-Time Chat &amp; Shared Session Notepad
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Collaborate with instant typing indicators, online presence dots, formatted code
                  snippets, and a live synchronized session notepad backed by MongoDB persistence.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 font-mono text-xs text-slate-200 shadow-lg lg:col-span-6">
                <div className="mb-3 flex items-center gap-2 text-slate-400">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  <span>Socket.IO Room · Live Code Snippet</span>
                </div>
                <pre className="overflow-x-auto text-emerald-300">
{`// Shared Redis Rate-Limiter Snippet
const key = \`rl:\${userId}:\${windowBucket}\`;
const count = await redis.incr(key);
if (count === 1) await redis.expire(key, 60);`}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'reminders' && (
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                  <BellRing className="h-5 w-5" />
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Durable 24h / 15m Reminders, .ics Export &amp; Quests
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Every booking persists `ReminderJob` records in MongoDB, exports `.ics` calendar
                  invites, launches Jitsi Meet rooms, and rewards XP badges on weekly Quests.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <BellRing className="h-5 w-5 text-blue-600" />
                  <p className="mt-2 text-sm font-bold text-slate-900">24h &amp; 15m Alerts</p>
                  <p className="mt-1 text-xs text-slate-500">Auto-dispatched via Socket.IO</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  <p className="mt-2 text-sm font-bold text-slate-900">XP &amp; Skill Badges</p>
                  <p className="mt-1 text-xs text-slate-500">Unlock Community Mentor &amp; Ranks</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
