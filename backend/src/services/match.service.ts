import { User } from '../models/User';
import { isUserOnline } from './socket.service';

export async function findSkillMatches(
  currentUserId: string | undefined,
  filters: { q?: string; skill?: string; level?: string }
) {
  const currentUser = currentUserId ? await User.findById(currentUserId).lean() : null;

  const query: Record<string, unknown> = {};
  if (currentUserId) {
    query._id = { $ne: currentUserId };
  }
  if (filters.skill && filters.skill !== 'ALL') {
    query['skillsOffered.name'] = { $regex: new RegExp(filters.skill, 'i') };
  }
  if (filters.level && filters.level !== 'ALL') {
    query['skillsOffered.level'] = filters.level;
  }
  if (filters.q && filters.q.trim().length > 0) {
    const rx = new RegExp(filters.q.trim(), 'i');
    query.$or = [
      { name: rx },
      { bio: rx },
      { 'skillsOffered.name': rx },
      { skillsWanted: rx },
    ];
  }

  const candidates = await User.find(query)
    .select('-passwordHash -refreshTokenHashes')
    .limit(40)
    .lean();

  const myWanted = new Set((currentUser?.skillsWanted ?? []).map((s) => s.toLowerCase()));
  const myOffered = new Set(
    (currentUser?.skillsOffered ?? []).map((s) => s.name.toLowerCase())
  );

  const scored = candidates.map((peer) => {
    const peerOfferedNames = peer.skillsOffered.map((s) => s.name.toLowerCase());
    const peerWantedNames = peer.skillsWanted.map((s) => s.toLowerCase());

    const theyCanTeachMe = peer.skillsOffered
      .filter((s) => myWanted.has(s.name.toLowerCase()))
      .map((s) => s.name);

    const iCanTeachThem = peer.skillsWanted.filter((s) => myOffered.has(s.toLowerCase()));

    const mutualCount = theyCanTeachMe.length + iCanTeachThem.length;
    const matchScore = currentUser
      ? Math.min(
          99,
          Math.round(
            theyCanTeachMe.length * 35 +
              iCanTeachThem.length * 30 +
              peer.avgRating * 5 +
              Math.min(15, peer.xp / 40) +
              (peerOfferedNames.length > 0 && peerWantedNames.length > 0 ? 10 : 0)
          )
        )
      : Math.round(peer.avgRating * 15 + Math.min(25, peer.xp / 30));

    return {
      ...peer,
      online: isUserOnline(String(peer._id)),
      theyCanTeachMe,
      iCanTeachThem,
      isMutualMatch: theyCanTeachMe.length > 0 && iCanTeachThem.length > 0,
      matchScore,
      mutualCount,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore || b.avgRating - a.avgRating);
  return scored;
}

export async function getLeaderboard() {
  const leaders = await User.find({})
    .select('name bio skillsOffered xp streakWeeks badges sessionsTaught sessionsLearned avgRating totalReviews')
    .sort({ xp: -1, avgRating: -1 })
    .limit(15)
    .lean();

  return leaders.map((u, idx) => ({
    rank: idx + 1,
    ...u,
    online: isUserOnline(String(u._id)),
  }));
}
