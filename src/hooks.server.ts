import type { Handle } from '@sveltejs/kit';

import { findUserBySessionToken, SESSION_COOKIE } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;

	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		try {
			event.locals.user = await findUserBySessionToken(token);
		} catch (error) {
			console.error('Could not restore the user session:', error);
		}
	}

	return resolve(event);
};
