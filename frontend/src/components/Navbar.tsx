import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  Coins,
  Compass,
  LogOut,
  MessageSquare,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout, notifications, unreadCount, markAllRead, onlineUserIds, toast } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const linkCls = (path: string) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
      location.pathname === path
        ? 'bg-slate-900 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-black text-white">
              CQ
            </div>
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-slate-900">
                Collab Quest
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Peer Skill Exchange · {onlineUserIds.length > 0 ? `${onlineUserIds.length} online` : 'Live Hub'}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50/70 p-1 md:flex">
            <Link to="/discover" className={linkCls('/discover')}>
              <Compass className="h-3.5 w-3.5" />
              Discover
            </Link>
            {user && (
              <>
                <Link to="/sessions" className={linkCls('/sessions')}>
                  <CalendarClock className="h-3.5 w-3.5" />
                  Sessions
                </Link>
                <Link to="/chat" className={linkCls('/chat')}>
                  <MessageSquare className="h-3.5 w-3.5" />
                  Chat
                </Link>
              </>
            )}
            <Link to="/quests" className={linkCls('/quests')}>
              <Trophy className="h-3.5 w-3.5" />
              Quests &amp; Ranks
            </Link>
            {user && (
              <Link to="/profile" className={linkCls('/profile')}>
                <User className="h-3.5 w-3.5" />
                Profile
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 sm:flex">
                  <Coins className="h-3.5 w-3.5 text-blue-600" />
                  {user.credits} Credits · {user.xp} XP
                </div>

                <div className="relative">
                  <button
                    onClick={() => {
                      setNotifOpen(!notifOpen);
                      if (!notifOpen && unreadCount > 0) markAllRead();
                    }}
                    className="relative rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Reminders &amp; Alerts
                        </span>
                        <button
                          onClick={() => setNotifOpen(false)}
                          className="text-xs text-slate-400 hover:text-slate-600"
                        >
                          Close
                        </button>
                      </div>
                      <div className="max-h-72 space-y-2 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="py-4 text-center text-xs text-slate-400">No alerts yet.</p>
                        ) : (
                          notifications.slice(0, 8).map((n) => (
                            <div
                              key={n._id}
                              className={`rounded-xl p-2.5 text-xs ${
                                n.isRead ? 'bg-slate-50' : 'bg-blue-50'
                              }`}
                            >
                              <p className="font-semibold text-slate-900">{n.title}</p>
                              <p className="mt-0.5 text-slate-600">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-600"
              >
                Sign In
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </>
  );
};
