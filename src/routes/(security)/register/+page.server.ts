import { fail, redirect } from '@sveltejs/kit';
import { count, eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

import { encryptPassword } from '$lib/functions/security/encryptPassword';
import { createSession, setSessionCookie } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import { checkRateLimit, formatRetryAfter } from '$lib/server/rateLimit';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;
const REGISTER_WINDOW_MS = 60 * 60 * 1000;
const REGISTER_MAX_ATTEMPTS = 5;

function normalizeAnswer(value: string) {
	return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const data = await request.formData();

		const limit = checkRateLimit(
			`register:${getClientAddress()}`,
			REGISTER_MAX_ATTEMPTS,
			REGISTER_WINDOW_MS
		);

		if (!limit.allowed) {
			return fail(429, {
				error: `Too many accounts created from this network. Try again in ${formatRetryAfter(limit.retryAfterSeconds)}.`,
				username: '',
				securityQuestion: ''
			});
		}

		const username = String(data.get('username') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const confirmPassword = String(data.get('confirmPassword') ?? '');
		const securityQuestion = String(data.get('securityQuestion') ?? '').trim();
		const securityAnswer = String(data.get('securityAnswer') ?? '');
		const normalizedAnswer = normalizeAnswer(securityAnswer);

		if (
			!username ||
			!password ||
			!confirmPassword ||
			!securityQuestion ||
			!normalizedAnswer
		) {
			return fail(400, {
				error: 'Please fill in all required fields.',
				username,
				securityQuestion
			});
		}

		if (!USERNAME_PATTERN.test(username)) {
			return fail(400, {
				error: 'Usernames must be 3–32 characters and only use letters, numbers, dots, dashes or underscores.',
				username,
				securityQuestion
			});
		}

		if (securityQuestion.length < 5 || securityQuestion.length > 160) {
			return fail(400, {
				error: 'Security question must be between 5 and 160 characters.',
				username,
				securityQuestion
			});
		}

		if (normalizedAnswer.length < 2) {
			return fail(400, {
				error: 'Security answer must be at least 2 characters long.',
				username,
				securityQuestion
			});
		}

		if (password.length < 8) {
			return fail(400, {
				error: 'Passwords must be at least 8 characters long.',
				username,
				securityQuestion
			});
		}

		if (password !== confirmPassword) {
			return fail(400, {
				error: 'The passwords do not match.',
				username,
				securityQuestion
			});
		}

		let createdId = '';

		try {
			const [existing] = await db
				.select({ id: users.id })
				.from(users)
				.where(eq(users.username, username))
				.limit(1);

			if (existing) {
				return fail(400, {
					error: 'That username is already taken.',
					username,
					securityQuestion
				});
			}

			const hashedPassword = await encryptPassword(password);
			const hashedAnswer = await encryptPassword(normalizedAnswer);
			createdId = crypto.randomUUID();

			// The first account bootstraps the system as administrator.
			// Every later sign-up starts as a regular user.
			const [{ value: userCount }] = await db.select({ value: count() }).from(users);

			await db.insert(users).values({
				id: createdId,
				username,
				password: hashedPassword,
				securityQuestion,
				securityAnswerHash: hashedAnswer,
				totpSecret: '',
				role: userCount === 0 ? 'admin' : 'user',
				sessionToken: null
			});

			const token = await createSession(createdId);
			setSessionCookie(cookies, token);
		} catch (error) {
			console.error('Could not create the account:', error);
			return fail(500, {
				error: 'The account could not be created. Please try again.',
				username,
				securityQuestion
			});
		}

		redirect(303, '/');
	}
};