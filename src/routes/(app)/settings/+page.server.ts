import { fail, redirect } from '@sveltejs/kit';
import { count, eq } from 'drizzle-orm';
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
import { listRecommendations } from '$lib/server/recommendations';

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

type ExportSort = 'newest' | 'oldest' | 'score_desc' | 'score_asc' | 'batch_asc';

function normalizeAnswer(value: string) {
	return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function escapeCsvCell(value: unknown): string {
	let str = value == null ? '' : String(value);
	if (/^[=+\-@\t\r]/.test(str)) {
		str = `'${str}`;
	}
	if (/[",\n\r]/.test(str)) {
		return `"${str.replace(/"/g, '""')}"`;
	}
	return str;
}

function parseDateBoundary(dateStr: string, endOfDay: boolean): number | null {
	if (!dateStr) return null;
	const suffix = endOfDay ? 'T23:59:59.999' : 'T00:00:00.000';
	const parsed = new Date(`${dateStr}${suffix}`).getTime();
	return Number.isNaN(parsed) ? null : parsed;
}

function filterAndSortRecords<
	T extends {
		batch?: string | null;
		createdAt?: string | Date | number | null;
		results?: Array<{ score?: number | null }>;
	}
>(records: T[], dateFrom: string, dateTo: string, sortBy: ExportSort): T[] {
	const fromMs = parseDateBoundary(dateFrom, false);
	const toMs = parseDateBoundary(dateTo, true);

	const filtered = records.filter((rec) => {
		if (!fromMs && !toMs) return true;
		const createdMs = rec.createdAt ? new Date(rec.createdAt).getTime() : NaN;
		if (Number.isNaN(createdMs)) return false;
		if (fromMs !== null && createdMs < fromMs) return false;
		if (toMs !== null && createdMs > toMs) return false;
		return true;
	});

	return [...filtered].sort((a, b) => {
		const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
		const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
		const scoreA = a.results?.[0]?.score ?? -1;
		const scoreB = b.results?.[0]?.score ?? -1;

		switch (sortBy) {
			case 'oldest':
				return timeA - timeB;
			case 'score_desc':
				return scoreB - scoreA || timeB - timeA;
			case 'score_asc':
				return scoreA - scoreB || timeB - timeA;
			case 'batch_asc':
				return (a.batch ?? '').localeCompare(b.batch ?? '', undefined, { numeric: true });
			case 'newest':
			default:
				return timeB - timeA;
		}
	});
}

export const load: PageServerLoad = async ({ locals }) => {
	const [user] = await db
		.select({
			username: users.username,
			createdAt: users.createdAt,
			securityQuestion: users.securityQuestion
		})
		.from(users)
		.where(eq(users.id, locals.user!.id))
		.limit(1);

	if (!user) redirect(303, '/login');

	const [{ value: historyCount }] = await db
		.select({ value: count() })
		.from(recommendations)
		.where(eq(recommendations.userId, locals.user!.id));

	return {
		profile: {
			username: user.username,
			memberSince: formatDate(new Date(user.createdAt ?? Date.now())),
			securityQuestion: user.securityQuestion ?? ''
		},
		historyCount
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

	//Security Question Change
	changeSecurityQuestion: async ({ locals, request }) => {
		const data = await request.formData();
		const currentPassword = String(data.get('currentPassword') ?? '');
		const securityQuestion = String(data.get('securityQuestion') ?? '').trim();
		const securityAnswer = String(data.get('securityAnswer') ?? '');
		const normalizedAnswer = normalizeAnswer(securityAnswer);

		if (!currentPassword || !securityQuestion || !normalizedAnswer) {
			return fail(400, {
				intent: 'securityQuestion',
				error: 'Please fill in all required fields.'
			});
		}

		if (securityQuestion.length < 5 || securityQuestion.length > 160) {
			return fail(400, {
				intent: 'securityQuestion',
				error: 'Security question must be between 5 and 160 characters.'
			});
		}

		if (normalizedAnswer.length < 2) {
			return fail(400, {
				intent: 'securityQuestion',
				error: 'Security answer must be at least 2 characters long.'
			});
		}

		const [user] = await db
			.select({ id: users.id, password: users.password })
			.from(users)
			.where(eq(users.id, locals.user!.id))
			.limit(1);

		if (!user || !(await verifyPassword(currentPassword, user.password))) {
			return fail(400, {
				intent: 'securityQuestion',
				error: 'Your current password is incorrect.'
			});
		}

		await db
			.update(users)
			.set({
				securityQuestion,
				securityAnswerHash: await encryptPassword(normalizedAnswer)
			})
			.where(eq(users.id, user.id));

		return {
			intent: 'securityQuestion',
			success: 'Your security question and answer have been updated.'
		};
	},

	//Export on CSV
	exportCsv: async ({ locals, request }) => {
		const data = await request.formData();
		const dateFrom = String(data.get('dateFrom') ?? '').trim();
		const dateTo = String(data.get('dateTo') ?? '').trim();
		const sortBy = (String(data.get('sortBy') ?? 'newest') as ExportSort) || 'newest';

		if (dateFrom && dateTo && dateFrom > dateTo) {
			return fail(400, {
				intent: 'exportCsv',
				error: '"From" date cannot be later than "To" date.'
			});
		}

		const allRecords = await listRecommendations(locals.user!.id);
		const records = filterAndSortRecords(allRecords, dateFrom, dateTo, sortBy);
		const dateStamp = new Date().toISOString().slice(0, 10);

		const headers = [
			'ID',
			'Batch',
			'Created At',
			'Top Recommendation',
			'Top Score (%)',
			'Top Level',
			'SCG Classification',
			'Classification Confidence (%)',
			'Classification Source',
			'Top Rule ID',
			'Note'
		];

		const rows = records.map((rec) => {
			const top = rec.results?.[0];
			return [
				rec.id,
				rec.batch,
				rec.createdAt,
				top?.title ?? '',
				top?.score ?? '',
				top?.level ?? '',
				rec.classification?.label ?? '',
				rec.classification ? Math.round(rec.classification.confidence * 100) : '',
				rec.classification?.source ?? '',
				top?.ruleId ?? '',
				rec.note ?? ''
			]
				.map(escapeCsvCell)
				.join(',');
		});

		const csvContent = [headers.join(','), ...rows].join('\r\n');

		return {
			intent: 'exportCsv',
			filename: `kafein-history-${dateStamp}.csv`,
			mimeType: 'text/csv;charset=utf-8',
			content: csvContent,
			success:
				records.length > 0
					? `Prepared CSV export with ${records.length} matching record(s).`
					: 'Prepared empty CSV export (no records matched your filter).'
		};
	},

	//export on JSON
	exportJson: async ({ locals, request }) => {
		const data = await request.formData();
		const dateFrom = String(data.get('dateFrom') ?? '').trim();
		const dateTo = String(data.get('dateTo') ?? '').trim();
		const sortBy = (String(data.get('sortBy') ?? 'newest') as ExportSort) || 'newest';

		if (dateFrom && dateTo && dateFrom > dateTo) {
			return fail(400, {
				intent: 'exportJson',
				error: '"From" date cannot be later than "To" date.'
			});
		}

		const allRecords = await listRecommendations(locals.user!.id);
		const records = filterAndSortRecords(allRecords, dateFrom, dateTo, sortBy);
		const dateStamp = new Date().toISOString().slice(0, 10);

		return {
			intent: 'exportJson',
			filename: `kafein-history-${dateStamp}.json`,
			mimeType: 'application/json;charset=utf-8',
			content: JSON.stringify(records, null, 2),
			success:
				records.length > 0
					? `Prepared JSON export with ${records.length} matching record(s).`
					: 'Prepared empty JSON export (no records matched your filter).'
		};
	},

	clearHistory: async ({ locals, request }) => {
		const data = await request.formData();
		const confirmation = String(data.get('confirmation') ?? '').trim();

		if (!confirmation) {
			return fail(400, { intent: 'clearHistory', error: 'Please fill in all required fields.' });
		}

		if (confirmation !== 'CLEAR') {
			return fail(400, {
				intent: 'clearHistory',
				error: 'Type CLEAR in the confirmation field to continue.'
			});
		}

		const userId = locals.user!.id;
		await db.delete(recommendations).where(eq(recommendations.userId, userId));
		await db.delete(images).where(eq(images.userId, userId));

		return {
			intent: 'clearHistory',
			success: 'All saved recommendations and batch photos have been cleared.'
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
			.select({ id: users.id, password: users.password, role: users.role })
			.from(users)
			.where(eq(users.id, locals.user!.id))
			.limit(1);

		if (!user || !(await verifyPassword(password, user.password))) {
			return fail(400, { intent: 'delete', error: 'Your password is incorrect.' });
		}

		if (user.role === 'admin') {
			const [{ value: adminCount }] = await db
				.select({ value: count() })
				.from(users)
				.where(eq(users.role, 'admin'));

			if (Number(adminCount) <= 1) {
				return fail(400, {
					intent: 'delete',
					error:
						'You are the last administrator. Promote another account before deleting this one.'
				});
			}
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