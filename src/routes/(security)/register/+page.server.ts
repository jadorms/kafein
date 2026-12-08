import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

import { encryptPassword } from '$lib/functions/security/encryptPassword';
import { createSession, setSessionCookie } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();

		const username = String(data.get('username') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const confirmPassword = String(data.get('confirmPassword') ?? '');

		if (!username || !password || !confirmPassword) {
			return fail(400, { error: 'Please fill in all required fields.', username });
		}

		if (!USERNAME_PATTERN.test(username)) {
			return fail(400, {
				error: 'Usernames must be 3–32 characters and only use letters, numbers, dots, dashes or underscores.',
				username
			});
		}

		if (password.length < 8) {
			return fail(400, {
				error: 'Passwords must be at least 8 characters long.',
				username
			});
		}

		if (password !== confirmPassword) {
			return fail(400, { error: 'The passwords do not match.', username });
		}

		let createdId = '';

		try {
			const [existing] = await db
				.select({ id: users.id })
				.from(users)
				.where(eq(users.username, username))
				.limit(1);

			if (existing) {
				return fail(400, { error: 'That username is already taken.', username });
			}

			const hashedPassword = await encryptPassword(password);
			createdId = crypto.randomUUID();

			await db.insert(users).values({
				id: createdId,
				username,
				password: hashedPassword,
				totpSecret: '',
				sessionToken: null
			});

			const token = await createSession(createdId);
			setSessionCookie(cookies, token);
		} catch (error) {
			console.error('Could not create the account:', error);
			return fail(500, {
				error: 'The account could not be created. Please try again.',
				username
			});
		}

		redirect(303, '/');
	}
};
