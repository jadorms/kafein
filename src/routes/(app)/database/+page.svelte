<script lang="ts">
	import { enhance } from '$app/forms';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import BasicButton from '$lib/components/inputs/BasicButton.svelte';

	import DatabaseIcon from '@iconify-svelte/mdi/database';
	import DatabaseCheckIcon from '@iconify-svelte/mdi/database-check';
	import DownloadIcon from '@iconify-svelte/mdi/download';
	import AccountMultipleIcon from '@iconify-svelte/mdi/account-multiple';
	import ImageMultipleIcon from '@iconify-svelte/mdi/image-multiple';
	import SparklesIcon from '@iconify-svelte/mdi/sparkles';
	import ChartTimelineIcon from '@iconify-svelte/mdi/chart-timeline-variant';
	import ShieldCheckIcon from '@iconify-svelte/mdi/shield-check';

	let { data, form } = $props();

	type ActionData = {
		intent?: string;
		error?: string;
		success?: string;
		detail?: string;
		filename?: string;
		mimeType?: string;
		content?: string;
	} | null;

	const actionData = $derived(form as ActionData);

	const tables = $derived([
		{ id: 'users', label: 'Users', count: data.stats.users },
		{ id: 'images', label: 'Images', count: data.stats.images },
		{ id: 'recommendations', label: 'Recommendations', count: data.stats.recommendations },
		{ id: 'sensor', label: 'Sensor Data', count: data.stats.sensorRows }
	]);

	const statCards = $derived([
		{ label: 'Users', value: data.stats.users, icon: AccountMultipleIcon },
		{ label: 'Images', value: data.stats.images, icon: ImageMultipleIcon },
		{ label: 'Recommendations', value: data.stats.recommendations, icon: SparklesIcon },
		{ label: 'Sensor Rows', value: data.stats.sensorRows, icon: ChartTimelineIcon }
	]);

	function formatBytes(bytes: number | null): string {
		if (bytes == null) return 'Unavailable';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	function triggerDownload(content: string, filename: string, mimeType: string) {
		const blob = new Blob([content], { type: mimeType });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = filename;
		document.body.appendChild(link);
		link.click();
		link.remove();
		URL.revokeObjectURL(url);
	}
</script>

<PageHeader
	pageTitle="Database Management"
	description="Inspect stored tables, manage roles, and export data"
/>

<div class="mt-8 grid grid-cols-1 gap-6 2xl:grid-cols-3">
	<!-- Overview -->
	<section class="space-y-6 2xl:col-span-2">
		<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
			{#each statCards as card (card.label)}
				<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-4">
					<card.icon class="h-6 text-caramel" />
					<p class="mt-3 text-3xl font-semibold text-cream">{card.value}</p>
					<p class="text-xs tracking-wide text-cream/60 uppercase">{card.label}</p>
				</div>
			{/each}
		</div>

		<div
			class="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5"
		>
			<div class="flex items-center gap-3">
				<DatabaseIcon class="h-8 text-caramel" />
				<div>
					<p class="text-sm text-cream/60">SQLite database</p>
					<p class="font-mono text-lg text-cream">{data.databasePath}</p>
				</div>
			</div>
			<p class="text-sm text-cream/70">On disk: {formatBytes(data.databaseBytes)}</p>
		</div>

		<!-- Table exports -->
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
			<div class="flex items-center gap-2">
				<DownloadIcon class="h-6 text-caramel" />
				<h2 class="text-xl font-semibold text-caramel">Export tables</h2>
			</div>
			<p class="mt-1 text-sm text-cream/70">
				Download a CSV snapshot of any table. Password hashes, secrets, and image payloads are never
				included.
			</p>

			{#if actionData?.intent === 'export' && actionData?.error}
				<p
					class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream"
					role="alert"
				>
					{actionData.error}
				</p>
			{/if}
			{#if actionData?.intent === 'export' && actionData?.success}
				<p
					class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream"
					role="status"
				>
					{actionData.success}
				</p>
			{/if}

			<div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
				{#each tables as table (table.id)}
					<form
						method="POST"
						action="?/exportTable"
						class="flex items-center justify-between gap-3 rounded-lg border border-[#6e4833] bg-[#362016]/70 p-3"
						use:enhance={() => {
							return async ({ result, update }) => {
								await update();
								const payload = result.type === 'success' ? (result.data as ActionData) : null;
								if (payload?.content && payload?.filename) {
									triggerDownload(
										payload.content,
										payload.filename,
										payload.mimeType ?? 'text/csv;charset=utf-8'
									);
								}
							};
						}}
					>
						<input type="hidden" name="table" value={table.id} />
						<div>
							<p class="font-semibold text-cream">{table.label}</p>
							<p class="text-xs text-cream/50">{table.count} row{table.count === 1 ? '' : 's'}</p>
						</div>
						<BasicButton type="submit" variant="secondary">CSV</BasicButton>
					</form>
				{/each}
			</div>
		</div>

		<!-- Users & roles -->
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
			<div class="flex items-center gap-2">
				<ShieldCheckIcon class="h-6 text-caramel" />
				<h2 class="text-xl font-semibold text-caramel">Users & roles</h2>
			</div>
			<p class="mt-1 text-sm text-cream/70">
				Administrators can open this database view and the dataset workspace. At least one
				administrator must remain.
			</p>

			{#if actionData?.intent === 'role' && actionData?.error}
				<p
					class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream"
					role="alert"
				>
					{actionData.error}
				</p>
			{/if}
			{#if actionData?.intent === 'role' && actionData?.success}
				<p
					class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream"
					role="status"
				>
					{actionData.success}
				</p>
			{/if}

			<div class="mt-4 overflow-x-auto">
				<table class="w-full min-w-[36rem] border-collapse text-left text-sm">
					<thead>
						<tr class="border-b border-[#6e4833] text-xs tracking-wide text-cream/60 uppercase">
							<th class="px-3 py-2">Username</th>
							<th class="px-3 py-2">Role</th>
							<th class="px-3 py-2">Member since</th>
							<th class="px-3 py-2">Recommendations</th>
							<th class="px-3 py-2">Change role</th>
						</tr>
					</thead>
					<tbody>
						{#each data.users as user (user.id)}
							<tr class="border-b border-[#6e4833]/50">
								<td class="px-3 py-3 font-mono text-cream">{user.username}</td>
								<td class="px-3 py-3">
									<span
										class="rounded px-2 py-0.5 text-xs font-bold uppercase {user.role === 'admin'
											? 'bg-matcha text-milk'
											: 'bg-[#6e4833] text-cream/80'}"
									>
										{user.role}
									</span>
								</td>
								<td class="px-3 py-3 text-cream/70">{user.memberSince}</td>
								<td class="px-3 py-3 text-cream/70">{user.recommendations}</td>
								<td class="px-3 py-3">
									<form method="POST" action="?/setRole" class="flex items-center gap-2" use:enhance>
										<input type="hidden" name="userId" value={user.id} />
										<select
											name="role"
											class="rounded-md border border-[#6e4833] bg-[#362016] px-2 py-1.5 text-sm text-cream focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
										>
											<option value="user" selected={user.role === 'user'}>User</option>
											<option value="admin" selected={user.role === 'admin'}>Admin</option>
										</select>
										<BasicButton type="submit" variant="secondary">Save</BasicButton>
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</section>

	<!-- Maintenance -->
	<section class="h-fit rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
		<div class="flex items-center gap-2">
			<DatabaseCheckIcon class="h-6 text-caramel" />
			<h2 class="text-xl font-semibold text-caramel">Maintenance</h2>
		</div>
		<p class="mt-1 text-sm text-cream/70">
			Run SQLite's built-in integrity check to confirm the database file is healthy. This is
			read-only and safe to run at any time.
		</p>

		{#if actionData?.intent === 'integrity' && actionData?.error}
			<p
				class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream"
				role="alert"
			>
				{actionData.error}
			</p>
		{/if}
		{#if actionData?.intent === 'integrity' && actionData?.success}
			<p
				class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream"
				role="status"
			>
				{actionData.success}
				{#if actionData.detail && actionData.detail !== 'ok'}
					<span class="mt-1 block font-mono text-xs break-all">{actionData.detail}</span>
				{/if}
			</p>
		{/if}

		<form method="POST" action="?/checkIntegrity" class="mt-4" use:enhance>
			<BasicButton type="submit" variant="secondary">Run integrity check</BasicButton>
		</form>

		<div class="mt-6 border-t border-[#6e4833]/70 pt-4 text-xs text-cream/50">
			<p>Back up <span class="font-mono">local.db</span> before running migrations on a machine with real data.</p>
			<p class="mt-1">Writes are limited to role changes from this page.</p>
		</div>
	</section>
</div>
