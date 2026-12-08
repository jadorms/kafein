import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

import { verifyPassword } from '$lib/functions/security/verifyPassword';
import { createSession, setSessionCookie } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';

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
	default: async ({ request, cookies, url }) => {
		const data = await request.formData();

		const username = String(data.get('username') ?? '').trim();
		const password = String(data.get('password') ?? '');

		if (!username || !password) {
			return fail(400, {
				error: 'Please fill in all required fields.',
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

		const token = await createSession(user.id);
		setSessionCookie(cookies, token);

		redirect(303, safeRedirect(url.searchParams.get('redirectTo')));
	}
};
