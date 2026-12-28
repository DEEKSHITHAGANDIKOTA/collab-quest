import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Star,
  XCircle,
} from 'lucide-react';
import { API_BASE, apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SessionItem } from '../types';

interface SessionsResponse {
  items: SessionItem[];
  reminders: Array<{ _id: string; sessionId: string; kind: string; runAt: string; status: string }>;
}

export const SessionsPage: React.FC = () => {
  const { user, socket, refreshUser, showToast } = useAuth();
  const queryClient = useQueryClient();

  const [activeNotesSession, setActiveNotesSession] = useState<SessionItem | null>(null);
  const [notesText, setNotesText] = useState('');
  const [reviewSession, setReviewSession] = useState<SessionItem | null>(null);
  const [rating, setRating] = useState(5);
  const [endorsedSkill, setEndorsedSkill] = useState('');
  const [comment, setComment] = useState('');

  const { data, isLoading } = useQuery<SessionsResponse>({
    queryKey: ['sessions', user?._id],
    queryFn: () => apiRequest<SessionsResponse>('/sessions'),
  });

  useEffect(() => {
    if (!socket || !activeNotesSession) return;
    socket.emit('session:notes:join', { sessionId: activeNotesSession._id });
    const handler = (payload: { sessionId: string; sharedNotes: string }) => {
      if (payload.sessionId === activeNotesSession._id) {
        setNotesText(payload.sharedNotes);
      }
    };
    socket.on('session:notes:synced', handler);
    return () => {
      socket.off('session:notes:synced', handler);
    };
  }, [socket, activeNotesSession]);

  const handleNotesChange = (val: string) => {
    setNotesText(val);
    if (socket && activeNotesSession) {
      socket.emit('session:notes:update', { sessionId: activeNotesSession._id, sharedNotes: val });
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await apiRequest(`/sessions/${id}/complete`, { method: 'POST' });
      showToast('Session completed! Credits & XP awarded.');
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await apiRequest(`/sessions/${id}/cancel`, { method: 'POST' });
      showToast('Session cancelled and credit refunded.');
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewSession) return;
    try {
      await apiRequest(`/sessions/${reviewSession._id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          rating,
          endorsedSkill: endorsedSkill || reviewSession.skillTopic,
          comment,
        }),
      });
      showToast('Review & skill endorsement submitted!');
      setReviewSession(null);
      setComment('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review failed');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Scheduled & Past Skill Sessions</h1>
        <p className="mt-1 text-xs text-slate-500">
          Every booking auto-schedules 24h & 15m reminders, a Jitsi meeting room, `.ics` calendar
          export, and live shared notes.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading sessions...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {data?.items.map((s) => {
              const isMentor = s.mentorId._id === user?._id;
              const sessionReminders = data.reminders.filter((r) => r.sessionId === s._id);
              return (
                <div
                  key={s._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                        {s.skillTopic} · {isMentor ? 'Teaching (+1 Credit)' : 'Learning (-1 Credit)'}
                      </span>
                      <h3 className="mt-2 text-base font-bold text-slate-900">{s.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Mentor: <strong>{s.mentorId.name}</strong> · Learner:{' '}
                        <strong>{s.learnerId.name}</strong>
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
                      {s.status}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {new Date(s.scheduledStart).toLocaleString()}
                    </span>
                    {sessionReminders.length > 0 && (
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {sessionReminders.length} reminder(s) ({sessionReminders[0].status})
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <a
                      href={s.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Join Room
                    </a>
                    <a
                      href={`${API_BASE}/sessions/${s._id}/ics`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .ics Invite
                    </a>
                    <button
                      onClick={() => {
                        setActiveNotesSession(s);
                        setNotesText(s.sharedNotes);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Shared Notes
                    </button>

                    {['CONFIRMED', 'IN_PROGRESS'].includes(s.status) && (
                      <>
                        <button
                          onClick={() => handleComplete(s._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Complete
                        </button>
                        <button
                          onClick={() => handleCancel(s._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </>
                    )}

                    {s.status === 'COMPLETED' && (
                      <button
                        onClick={() => {
                          setReviewSession(s);
                          setEndorsedSkill(s.skillTopic);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Rate & Endorse
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Collaborative Notes Panel */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">
                Live Shared Session Notepad (Socket.IO Sync)
              </h2>
              {activeNotesSession ? (
                <>
                  <p className="mt-1 text-xs text-slate-500">{activeNotesSession.title}</p>
                  <textarea
                    rows={12}
                    value={notesText}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    className="mt-3 w-full rounded-xl border border-slate-300 p-3 font-mono text-xs outline-none focus:border-blue-500"
                  />
                  <p className="mt-1 text-[11px] text-emerald-600">
                    Auto-synced in real time with your session partner.
                  </p>
                </>
              ) : (
                <p className="mt-4 text-xs text-slate-400">
                  Click "Shared Notes" on any session to collaborate live.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {reviewSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleReview} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Rate & Endorse Peer</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={rating >= n ? 'text-amber-500' : 'text-slate-300'}
                >
                  <Star className="h-6 w-6 fill-current" />
                </button>
              ))}
            </div>
            <input
              value={endorsedSkill}
              onChange={(e) => setEndorsedSkill(e.target.value)}
              placeholder="Skill to endorse (e.g. System Design)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share feedback..."
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewSession(null)}
                className="px-3 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
