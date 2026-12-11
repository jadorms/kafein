import type { Handle } from '@sveltejs/kit';

import { clearSessionCookie, findUserBySessionToken, SESSION_COOKIE } from '$lib/server/auth';
import { ensureAdminRole } from '$lib/server/bootstrap';

// Run the role bootstrap once per server process instead of on every request.
let roleBootstrap: Promise<void> | null = null;

function ensureRolesOnce(): Promise<void> {
	if (!roleBootstrap) {
		roleBootstrap = ensureAdminRole().then((ok) => {
			// Retry on the next request if the check failed (for example before a migration).
			if (!ok) roleBootstrap = null;
		});
	}
	return roleBootstrap;
}

const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
	'X-DNS-Prefetch-Control': 'off',
	'Cross-Origin-Opener-Policy': 'same-origin'
};

export const handle: Handle = async ({ event, resolve }) => {
	await ensureRolesOnce();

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

	const response = await resolve(event);

	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		response.headers.set(name, value);
	}

	return response;
};
