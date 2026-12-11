import { error, redirect } from '@sveltejs/kit';

import type { SessionUser } from '$lib/server/auth';

/** Requires a signed-in user; redirects to the login page otherwise. */
export function requireUser(user: SessionUser | null): SessionUser {
	if (!user) {
		redirect(303, '/login');
	}
	return user;
}

/** Requires an administrator; returns 403 for signed-in non-admins. */
export function requireAdmin(user: SessionUser | null): SessionUser {
	const signedIn = requireUser(user);
	if (signedIn.role !== 'admin') {
		error(403, 'Administrator access is required.');
	}
	return signedIn;
}

/** For API handlers: throws 401/403 instead of redirecting. */
export function requireAdminApi(user: SessionUser | null): SessionUser {
	if (!user) error(401, 'Sign in to continue.');
	if (user.role !== 'admin') error(403, 'Administrator access is required.');
	return user;
}
