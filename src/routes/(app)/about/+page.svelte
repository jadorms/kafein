<script lang="ts">
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import PageHeader from '$lib/components/text/PageHeader.svelte';

	const stack = [
		'SvelteKit 2 + Svelte 5 (the web framework)',
		'TypeScript (safer JavaScript code)',
		'SQLite with Drizzle ORM (the local database)',
		'Tailwind CSS (styling)',
		'svelteplot (charts)',
		'Optional photo check (for spotting mold and debris)'
	];

	const cvClasses = [
		{
			label: 'Wet SCG',
			description: 'Spent grounds that still hold noticeable moisture.',
			className: 'bg-wet text-cream'
		},
		{
			label: 'Dry SCG',
			description: 'Grounds that have been dried or are naturally dry.',
			className: 'bg-success text-cream'
		},
		{
			label: 'Mold',
			description: 'Visible fungal growth — handle with care and avoid reuse.',
			className: 'bg-danger text-cream'
		}
	];
</script>

<PageHeader
	pageTitle="About KafeIn"
	description="Turning spent coffee grounds into practical reuse decisions"
/>

<section class="mt-8 grid grid-cols-1 gap-6 px-12 pb-12 xl:grid-cols-2">
	<div class="rounded-xl border-2 border-line bg-surface p-6">
		<h2 class="text-2xl font-semibold text-caramel">What KafeIn does</h2>
		<p class="mt-3 text-sm leading-relaxed text-cream/80">
			KafeIn helps cafés and households decide what to do with spent coffee grounds (SCG). You describe a
			batch — coffee type, brewing method, moisture, storage, anything mixed in, and the equipment you have
			— optionally add a photo, and the app scores the best ways to reuse the grounds.
		</p>
		<p class="mt-3 text-sm leading-relaxed text-cream/80">
			Each result includes a match score, the reasons behind it, preparation steps, practical usage steps
			and a safety note. Saved recommendations build a history you can search, download and print.
		</p>

		<h3 class="mt-6 text-lg font-semibold text-caramel">Grounds types</h3>
		<p class="mt-1 text-sm text-cream/70">
			The optional photo check sorts grounds into three types. When the photo check is available, its
			result is combined with your details; otherwise KafeIn works out the type from what you enter.
		</p>

		<ul class="mt-4 space-y-3">
			{#each cvClasses as item (item.label)}
				<li class="flex items-start gap-3">
					<span class="mt-0.5 rounded px-2 py-0.5 text-xs font-bold {item.className}">{item.label}</span>
					<span class="text-sm text-cream/80">{item.description}</span>
				</li>
			{/each}
		</ul>
	</div>

	<div class="space-y-6">
		<div class="rounded-xl border-2 border-line bg-surface p-6">
			<h2 class="text-2xl font-semibold text-caramel">How it is built</h2>
			<ul class="mt-3 grid grid-cols-1 gap-2 text-sm text-cream/80 sm:grid-cols-2">
				{#each stack as item (item)}
					<li class="rounded border border-line/70 bg-surface-sunken/70 px-3 py-2">{item}</li>
				{/each}
			</ul>
		</div>

		<div class="rounded-xl border-2 border-line bg-surface p-6">
			<h2 class="text-2xl font-semibold text-caramel">Your data & privacy</h2>
			<ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-cream/80">
				<li>Passwords are scrambled before they are stored, and sign-in details are protected.</li>
				<li>Photos and recommendations are stored locally and only visible to you.</li>
				<li>You can download your history as a spreadsheet (CSV) or data file (JSON), or delete photos and records at any time.</li>
				<li>Deleting your account permanently removes your recommendations and photos.</li>
			</ul>
		</div>

		<div class="rounded-xl border-2 border-line bg-surface p-6">
			<h2 class="text-2xl font-semibold text-caramel">About the project</h2>
			<p class="mt-3 text-sm leading-relaxed text-cream/80">
				KafeIn is a student capstone project on sustainable reuse of spent coffee grounds. It combines
				simple, research-based scoring rules with an optional photo check and sensor readings to support
				better everyday decisions.
			</p>
			<p class="mt-3 text-xs text-cream/50">Version 1.0 · Built with care for coffee and the environment.</p>
			<div class="mt-4 flex flex-wrap gap-3">
				<BaseButton palette="mocha" onclick={() => (window.location.href = resolve('/(app)/guide'))}>
					User guide & system instructions
				</BaseButton>
				<BaseButton palette="navy" onclick={() => (window.location.href = resolve('/(app)/help'))}>
					Open Help
				</BaseButton>
			</div>
		</div>
	</div>

	<div class="rounded-xl border-2 border-line bg-surface p-6 xl:col-span-2">
		<h2 class="text-2xl font-semibold text-caramel">System breakdown</h2>
		<p class="mt-2 text-sm text-cream/80">
			About 40% of the work is in the frontend (what you see) and 60% in the backend (behind the
			scenes). The backend carries more because it holds the scoring rules, grounds-type checks,
			storage, security and downloads.
		</p>

		<div class="mt-4 overflow-x-auto">
			<table class="w-full border-collapse text-left text-sm">
				<thead>
					<tr class="border-b border-line">
						<th class="py-2 pr-4 font-semibold text-cream">Part</th>
						<th class="py-2 pr-4 font-semibold text-cream">Share</th>
						<th class="py-2 font-semibold text-cream">What it covers</th>
					</tr>
				</thead>
				<tbody>
					<tr class="border-b border-line/60 align-top">
						<td class="py-2 pr-4 font-medium">Frontend (what you see)</td>
						<td class="py-2 pr-4 whitespace-nowrap font-mono">40%</td>
						<td class="py-2 text-cream/80">
							Screens, the three-step Recommend flow, forms and messages, history and report
							views, charts, colours, print layouts and the user guide.
						</td>
					</tr>
					<tr class="border-b border-line/60 align-top">
						<td class="py-2 pr-4 font-medium">Backend (behind the scenes)</td>
						<td class="py-2 pr-4 whitespace-nowrap font-mono">60%</td>
						<td class="py-2 text-cream/80">
							Saving data, the scoring rules, grounds-type checks, the local database, sign-in
							and roles, photo storage, downloads, admin tools and sensor input.
						</td>
					</tr>
					<tr class="align-top">
						<td class="py-2 pr-4 font-medium">Total</td>
						<td class="py-2 pr-4 whitespace-nowrap font-mono">100%</td>
						<td class="py-2 text-cream/70">Frontend 40% + Backend 60%.</td>
					</tr>
				</tbody>
			</table>
		</div>

		<div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
			<div>
				<h3 class="font-semibold text-cream">Frontend — 40%</h3>
				<ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-cream/80">
					<li>Screens and reusable page parts (SvelteKit and Svelte 5).</li>
					<li>Recommend form, photo upload and “From photo” labels.</li>
					<li>Result cards, comparison charts and plain-language text.</li>
					<li>History list, report page, print and download buttons.</li>
					<li>Colour theme, layouts that fit phones and clear keyboard focus.</li>
				</ul>
			</div>
			<div>
				<h3 class="font-semibold text-cream">Backend — 60%</h3>
				<ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-cream/80">
					<li>Form handling, input checks and saving recommendations.</li>
					<li>Scoring rules with fixed score ranges and practical usage steps.</li>
					<li>Grounds-type checks and the optional photo check.</li>
					<li>Local database, table updates and photo storage.</li>
					<li>Sign-in, roles, abuse protection and security settings.</li>
					<li>Admin data and photo-label tools, safe downloads and sensor input.</li>
				</ul>
			</div>
		</div>
	</div>
</section>
