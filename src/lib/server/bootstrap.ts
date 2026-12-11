import { asc, count, eq } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';

/**
 * Makes sure the system always has an administrator after the role column is
 * introduced. Fresh databases get their admin from registration; this covers
 * existing databases whose users were all created before roles existed.
 */
export async function ensureAdminRole(): Promise<boolean> {
	try {
		const [{ value: adminCount }] = await db
			.select({ value: count() })
			.from(users)
			.where(eq(users.role, 'admin'));

		if (Number(adminCount) > 0) return true;

		const [oldest] = await db
			.select({ id: users.id, username: users.username })
			.from(users)
			.orderBy(asc(users.createdAt))
			.limit(1);

		if (!oldest) return true;

		await db.update(users).set({ role: 'admin' }).where(eq(users.id, oldest.id));
		console.log(`Promoted "${oldest.username}" to administrator (no administrator existed).`);
		return true;
	} catch (error) {
		console.error('Could not verify that an administrator exists:', error);
		return false;
	}
}
