import { fail } from '@sveltejs/kit';
import { count, desc, eq, sql } from 'drizzle-orm';
import { statSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { env } from '$env/dynamic/private';
import type { Actions, PageServerLoad } from './$types';

import { formatDate } from '$lib/functions/formatters/formatDate';
import { db } from '$lib/server/db';
import { images, recommendations, sensorData, users } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/guards';

type UserRole = 'admin' | 'user';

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

function toCsv(headers: string[], rows: unknown[][]): string {
	return [headers.join(','), ...rows.map((row) => row.map(escapeCsvCell).join(','))].join('\r\n');
}

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.user);

	const [[{ value: userCount }], [{ value: imageCount }], [{ value: recommendationCount }], [{ value: sensorCount }]] =
		await Promise.all([
			db.select({ value: count() }).from(users),
			db.select({ value: count() }).from(images),
			db.select({ value: count() }).from(recommendations),
			db.select({ value: count() }).from(sensorData)
		]);

	const userRows = await db
		.select({
			id: users.id,
			username: users.username,
			role: users.role,
			createdAt: users.createdAt
		})
		.from(users)
		.orderBy(desc(users.createdAt));

	const recommendationCounts = await db
		.select({ userId: recommendations.userId, value: count() })
		.from(recommendations)
		.groupBy(recommendations.userId);

	const recommendationsByUser = new Map(
		recommendationCounts.map((row) => [row.userId, Number(row.value)])
	);

	let databaseBytes: number | null = null;
	try {
		const configured = env.DATABASE_URL ?? 'local.db';
		const file = configured.startsWith('file:') ? configured.slice(5) : configured;
		databaseBytes = statSync(resolvePath(process.cwd(), file)).size;
	} catch {
		databaseBytes = null;
	}

	return {
		stats: {
			users: Number(userCount),
			images: Number(imageCount),
			recommendations: Number(recommendationCount),
			sensorRows: Number(sensorCount)
		},
		databaseBytes,
		databasePath: env.DATABASE_URL ?? 'local.db',
		users: userRows.map((user) => ({
			id: user.id,
			username: user.username,
			role: (user.role === 'admin' ? 'admin' : 'user') as UserRole,
			memberSince: formatDate(new Date(user.createdAt ?? Date.now())),
			recommendations: recommendationsByUser.get(user.id) ?? 0
		}))
	};
};

export const actions: Actions = {
	setRole: async ({ locals, request }) => {
		requireAdmin(locals.user);

		const data = await request.formData();
		const userId = String(data.get('userId') ?? '');
		const role = String(data.get('role') ?? '');

		if (!userId || (role !== 'admin' && role !== 'user')) {
			return fail(400, { intent: 'role', error: 'That role change is not valid.' });
		}

		const [target] = await db
			.select({ id: users.id, username: users.username, role: users.role })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!target) {
			return fail(404, { intent: 'role', error: 'That account no longer exists.' });
		}

		if (target.role === 'admin' && role === 'user') {
			const [{ value: adminCount }] = await db
				.select({ value: count() })
				.from(users)
				.where(eq(users.role, 'admin'));

			if (Number(adminCount) <= 1) {
				return fail(400, {
					intent: 'role',
					error: 'At least one administrator must remain on the system.'
				});
			}
		}

		await db.update(users).set({ role }).where(eq(users.id, userId));

		return {
			intent: 'role',
			success: `${target.username} is now ${role === 'admin' ? 'an administrator' : 'a regular user'}.`
		};
	},

	checkIntegrity: async ({ locals }) => {
		requireAdmin(locals.user);

		try {
			const result = db.$client.prepare('PRAGMA integrity_check').all() as Array<
				Record<string, unknown>
			>;
			const value = String(Object.values(result[0] ?? {})[0] ?? 'unknown');

			return {
				intent: 'integrity',
				success: value === 'ok' ? 'SQLite integrity check passed.' : 'Integrity check returned issues.',
				detail: value
			};
		} catch (error) {
			console.error('Could not run the integrity check:', error);
			return fail(500, {
				intent: 'integrity',
				error: 'The integrity check could not be completed.'
			});
		}
	},

	exportTable: async ({ locals, request }) => {
		requireAdmin(locals.user);

		const data = await request.formData();
		const table = String(data.get('table') ?? '');
		const stamp = new Date().toISOString().slice(0, 10);

		let headers: string[] = [];
		let rows: unknown[][] = [];

		switch (table) {
			case 'users': {
				const records = await db
					.select({
						id: users.id,
						username: users.username,
						role: users.role,
						createdAt: users.createdAt
					})
					.from(users)
					.orderBy(desc(users.createdAt));
				headers = ['ID', 'Username', 'Role', 'Created At'];
				rows = records.map((record) => [
					record.id,
					record.username,
					record.role,
					record.createdAt
				]);
				break;
			}
			case 'recommendations': {
				const records = await db
					.select({
						id: recommendations.id,
						userId: recommendations.userId,
						batch: recommendations.batch,
						topTitle: recommendations.topTitle,
						topScore: recommendations.topScore,
						topLevel: recommendations.topLevel,
						classification: recommendations.classification,
						classificationSource: recommendations.classificationSource,
						createdAt: recommendations.createdAt
					})
					.from(recommendations)
					.orderBy(desc(recommendations.createdAt));
				headers = [
					'ID',
					'User ID',
					'Batch',
					'Top Recommendation',
					'Top Score',
					'Top Level',
					'SCG Classification',
					'Classification Source',
					'Created At'
				];
				rows = records.map((record) => [
					record.id,
					record.userId,
					record.batch,
					record.topTitle,
					record.topScore,
					record.topLevel,
					record.classification,
					record.classificationSource,
					record.createdAt
				]);
				break;
			}
			case 'images': {
				const records = await db
					.select({
						id: images.id,
						userId: images.userId,
						mimeType: images.mimeType,
						sizeBytes: sql<number>`length(${images.data})`,
						datasetLabel: images.datasetLabel,
						datasetSplit: images.datasetSplit,
						createdAt: images.createdAt
					})
					.from(images)
					.orderBy(desc(images.createdAt));
				headers = [
					'ID',
					'User ID',
					'MIME Type',
					'Approx. Bytes',
					'Dataset Label',
					'Dataset Split',
					'Created At'
				];
				rows = records.map((record) => [
					record.id,
					record.userId,
					record.mimeType,
					Math.round((Number(record.sizeBytes) * 3) / 4),
					record.datasetLabel,
					record.datasetSplit,
					record.createdAt
				]);
				break;
			}
			case 'sensor': {
				const records = await db.select().from(sensorData);
				headers = [
					'ID',
					'Session ID',
					'Timestamp (unix)',
					'Temperature (°C)',
					'Relative Humidity',
					'Absolute Humidity',
					'Absolute Humidity Rate / min',
					'Weight',
					'Weight Rate / min'
				];
				rows = records.map((record) => [
					record.id,
					record.session_id,
					String(record.timestamp_unix),
					record.temperature_c,
					record.rel_humidity,
					record.abs_humidity,
					record.abs_humidity_rate_min,
					record.weight,
					record.weight_rate_min
				]);
				break;
			}
			default:
				return fail(400, { intent: 'export', error: 'Unknown table.' });
		}

		return {
			intent: 'export',
			filename: `kafein-${table}-${stamp}.csv`,
			mimeType: 'text/csv;charset=utf-8',
			content: toCsv(headers, rows),
			success: `Exported ${rows.length} row${rows.length === 1 ? '' : 's'} from ${table}.`
		};
	}
};
