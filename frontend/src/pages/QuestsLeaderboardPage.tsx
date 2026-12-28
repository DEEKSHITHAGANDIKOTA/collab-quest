import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Flame, Star, Trophy } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { QuestItem } from '../types';

interface LeaderItem {
  rank: number;
  _id: string;
  name: string;
  xp: number;
  streakWeeks: number;
  avgRating: number;
  sessionsTaught: number;
  badges: string[];
}

export const QuestsLeaderboardPage: React.FC = () => {
  const { user } = useAuth();
  const { data: questsData } = useQuery<{ items: QuestItem[] }>({
    queryKey: ['quests', user?._id],
    queryFn: () => apiRequest('/quests'),
  });
  const { data: leadersData } = useQuery<{ items: LeaderItem[] }>({
    queryKey: ['leaderboard'],
    queryFn: () => apiRequest('/matches/leaderboard'),
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Visual Hero Banner */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="grid items-center md:grid-cols-12">
          <div className="p-8 md:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              <Trophy className="h-3.5 w-3.5" />
              Weekly Quests &amp; Community Ranks
            </span>
            <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-950">
              Earn XP, Unlock Badges &amp; Climb the Leaderboard
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Complete mentorship milestones to earn verified community badges and extra Skill
              Credits.
            </p>
            {user && (
              <div className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800">
                <span>{user.xp} XP</span>
                <span>·</span>
                <span>{user.badges.length} Badges Unlocked</span>
              </div>
            )}
          </div>
          <div className="h-52 md:col-span-5 md:h-64">
            <img
              src="/images/quest-badges.jpg"
              alt="Trophy and achievement badges"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Quests Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {questsData?.items.map((q) => {
          const pct = Math.min(100, Math.round((q.currentProgress / q.targetCount) * 100));
          return (
            <div
              key={q._id}
              className={`rounded-2xl border p-6 shadow-sm transition hover:-translate-y-0.5 ${
                q.completed ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
                  +{q.rewardXp} XP
                </span>
                {q.completed && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{q.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{q.description}</p>
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-slate-900" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>
                  {q.currentProgress}/{q.targetCount}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <Award className="h-3.5 w-3.5" />
                  {q.rewardBadge}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Leaderboard */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          <h2 className="text-base font-bold text-slate-900">Community XP Leaderboard</h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 pr-4">Rank</th>
                <th className="py-3 pr-4">Peer</th>
                <th className="py-3 pr-4">XP</th>
                <th className="py-3 pr-4">Streak</th>
                <th className="py-3 pr-4">Taught</th>
                <th className="py-3 pr-4">Rating</th>
                <th className="py-3">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leadersData?.items.map((l) => (
                <tr key={l._id} className="hover:bg-slate-50">
                  <td className="py-3.5 pr-4 font-extrabold text-blue-700">#{l.rank}</td>
                  <td className="py-3.5 pr-4 font-bold text-slate-900">{l.name}</td>
                  <td className="py-3.5 pr-4 font-bold">{l.xp}</td>
                  <td className="py-3.5 pr-4">
                    <span className="inline-flex items-center gap-1 text-orange-600">
                      <Flame className="h-3.5 w-3.5" />
                      {l.streakWeeks}w
                    </span>
                  </td>
                  <td className="py-3.5 pr-4">{l.sessionsTaught}</td>
                  <td className="py-3.5 pr-4">
                    <span className="inline-flex items-center gap-0.5 text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-500" />
                      {l.avgRating.toFixed(1)}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {l.badges.slice(0, 3).map((b) => (
                        <span
                          key={b}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
