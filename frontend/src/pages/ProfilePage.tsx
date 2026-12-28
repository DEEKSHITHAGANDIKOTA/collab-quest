import React, { useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser, showToast } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [offeredText, setOfferedText] = useState(
    (user?.skillsOffered || []).map((s) => s.name).join(', ')
  );
  const [wantedText, setWantedText] = useState((user?.skillsWanted || []).join(', '));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const existingMap = new Map(
        (user?.skillsOffered || []).map((s) => [s.name.toLowerCase(), s])
      );
      const skillsOffered = offeredText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => existingMap.get(s.toLowerCase()) || { name: s, level: 'INTERMEDIATE', endorsements: 0 });

      const skillsWanted = wantedText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, bio, skillsOffered, skillsWanted }),
      });
      await refreshUser();
      showToast('Profile & skill match preferences updated!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">Your Skill Profile & Wallet</h1>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            {user?.credits} Credits · {user?.xp} XP
          </span>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Skills You Teach (comma separated)
          </label>
          <input
            value={offeredText}
            onChange={(e) => setOfferedText(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Skills You Want to Learn (comma separated)
          </label>
          <input
            value={wantedText}
            onChange={(e) => setWantedText(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};
