import { createHmac, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE = "per4mance_admin";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGINS = 5;
const loginFailures = new Map();

function configuration() {
  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: secret } = process.env;
  if (
    !username || username.includes("replace_with") ||
    !password || password.length < 16 || password.includes("replace_with") ||
    !secret || secret.length < 32 || secret.includes("replace_with")
  ) return null;
  return { username, password, secret };
}

function equalSecret(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string") return false;
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function sign(payload, secret) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function cookieValue(request) {
  const cookies = request.headers.cookie || "";
  const entry = cookies.split(";").map((value) => value.trim()).find((value) => value.startsWith(`${SESSION_COOKIE}=`));
  return entry ? decodeURIComponent(entry.slice(SESSION_COOKIE.length + 1)) : "";
}

export function adminIsConfigured() {
  return configuration() !== null;
}

export function authenticateAdmin(request, username, password) {
  const settings = configuration();
  if (!settings) return { ok: false, status: 503, error: "Admin access is not configured." };

  const ip = request.ip || request.socket.remoteAddress || "unknown";
  const now = Date.now();
  const current = loginFailures.get(ip);
  if (current && now - current.startedAt < LOGIN_WINDOW_MS && current.count >= MAX_FAILED_LOGINS) {
    const retryAfter = Math.ceil((LOGIN_WINDOW_MS - (now - current.startedAt)) / 1000);
    return { ok: false, status: 429, error: "Too many sign-in attempts. Try again later.", retryAfter };
  }

  const valid = equalSecret(username, settings.username) && equalSecret(password, settings.password);
  if (!valid) {
    const attempts = current && now - current.startedAt < LOGIN_WINDOW_MS
      ? current
      : { count: 0, startedAt: now };
    attempts.count += 1;
    loginFailures.set(ip, attempts);
    return { ok: false, status: 401, error: "Email or password is incorrect." };
  }

  loginFailures.delete(ip);
  return { ok: true, username: settings.username };
}

export function setAdminSessionCookie(response, username, baseUrl) {
  const settings = configuration();
  const payload = Buffer.from(JSON.stringify({
    username,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  })).toString("base64url");
  const value = `${payload}.${sign(payload, settings.secret)}`;
  const secure = new URL(baseUrl).protocol === "https:" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secure}`
  );
}

export function clearAdminSessionCookie(response, baseUrl) {
  const secure = new URL(baseUrl).protocol === "https:" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`
  );
}

export function verifyAdminSession(request) {
  const settings = configuration();
  if (!settings) return false;
  const [payload, signature, ...rest] = cookieValue(request).split(".");
  if (!payload || !signature || rest.length) return false;
  if (!equalSecret(signature, sign(payload, settings.secret))) return false;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return session.username === settings.username &&
      Number.isInteger(session.expiresAt) &&
      session.expiresAt > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
