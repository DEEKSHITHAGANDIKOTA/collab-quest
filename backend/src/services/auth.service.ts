import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { User, ISkillItem } from '../models/User';

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signTokens(user: { id: string; email: string }) {
  const accessToken = jwt.sign(
    { userId: user.id, email: user.email },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
  const refreshToken = jwt.sign(
    { userId: user.id, email: user.email, jti: crypto.randomUUID() },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
  return { accessToken, refreshToken };
}

export function sanitizeUser(doc: InstanceType<typeof User>) {
  const obj = doc.toObject();
  delete (obj as Partial<typeof obj>).passwordHash;
  delete (obj as Partial<typeof obj>).refreshTokenHashes;
  return obj;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  bio?: string;
  skillsOffered?: ISkillItem[];
  skillsWanted?: string[];
}) {
  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    bio: input.bio ?? '',
    skillsOffered: input.skillsOffered ?? [],
    skillsWanted: input.skillsWanted ?? [],
    credits: 3,
    xp: 50,
  });

  const tokens = signTokens({ id: user.id, email: user.email });
  user.refreshTokenHashes.push(hashToken(tokens.refreshToken));
  await user.save();

  return { user: sanitizeUser(user), ...tokens };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = signTokens({ id: user.id, email: user.email });
  user.refreshTokenHashes = [...user.refreshTokenHashes.slice(-4), hashToken(tokens.refreshToken)];
  await user.save();

  return { user: sanitizeUser(user), ...tokens };
}

export async function refreshAuthTokens(refreshToken: string) {
  let payload: { userId: string; email: string };
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string; email: string };
  } catch {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(refreshToken);
  const user = await User.findOne({ _id: payload.userId, refreshTokenHashes: tokenHash });
  if (!user) {
    throw new AppError('Refresh token revoked or expired', 401, 'TOKEN_REVOKED');
  }

  const tokens = signTokens({ id: user.id, email: user.email });
  user.refreshTokenHashes = [
    ...user.refreshTokenHashes.filter((h) => h !== tokenHash).slice(-4),
    hashToken(tokens.refreshToken),
  ];
  await user.save();

  return tokens;
}

export async function revokeRefreshToken(userId: string, refreshToken?: string) {
  if (!refreshToken) return;
  await User.updateOne({ _id: userId }, { $pull: { refreshTokenHashes: hashToken(refreshToken) } });
}
