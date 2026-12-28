import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CalendarPlus, MessageSquare, Search, Star } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MatchPeer } from '../types';

const AVATAR_TONES = [
  'bg-slate-900 text-white',
  'bg-blue-600 text-white',
  'bg-emerald-600 text-white',
  'bg-sky-700 text-white',
  'bg-slate-700 text-white',
];

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export const DiscoverPage: React.FC = () => {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('ALL');
  const [bookingPeer, setBookingPeer] = useState<MatchPeer | null>(null);
  const [topic, setTopic] = useState('');
  const [title, setTitle] = useState('');
  const [startLocal, setStartLocal] = useState(() => {
    const d = new Date(Date.now() + 25 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });

  const { user, onlineUserIds, refreshUser, showToast } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const qs = new URLSearchParams({
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(level !== 'ALL' ? { level } : {}),
  }).toString();

  const { data, isLoading } = useQuery<{ items: MatchPeer[]; total: number }>({
    queryKey: ['matches', qs, user?._id],
    queryFn: () => apiRequest(`/matches?${qs}`),
  });

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingPeer) return;
    try {
      await apiRequest('/sessions', {
        method: 'POST',
        body: JSON.stringify({
          mentorId: bookingPeer._id,
          skillTopic: topic || bookingPeer.skillsOffered[0]?.name || 'Mentorship',
          title,
          scheduledStart: new Date(startLocal).toISOString(),
          durationMinutes: 60,
        }),
      });
      showToast('Session booked (-1 Credit)! 24h & 15m reminders scheduled.');
      setBookingPeer(null);
      setTitle('');
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      navigate('/sessions');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Booking failed');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search skills or mentors (e.g. System Design, React, DSA, Docker)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold"
          >
            <option value="ALL">All Skill Levels</option>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </div>
        <p className="mt-3 text-xs font-medium text-slate-500">
          Showing <strong>{data?.total ?? 0}</strong> active peers ranked by bidirectional skill
          compatibility
        </p>
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((peer, idx) => {
            const isOnline = peer.online || onlineUserIds.includes(peer._id);
            return (
              <div key={peer._id} className="cq-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold ${
                            AVATAR_TONES[idx % AVATAR_TONES.length]
                          }`}
                        >
                          {getInitials(peer.name)}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                            isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{peer.name}</h3>
                        <p className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-500" />
                            {peer.avgRating.toFixed(1)}
                          </span>
                          <span>· {peer.xp} XP</span>
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
                      {peer.matchScore}% Match
                    </span>
                  </div>

                  {peer.isMutualMatch && (
                    <div className="mt-3 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      <ArrowLeftRight className="h-3 w-3" />
                      Mutual Swap: {peer.theyCanTeachMe[0]} ↔ {peer.iCanTeachThem[0]}
                    </div>
                  )}

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {peer.bio}
                  </p>

                  <div className="mt-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Teaches
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {peer.skillsOffered.map((s) => (
                        <span
                          key={s.name}
                          className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700"
                        >
                          {s.name} ({s.endorsements}★)
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Wants to Learn
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {peer.skillsWanted.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                  <button
                    onClick={() => {
                      if (!user) {
                        showToast('Sign in to chat with peers!');
                        navigate('/auth');
                        return;
                      }
                      navigate(`/chat?peerId=${peer._id}`);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Chat
                  </button>
                  <button
                    onClick={() => {
                      if (!user) {
                        showToast('Sign in to book a 1-on-1 session!');
                        navigate('/auth');
                        return;
                      }
                      setBookingPeer(peer);
                      setTopic(peer.skillsOffered[0]?.name || '');
                      setTitle(`1-on-1 ${peer.skillsOffered[0]?.name || 'Skill'} Exchange`);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white transition hover:bg-blue-600"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Book (1 Credit)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {bookingPeer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleBook}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900">
              Book Session with {bookingPeer.name}
            </h3>
            <p className="text-xs text-slate-500">
              Costs 1 Skill Credit · Includes Jitsi room, shared notes &amp; 24h/15m reminders
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Skill Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {bookingPeer.skillsOffered.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.level})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Session Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Date &amp; Start Time (60 mins)
              </label>
              <input
                type="datetime-local"
                required
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingPeer(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"
              >
                Confirm Booking
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
