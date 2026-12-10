import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions } from './$types';

import { encryptPassword } from '$lib/functions/security/encryptPassword';
import { verifyPassword } from '$lib/functions/security/verifyPassword';
import { destroySession } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import { checkRateLimit, formatRetryAfter, resetRateLimit } from '$lib/server/rateLimit';

const QUESTION_WINDOW_MS = 15 * 60 * 1000;
const QUESTION_MAX_ATTEMPTS = 10;
const VERIFY_WINDOW_MS = 15 * 60 * 1000;
const VERIFY_MAX_ATTEMPTS = 5;

function normalizeAnswer(value: string) {
	return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export const actions: Actions = {
	get_question: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const username = String(data.get('username') ?? '').trim();

		if (!username) {
			return fail(400, {
				error: 'Please enter a username.',
				username: ''
			});
		}

		const limit = checkRateLimit(
			`forgot-question:${getClientAddress()}:${username.toLowerCase()}`,
			QUESTION_MAX_ATTEMPTS,
			QUESTION_WINDOW_MS
		);

		if (!limit.allowed) {
			return fail(429, {
				error: `Too many requests. Try again in ${formatRetryAfter(limit.retryAfterSeconds)}.`,
				username
			});
		}

		const [user] = await db
			.select({
				username: users.username,
				securityQuestion: users.securityQuestion,
				securityAnswerHash: users.securityAnswerHash
			})
			.from(users)
			.where(eq(users.username, username))
			.limit(1);

		if (!user?.securityQuestion || !user?.securityAnswerHash) {
			return fail(404, {
				error: 'No security question is configured for that account.',
				username
			});
		}

		return {
			username: user.username,
			security_question: user.securityQuestion
		};
	},

	verify_request: async ({ request, getClientAddress }) => {
		const data = await request.formData();
		const username = String(data.get('username') ?? '').trim();
		const answer = String(data.get('answer') ?? '');
		const newPassword = String(data.get('new_password') ?? '');
		const confirmPassword = String(data.get('confirm_password') ?? '');

		if (!username || !answer.trim() || !newPassword || !confirmPassword) {
			return fail(400, {
				error: 'Please fill in all required fields.',
				username
			});
		}

		const rateKey = `forgot-verify:${getClientAddress()}:${username.toLowerCase()}`;
		const limit = checkRateLimit(rateKey, VERIFY_MAX_ATTEMPTS, VERIFY_WINDOW_MS);

		if (!limit.allowed) {
			return fail(429, {
				error: `Too many attempts. Try again in ${formatRetryAfter(limit.retryAfterSeconds)}.`,
				username
			});
		}

		if (newPassword.length < 8) {
			return fail(400, {
				error: 'New passwords must be at least 8 characters long.',
				username
			});
		}

		if (newPassword !== confirmPassword) {
			return fail(400, {
				error: 'Passwords do not match.',
				username
			});
		}

		const [user] = await db
			.select({
				id: users.id,
				securityQuestion: users.securityQuestion,
				securityAnswerHash: users.securityAnswerHash
			})
			.from(users)
			.where(eq(users.username, username))
			.limit(1);

		if (!user?.securityQuestion || !user?.securityAnswerHash) {
			return fail(404, {
				error: 'No security question is configured for that account.',
				username
			});
		}

		const isAnswerValid = await verifyPassword(
			normalizeAnswer(answer),
			user.securityAnswerHash
		);

		if (!isAnswerValid) {
			return fail(400, {
				error: 'Security answer is incorrect.',
				username,
				security_question: user.securityQuestion
			});
		}

		try {
			await db
				.update(users)
				.set({ password: await encryptPassword(newPassword) })
				.where(eq(users.id, user.id));

			await destroySession(user.id);
			resetRateLimit(rateKey);

			return {
				success: 'Password updated successfully. You can now sign in with your new password.'
			};
		} catch {
			return fail(500, {
				error: 'An error occurred while resetting the password. Please try again later.',
				username,
				security_question: user.securityQuestion
			});
		}
	}
} satisfies Actions;