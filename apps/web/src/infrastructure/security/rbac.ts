import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import type { EditorialRole, EditorialSessionUser } from "../../domain/types";

export const EDITORIAL_SESSION_COOKIE = "atlas_editorial_session";

export type EditorialPermission =
  | "quarantine:upload"
  | "quarantine:read"
  | "quarantine:approve_promote"
  | "corrections:decide"
  | "glossary:review_translation"
  | "conflicts:dispose";

const ROLE_PERMISSIONS: Record<EditorialRole, ReadonlySet<EditorialPermission>> = {
  researcher: new Set(["quarantine:upload", "quarantine:read"]),
  reviewer: new Set([
    "quarantine:upload",
    "quarantine:read",
    "corrections:decide",
    "glossary:review_translation",
  ]),
  editor: new Set([
    "quarantine:upload",
    "quarantine:read",
    "quarantine:approve_promote",
    "corrections:decide",
    "glossary:review_translation",
    "conflicts:dispose",
  ]),
  admin: new Set([
    "quarantine:upload",
    "quarantine:read",
    "quarantine:approve_promote",
    "corrections:decide",
    "glossary:review_translation",
    "conflicts:dispose",
  ]),
};

export function roleHasPermission(role: EditorialRole, perm: EditorialPermission): boolean {
  return ROLE_PERMISSIONS[role]?.has(perm) ?? false;
}

interface ParsedCredential {
  username: string;
  role: EditorialRole;
  secret: string;
  display_name: string;
}

const ALLOWED_ROLES = new Set<EditorialRole>(["researcher", "reviewer", "editor", "admin"]);

function parseConfiguredCredentials(
  env: Record<string, string | undefined> = process.env
): ParsedCredential[] {
  const raw = env.ATLAS_ADMIN_CREDENTIALS?.trim();
  if (!raw) return [];

  if (raw.startsWith("[")) {
    try {
      const arr = JSON.parse(raw) as Array<{
        username?: string;
        role?: string;
        password?: string;
        display_name?: string;
      }>;
      return arr
        .filter(
          (item): item is { username: string; role: EditorialRole; password: string; display_name?: string } =>
            Boolean(item.username && item.password && item.role && ALLOWED_ROLES.has(item.role as EditorialRole))
        )
        .map((item) => ({
          username: item.username,
          role: item.role,
          secret: item.password,
          display_name: item.display_name ?? `${item.username} (${item.role})`,
        }));
    } catch {
      return [];
    }
  }

  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split(":");
      const username = parts[0]?.trim() ?? "";
      const role = parts[1]?.trim() as EditorialRole;
      const password = parts.slice(2).join(":");
      if (!username || !password || !ALLOWED_ROLES.has(role)) return null;
      return {
        username,
        role,
        secret: password,
        display_name: `${username} (${role})`,
      };
    })
    .filter((x): x is ParsedCredential => x !== null);
}

export function isEditorialAuthConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(env.ATLAS_SESSION_SECRET?.trim()) && parseConfiguredCredentials(env).length > 0;
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function authenticateEditorialCredentials(
  username: string,
  password: string,
  env: Record<string, string | undefined> = process.env
): { configured: boolean; user: EditorialSessionUser | null } {
  const creds = parseConfiguredCredentials(env);
  if (!env.ATLAS_SESSION_SECRET?.trim() || creds.length === 0) {
    return { configured: false, user: null };
  }

  for (const cred of creds) {
    if (timingSafeTextEqual(cred.username, username) && timingSafeTextEqual(cred.secret, password)) {
      return {
        configured: true,
        user: {
          username: cred.username,
          role: cred.role,
          display_name: cred.display_name,
        },
      };
    }
  }
  return { configured: true, user: null };
}

interface SignedPayload {
  sub: string;
  role: EditorialRole;
  display_name: string;
  exp: number;
}

export function signEditorialSessionToken(
  user: EditorialSessionUser,
  options?: { secret?: string; ttlSeconds?: number }
): string | null {
  const secret = options?.secret ?? process.env.ATLAS_SESSION_SECRET?.trim();
  if (!secret) return null;

  const exp = Math.floor(Date.now() / 1000) + (options?.ttlSeconds ?? 3600 * 8);
  const payload: SignedPayload = {
    sub: user.username,
    role: user.role,
    display_name: user.display_name,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyEditorialSessionToken(
  token: string | undefined | null,
  options?: { secret?: string }
): EditorialSessionUser | null {
  if (!token || !token.includes(".")) return null;
  const secret = options?.secret ?? process.env.ATLAS_SESSION_SECRET?.trim();
  if (!secret) return null;

  const [encoded, sig] = token.split(".", 2);
  if (!encoded || !sig) return null;

  const expectedSig = createHmac("sha256", secret).update(encoded).digest("base64url");
  if (!timingSafeTextEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SignedPayload;
    if (!parsed.sub || !ALLOWED_ROLES.has(parsed.role) || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      username: parsed.sub,
      role: parsed.role,
      display_name: parsed.display_name ?? parsed.sub,
    };
  } catch {
    return null;
  }
}

export function readSessionFromRequest(
  req: NextRequest,
  env: Record<string, string | undefined> = process.env
): EditorialSessionUser | null {
  const cookieVal = req.cookies.get(EDITORIAL_SESSION_COOKIE)?.value;
  return verifyEditorialSessionToken(cookieVal, {
    secret: env.ATLAS_SESSION_SECRET?.trim(),
  });
}

/**
 * Enforces same-origin protection on mutating RBAC endpoints when an Origin header is supplied.
 */
export function verifySameOriginMutation(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const hostHeader = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!hostHeader) return true;
    return originHost === hostHeader;
  } catch {
    return false;
  }
}
