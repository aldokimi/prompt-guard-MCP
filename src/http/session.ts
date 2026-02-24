import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Mapper } from "../redactor/mapper.js";
import { History } from "../history/history.js";

const DEFAULT_SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours
const DEFAULT_MAX_SESSIONS = 500;
const SWEEP_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const COOKIE_NAME = "pg_session";

export interface Session {
  id: string;
  mapper: Mapper;
  history: History;
  createdAt: Date;
  lastAccess: Date;
}

export class SessionManager {
  private sessions = new Map<string, Session>();
  private ttlMs: number;
  private maxSessions: number;
  private sweepTimer: ReturnType<typeof setInterval>;

  constructor(ttlMs = DEFAULT_SESSION_TTL_MS, maxSessions = DEFAULT_MAX_SESSIONS) {
    this.ttlMs = ttlMs;
    this.maxSessions = maxSessions;
    this.sweepTimer = setInterval(() => this.sweep(), SWEEP_INTERVAL_MS);
    if (this.sweepTimer.unref) this.sweepTimer.unref();
  }

  getOrCreate(req: IncomingMessage, res: ServerResponse): Session {
    const existingId = this.parseCookie(req);
    if (existingId) {
      const session = this.sessions.get(existingId);
      if (session && !this.isExpired(session)) {
        session.lastAccess = new Date();
        return session;
      }
      if (session) this.sessions.delete(existingId);
    }

    return this.create(res);
  }

  private create(res: ServerResponse): Session {
    if (this.sessions.size >= this.maxSessions) {
      this.evictOldest();
    }

    const id = randomUUID();
    const session: Session = {
      id,
      mapper: new Mapper(),
      history: new History(),
      createdAt: new Date(),
      lastAccess: new Date(),
    };

    this.sessions.set(id, session);
    this.setCookie(res, id);
    return session;
  }

  private parseCookie(req: IncomingMessage): string | null {
    const header = req.headers.cookie;
    if (!header) return null;
    for (const part of header.split(";")) {
      const [key, ...rest] = part.trim().split("=");
      if (key === COOKIE_NAME) return rest.join("=");
    }
    return null;
  }

  private setCookie(res: ServerResponse, id: string): void {
    const maxAge = Math.floor(this.ttlMs / 1000);
    const cookie = `${COOKIE_NAME}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
    const existing = res.getHeader("Set-Cookie");
    if (existing) {
      const arr = Array.isArray(existing) ? existing : [String(existing)];
      arr.push(cookie);
      res.setHeader("Set-Cookie", arr);
    } else {
      res.setHeader("Set-Cookie", cookie);
    }
  }

  private isExpired(session: Session): boolean {
    return Date.now() - session.lastAccess.getTime() > this.ttlMs;
  }

  private evictOldest(): void {
    let oldest: string | null = null;
    let oldestTime = Infinity;
    for (const [id, session] of this.sessions) {
      if (session.lastAccess.getTime() < oldestTime) {
        oldestTime = session.lastAccess.getTime();
        oldest = id;
      }
    }
    if (oldest) this.sessions.delete(oldest);
  }

  private sweep(): void {
    for (const [id, session] of this.sessions) {
      if (this.isExpired(session)) this.sessions.delete(id);
    }
  }

  get activeSessions(): number {
    return this.sessions.size;
  }

  destroy(): void {
    clearInterval(this.sweepTimer);
    this.sessions.clear();
  }
}
