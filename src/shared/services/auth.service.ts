import { getAccessToken, httpClient, setAccessToken } from "@/app/api/http-client";


interface MeDto {
  userId: number;
  email: string;
  displayName: string;
  department?: string;
  extraDepts?: string;
  roleCode?: string;
  positionKey?: string;
  pages?: string[];
  caps?: string[];
}

interface LoginDto {
  token: string;
  user: MeDto;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  department: string;
  roleCode: string;
  mustChangePassword: boolean;
  needsProfile: boolean;
  pages: string[];
  caps: string[];
}

function toSession(user: MeDto): SessionUser {
  const displayName = user.displayName?.trim() || user.email;
  return {
    id: String(user.userId),
    email: user.email,
    displayName,
    department: user.department ?? "",
    roleCode: user.roleCode ?? "",
    mustChangePassword: false,
    needsProfile: !user.displayName?.trim(),
    pages: user.pages ?? [],
    caps: user.caps ?? [],
  };
}

export async function getSession(): Promise<SessionUser | null> {
  if (!getAccessToken()) return null;
  try {
    const { data } = await httpClient.get<MeDto>("/api/v1/auth/me");
    return data ? toSession(data) : null;
  } catch {
    setAccessToken("");
    return null;
  }
}

export async function login(email: string, password: string): Promise<SessionUser> {
  try {
    const { data } = await httpClient.post<LoginDto>("/api/v1/auth/login", { email, password });
    setAccessToken(data.token);
    return toSession(data.user);
  } catch {
    throw new AuthError("invalid_credentials");
  }
}

export async function register(email: string, password: string): Promise<SessionUser> {
  try {
    const { data } = await httpClient.post<LoginDto>("/api/v1/auth/register", { email, password });
    setAccessToken(data.token);
    return toSession(data.user);
  } catch {
    throw new AuthError("invalid_credentials");
  }
}

export async function logout(): Promise<void> {
  setAccessToken("");
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<SessionUser> {
  if (newPassword.length < 8) throw new AuthError("password_too_short");
  try {
    await httpClient.post("/api/v1/auth/password", { currentPassword, newPassword });
  } catch {
    throw new AuthError("invalid_credentials");
  }
  const session = await getSession();
  if (!session) throw new AuthError("unauthenticated");
  return session;
}

export async function saveProfile(input: {
  firstName: string;
  lastName: string;
  nickname: string;
  department: string;
}): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new AuthError("unauthenticated");
  const displayName = input.nickname.trim() || `${input.firstName} ${input.lastName}`.trim();
  const { data } = await httpClient.put<MeDto>(`/api/v1/users/${session.id}`, {
    email: session.email,
    displayName,
    department: input.department || session.department,
    roleCode: session.roleCode,
  });
  return toSession(data);
}
