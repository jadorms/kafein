import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { desc, eq, sql } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { images } from '$lib/server/db/schema';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, 'Sign in to view your images.');

	const rows = await db
		.select({
			id: images.id,
			mimeType: images.mimeType,
			createdAt: images.createdAt,
			dataLength: sql<number>`length(${images.data})`
		})
		.from(images)
		.where(eq(images.userId, locals.user.id))
		.orderBy(desc(images.createdAt));

	return json({
		images: rows.map((row) => ({
			id: row.id,
			mimeType: row.mimeType,
			createdAt: row.createdAt,
			sizeBytes: Math.round((Number(row.dataLength) * 3) / 4)
		}))
	});
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) error(401, 'Sign in to upload an image.');

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'The request body must be JSON.');
	}

	const dataUrl = (body as Record<string, unknown>)?.dataUrl;
	if (typeof dataUrl !== 'string') error(400, 'An image data URL is required.');

	const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
	if (!match) error(400, 'Only PNG, JPEG and WebP images are supported.');

	const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
	const base64 = match[2].replace(/\s/g, '');
	const approxBytes = Math.floor((base64.length * 3) / 4);

	if (approxBytes > MAX_IMAGE_BYTES) {
		error(413, 'The image is larger than 5 MB. Please use a smaller photo.');
	}

	const id = crypto.randomUUID();

	await db.insert(images).values({
		id,
		userId: locals.user.id,
		mimeType,
		data: `data:${mimeType};base64,${base64}`
	});

	return json({ id }, { status: 201 });
};
