import { redirect } from '@sveltejs/kit';

/** The guide was merged into the Help page; keep old links working. */
export function load() {
	redirect(307, '/help');
}
