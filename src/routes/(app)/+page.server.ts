import type { PageServerLoad } from './$types';
import { and, avg, count, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { images, recommendations, sensorData } from '$lib/server/db/schema';
import { listRecentRecommendations } from '$lib/server/recommendations';

function toNumber(value: unknown): number {
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

export const load: PageServerLoad = async ({ locals }) => {
	const userId = locals.user!.id;

	const [recommendationTotals] = await db
		.select({ total: count(), avgScore: avg(recommendations.topScore) })
		.from(recommendations)
		.where(eq(recommendations.userId, userId));

	const [imageTotals] = await db
		.select({ total: count() })
		.from(images)
		.where(eq(images.userId, userId));

	const [sensorTotals] = await db
		.select({
			rows: count(),
			sessions: sql<number>`count(distinct ${sensorData.session_id})`
		})
		.from(sensorData);

	const levelRows = await db
		.select({ level: recommendations.topLevel, value: count() })
		.from(recommendations)
		.where(eq(recommendations.userId, userId))
		.groupBy(recommendations.topLevel);

	const classRows = await db
		.select({ label: recommendations.classification, value: count() })
		.from(recommendations)
		.where(eq(recommendations.userId, userId))
		.groupBy(recommendations.classification);

	const pathwayRows = await db
		.select({
			title: recommendations.topTitle,
			value: count(),
			avgScore: avg(recommendations.topScore)
		})
		.from(recommendations)
		.where(and(eq(recommendations.userId, userId), isNotNull(recommendations.topTitle)))
		.groupBy(recommendations.topTitle)
		.orderBy(desc(count()))
		.limit(6);

	const days = 14;
	const start = new Date();
	start.setUTCHours(0, 0, 0, 0);
	start.setUTCDate(start.getUTCDate() - (days - 1));

	const dailyRows = await db
		.select({
			day: sql<string>`date(${recommendations.createdAt})`,
			value: count()
		})
		.from(recommendations)
		.where(
			and(eq(recommendations.userId, userId), gte(recommendations.createdAt, start.toISOString()))
		)
		.groupBy(sql`date(${recommendations.createdAt})`);

	const dailyMap = new Map(dailyRows.map((row) => [row.day, toNumber(row.value)]));
	const daily = Array.from({ length: days }, (_, index) => {
		const date = new Date(start);
		date.setUTCDate(start.getUTCDate() + index);
		const key = date.toISOString().slice(0, 10);
		return { day: key, label: key.slice(5), value: dailyMap.get(key) ?? 0 };
	});

	const recent = await listRecentRecommendations(userId, 6);

	return {
		totals: {
			recommendations: toNumber(recommendationTotals?.total),
			avgScore: Math.round(toNumber(recommendationTotals?.avgScore)),
			images: toNumber(imageTotals?.total),
			sensorRows: toNumber(sensorTotals?.rows),
			sensorSessions: toNumber(sensorTotals?.sessions)
		},
		levels: levelRows.map((row) => ({
			level: row.level ?? 'Unknown',
			value: toNumber(row.value)
		})),
		classes: classRows.map((row) => ({
			label: row.label ?? 'Unclassified',
			value: toNumber(row.value)
		})),
		pathways: pathwayRows.map((row) => ({
			title: row.title ?? 'Unknown',
			value: toNumber(row.value),
			avgScore: Math.round(toNumber(row.avgScore))
		})),
		daily,
		recent
	};
};
