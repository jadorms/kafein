<script lang="ts">
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import PageHeader from '$lib/components/text/PageHeader.svelte';

	const stack = [
		'SvelteKit 2 + Svelte 5 (runes)',
		'TypeScript',
		'SQLite with Drizzle ORM',
		'Tailwind CSS',
		'svelteplot charts',
		'Optional YOLO computer-vision service'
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
	description="Turning spent coffee grounds into practical, evidence-based reuse decisions"
/>

<section class="mt-8 grid grid-cols-1 gap-6 px-12 pb-12 xl:grid-cols-2">
	<div class="rounded-xl border-2 border-line bg-surface p-6">
		<h2 class="text-2xl font-semibold text-caramel">What KafeIn does</h2>
		<p class="mt-3 text-sm leading-relaxed text-cream/80">
			KafeIn helps cafés and households decide what to do with spent coffee grounds (SCG). You describe a
			batch — blend, brewing method, moisture, storage, contamination, available equipment — optionally add a
			photo, and the rule engine scores the most suitable reuse pathways.
		</p>
		<p class="mt-3 text-sm leading-relaxed text-cream/80">
			Each result includes a suitability score, the reasons behind it, preparation steps, and references.
			Saved recommendations build a history you can filter, export, and print.
		</p>

		<h3 class="mt-6 text-lg font-semibold text-caramel">SCG image classes</h3>
		<p class="mt-1 text-sm text-cream/70">
			The computer-vision model is trained on three classes. When a model is connected its prediction is
			combined with your batch details; otherwise KafeIn estimates the class from the details you enter.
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
			<h2 class="text-2xl font-semibold text-caramel">Built with</h2>
			<ul class="mt-3 grid grid-cols-1 gap-2 text-sm text-cream/80 sm:grid-cols-2">
				{#each stack as item (item)}
					<li class="rounded border border-line/70 bg-surface-sunken/70 px-3 py-2">{item}</li>
				{/each}
			</ul>
		</div>

		<div class="rounded-xl border-2 border-line bg-surface p-6">
			<h2 class="text-2xl font-semibold text-caramel">Your data & privacy</h2>
			<ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-cream/80">
				<li>Accounts are protected with bcrypt password hashing and hashed session tokens.</li>
				<li>Photos and recommendations are stored locally in the app database and only visible to you.</li>
				<li>You can export your history as CSV or JSON, or delete photos and records at any time.</li>
				<li>Deleting your account permanently removes your recommendations and photos.</li>
			</ul>
		</div>

		<div class="rounded-xl border-2 border-line bg-surface p-6">
			<h2 class="text-2xl font-semibold text-caramel">About the project</h2>
			<p class="mt-3 text-sm leading-relaxed text-cream/80">
				KafeIn is a student capstone project on sustainable reuse of spent coffee grounds. It combines a
				rule-based recommendation engine with optional computer vision and sensor telemetry to support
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
			The system is split roughly 40% frontend and 60% backend. The backend carries more of the work
			because it holds the scoring engine, classification, storage, security and export logic.
		</p>

		<div class="mt-4 overflow-x-auto">
			<table class="w-full border-collapse text-left text-sm">
				<thead>
					<tr class="border-b border-line">
						<th class="py-2 pr-4 font-semibold text-cream">Layer</th>
						<th class="py-2 pr-4 font-semibold text-cream">Share</th>
						<th class="py-2 font-semibold text-cream">What it covers</th>
					</tr>
				</thead>
				<tbody>
					<tr class="border-b border-line/60 align-top">
						<td class="py-2 pr-4 font-medium">Frontend</td>
						<td class="py-2 pr-4 whitespace-nowrap font-mono">40%</td>
						<td class="py-2 text-cream/80">
							SvelteKit pages, the three-step Recommend flow, forms and validation feedback, history
							and report views, charts, the design system, print layouts and the user guide.
						</td>
					</tr>
					<tr class="border-b border-line/60 align-top">
						<td class="py-2 pr-4 font-medium">Backend</td>
						<td class="py-2 pr-4 whitespace-nowrap font-mono">60%</td>
						<td class="py-2 text-cream/80">
							Server actions, rule engine and thresholds, SCG classification, SQLite schema and
							migrations, authentication and roles, image storage, exports, admin tools and the
							sensor endpoint.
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
					<li>SvelteKit routes, Svelte 5 runes and reusable components.</li>
					<li>Recommend form, photo upload and “From photo” provenance marks.</li>
					<li>Result cards, comparison charts and plain-language copy.</li>
					<li>History list, report page, print and CSV/JSON download controls.</li>
					<li>Tailwind theme, responsive layout and accessible focus states.</li>
				</ul>
			</div>
			<div>
				<h3 class="font-semibold text-cream">Backend — 60%</h3>
				<ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-cream/80">
					<li>Server actions, input validation and recommendation persistence.</li>
					<li>Rule engine with centralized thresholds and per-pathway usage steps.</li>
					<li>SCG classification and the optional photo-model integration point.</li>
					<li>SQLite + Drizzle schema, migrations and image storage.</li>
					<li>Authentication, roles, rate limiting and security headers.</li>
					<li>Admin database/dataset tools, safe exports and sensor telemetry endpoint.</li>
				</ul>
			</div>
		</div>
	</div>
</section>
