import {
  INITIAL_PASSWORD,
  MOCK_USERS,
  type MockUser,
} from "@/shared/services/auth.service.mock";

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  mustChangePassword: boolean;
  needsProfile: boolean;
}

function toSession(user: MockUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName || user.email,
    mustChangePassword: user.mustChangePassword,
    needsProfile: user.needsProfile,
  };
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

const SESSION_KEY = "hongta.session";

const users: MockUser[] = MOCK_USERS.map((user) => ({ ...user }));

function delay(ms = 250) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function persist(user: SessionUser | null) {
  if (!user) {
    window.sessionStorage.removeItem(SESSION_KEY);
    return;
  }
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function findByEmail(email: string) {
  return users.find((user) => user.email === email.trim().toLowerCase());
}

export async function getSession(): Promise<SessionUser | null> {
  await delay(80);
  const raw = window.sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    persist(null);
    return null;
  }
}

export async function login(email: string, password: string): Promise<SessionUser> {
  await delay();
  const user = findByEmail(email);
  if (!user || user.password !== password) {
    throw new AuthError("invalid_credentials");
  }
  if (password === INITIAL_PASSWORD) {
    user.mustChangePassword = true;
  }
  const session = toSession(user);
  persist(session);
  return session;
}

export async function logout(): Promise<void> {
  await delay(80);
  persist(null);
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<SessionUser> {
  await delay();
  const session = await getSession();
  if (!session) throw new AuthError("unauthenticated");
  const user = users.find((item) => item.id === session.id);
  if (!user || user.password !== currentPassword) {
    throw new AuthError("invalid_credentials");
  }
  if (newPassword.length < 8) {
    throw new AuthError("password_too_short");
  }
  user.password = newPassword;
  user.mustChangePassword = false;
  const next = toSession(user);
  persist(next);
  return next;
}

export async function saveProfile(input: {
  firstName: string;
  lastName: string;
  nickname: string;
}): Promise<SessionUser> {
  await delay();
  const session = await getSession();
  if (!session) throw new AuthError("unauthenticated");
  const user = users.find((item) => item.id === session.id);
  if (!user) throw new AuthError("unauthenticated");
  user.firstName = input.firstName.trim();
  user.lastName = input.lastName.trim();
  user.nickname = input.nickname.trim();
  user.displayName = user.nickname || `${user.firstName} ${user.lastName}`.trim();
  user.needsProfile = false;
  const next = toSession(user);
  persist(next);
  return next;
}
