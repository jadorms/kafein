import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { and, eq } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { images } from '$lib/server/db/schema';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) error(401, 'Sign in to view this image.');

	const [image] = await db
		.select()
		.from(images)
		.where(and(eq(images.id, params.id), eq(images.userId, locals.user.id)))
		.limit(1);

	if (!image) error(404, 'Image not found.');

	const base64 = image.data.split(',')[1] ?? '';
	const bytes = Buffer.from(base64, 'base64');

	return new Response(new Uint8Array(bytes), {
		headers: {
			'Content-Type': image.mimeType,
			'Content-Length': String(bytes.byteLength),
			'Cache-Control': 'private, max-age=31536000, immutable'
		}
	});
};
