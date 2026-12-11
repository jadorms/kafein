import type { Cookies } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { dev } from '$app/environment';

import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';

export const SESSION_COOKIE = 'session_token';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 1 week

export type UserRole = 'admin' | 'user';

export type SessionUser = {
	id: string;
	username: string;
	role: UserRole;
};

function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

function normalizeRole(value: string | null | undefined): UserRole {
	return value === 'admin' ? 'admin' : 'user';
}

/**
 * Creates a new session token for the user and stores its hash on the user row.
 * The raw token is only ever sent to the browser as an httpOnly cookie.
 */
export async function createSession(userId: string): Promise<string> {
	const token = randomBytes(32).toString('hex');
	const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);

	await db
		.update(users)
		.set({
			sessionToken: hashToken(token),
			sessionExpiresAt: expiresAt
		})
		.where(eq(users.id, userId));

	return token;
}

export async function findUserBySessionToken(token: string): Promise<SessionUser | null> {
	const [user] = await db
		.select({
			id: users.id,
			username: users.username,
			role: users.role,
			sessionExpiresAt: users.sessionExpiresAt
		})
		.from(users)
		.where(eq(users.sessionToken, hashToken(token)))
		.limit(1);

	if (!user) return null;

	if (user.sessionExpiresAt && new Date(user.sessionExpiresAt).getTime() <= Date.now()) {
		await destroySession(user.id);
		return null;
	}

	return { id: user.id, username: user.username, role: normalizeRole(user.role) };
}

export async function destroySession(userId: string): Promise<void> {
	await db.update(users).set({ sessionToken: null }).where(eq(users.id, userId));
}

export function setSessionCookie(cookies: Cookies, token: string): void {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: SESSION_MAX_AGE
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
