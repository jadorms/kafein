import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

import { encryptPassword } from '$lib/functions/security/encryptPassword';
import { verifyPassword } from '$lib/functions/security/verifyPassword';
import { formatDate } from '$lib/functions/formatters/formatDate';
import {
	clearSessionCookie,
	createSession,
	destroySession,
	setSessionCookie
} from '$lib/server/auth';
import { db } from '$lib/server/db';
import { images, recommendations, users } from '$lib/server/db/schema';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

export const load: PageServerLoad = async ({ locals }) => {
	const [user] = await db
		.select({ username: users.username, createdAt: users.createdAt })
		.from(users)
		.where(eq(users.id, locals.user!.id))
		.limit(1);

	if (!user) redirect(303, '/login');

	return {
		profile: {
			username: user.username,
			memberSince: formatDate(new Date(user.createdAt ?? Date.now()))
		}
	};
};

export const actions: Actions = {
	changeUsername: async ({ locals, request }) => {
		const data = await request.formData();
		const username = String(data.get('username') ?? '').trim();
		const currentPassword = String(data.get('currentPassword') ?? '');

		if (!username || !currentPassword) {
			return fail(400, { intent: 'username', error: 'Please fill in all required fields.' });
		}

		if (!USERNAME_PATTERN.test(username)) {
			return fail(400, {
				intent: 'username',
				error: 'Usernames must be 3–32 characters and only use letters, numbers, dots, dashes or underscores.'
			});
		}

		const [user] = await db
			.select({ id: users.id, password: users.password, username: users.username })
			.from(users)
			.where(eq(users.id, locals.user!.id))
			.limit(1);

		if (!user || !(await verifyPassword(currentPassword, user.password))) {
			return fail(400, { intent: 'username', error: 'Your current password is incorrect.' });
		}

		if (username === user.username) {
			return { intent: 'username', success: 'Your username is already up to date.' };
		}

		const [existing] = await db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.username, username))
			.limit(1);

		if (existing) {
			return fail(400, { intent: 'username', error: 'That username is already taken.' });
		}

		await db.update(users).set({ username }).where(eq(users.id, user.id));

		return { intent: 'username', success: 'Your username has been updated.' };
	},

	changePassword: async ({ locals, request, cookies }) => {
		const data = await request.formData();
		const currentPassword = String(data.get('currentPassword') ?? '');
		const newPassword = String(data.get('newPassword') ?? '');
		const confirmPassword = String(data.get('confirmPassword') ?? '');

		if (!currentPassword || !newPassword || !confirmPassword) {
			return fail(400, { intent: 'password', error: 'Please fill in all required fields.' });
		}

		if (newPassword.length < 8) {
			return fail(400, {
				intent: 'password',
				error: 'New passwords must be at least 8 characters long.'
			});
		}

		if (newPassword !== confirmPassword) {
			return fail(400, { intent: 'password', error: 'The new passwords do not match.' });
		}

		const [user] = await db
			.select({ id: users.id, password: users.password })
			.from(users)
			.where(eq(users.id, locals.user!.id))
			.limit(1);

		if (!user || !(await verifyPassword(currentPassword, user.password))) {
			return fail(400, { intent: 'password', error: 'Your current password is incorrect.' });
		}

		await db
			.update(users)
			.set({ password: await encryptPassword(newPassword) })
			.where(eq(users.id, user.id));

		// Rotating the token logs out any other browser that was signed in.
		const token = await createSession(user.id);
		setSessionCookie(cookies, token);

		return {
			intent: 'password',
			success: 'Your password has been changed and other sessions were signed out.'
		};
	},

	deleteAccount: async ({ locals, request, cookies }) => {
		const data = await request.formData();
		const password = String(data.get('password') ?? '');
		const confirmation = String(data.get('confirmation') ?? '').trim();

		if (!password || !confirmation) {
			return fail(400, { intent: 'delete', error: 'Please fill in all required fields.' });
		}

		if (confirmation !== 'DELETE') {
			return fail(400, {
				intent: 'delete',
				error: 'Type DELETE in the confirmation field to continue.'
			});
		}

		const [user] = await db
			.select({ id: users.id, password: users.password })
			.from(users)
			.where(eq(users.id, locals.user!.id))
			.limit(1);

		if (!user || !(await verifyPassword(password, user.password))) {
			return fail(400, { intent: 'delete', error: 'Your password is incorrect.' });
		}

		await db.delete(recommendations).where(eq(recommendations.userId, user.id));
		await db.delete(images).where(eq(images.userId, user.id));
		await db.delete(users).where(eq(users.id, user.id));

		clearSessionCookie(cookies);
		redirect(303, '/login');
	},

	logout: async ({ locals, cookies }) => {
		if (locals.user) {
			await destroySession(locals.user.id);
		}

		clearSessionCookie(cookies);
		redirect(303, '/login');
	}
};
