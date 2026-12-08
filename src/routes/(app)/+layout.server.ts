import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
	if (!locals.user) {
		const redirectTo = `${url.pathname}${url.search}`;
		redirect(302, `/login?redirectTo=${encodeURIComponent(redirectTo)}`);
	}

	return { user: locals.user };
};
