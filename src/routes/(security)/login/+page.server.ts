import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

import { verifyPassword } from '$lib/functions/security/verifyPassword';
import { createSession, setSessionCookie } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import { checkRateLimit, formatRetryAfter, resetRateLimit } from '$lib/server/rateLimit';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;

function safeRedirect(value: string | null): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
	return value;
}

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) {
		redirect(303, safeRedirect(url.searchParams.get('redirectTo')));
	}

	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const data = await request.formData();

		const username = String(data.get('username') ?? '').trim();
		const password = String(data.get('password') ?? '');

		if (!username || !password) {
			return fail(400, {
				error: 'Please fill in all required fields.',
				username
			});
		}

		const rateKey = `login:${getClientAddress()}:${username.toLowerCase()}`;
		const limit = checkRateLimit(rateKey, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);

		if (!limit.allowed) {
			return fail(429, {
				error: `Too many sign-in attempts. Try again in ${formatRetryAfter(limit.retryAfterSeconds)}.`,
				username
			});
		}

		const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);

		if (!user) {
			return fail(400, {
				error: 'Invalid username or password.',
				username
			});
		}

		const valid = await verifyPassword(password, user.password);
		if (!valid) {
			return fail(400, {
				error: 'Invalid username or password.',
				username
			});
		}

		resetRateLimit(rateKey);

		const token = await createSession(user.id);
		setSessionCookie(cookies, token);

		redirect(303, safeRedirect(url.searchParams.get('redirectTo')));
	}
};
