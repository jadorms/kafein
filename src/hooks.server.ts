import type { Handle } from '@sveltejs/kit';

import {
	clearSessionCookie,
	findUserBySessionToken,
	SESSION_COOKIE
} from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;

	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		try {
			const user = await findUserBySessionToken(token);
			if (user) {
				event.locals.user = user;
			} else {
				clearSessionCookie(event.cookies);
			}
		} catch (error) {
			console.error('Could not restore the user session:', error);
		}
	}

	return resolve(event);
};