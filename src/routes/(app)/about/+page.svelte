<script lang="ts">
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
			className: 'bg-[#2f5670] text-cream'
		},
		{
			label: 'Dry SCG',
			description: 'Grounds that have been dried or are naturally dry.',
			className: 'bg-[#34593f] text-cream'
		},
		{
			label: 'Mold',
			description: 'Visible fungal growth — handle with care and avoid reuse.',
			className: 'bg-[#6e2b25] text-cream'
		}
	];
</script>

<PageHeader
	pageTitle="About KafeIn"
	description="Turning spent coffee grounds into practical, evidence-based reuse decisions"
/>

<section class="mt-8 grid grid-cols-1 gap-6 px-12 pb-12 xl:grid-cols-2">
	<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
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
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
			<h2 class="text-2xl font-semibold text-caramel">Built with</h2>
			<ul class="mt-3 grid grid-cols-1 gap-2 text-sm text-cream/80 sm:grid-cols-2">
				{#each stack as item (item)}
					<li class="rounded border border-[#6e4833]/70 bg-[#362016]/70 px-3 py-2">{item}</li>
				{/each}
			</ul>
		</div>

		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
			<h2 class="text-2xl font-semibold text-caramel">Your data & privacy</h2>
			<ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-cream/80">
				<li>Accounts are protected with bcrypt password hashing and hashed session tokens.</li>
				<li>Photos and recommendations are stored locally in the app database and only visible to you.</li>
				<li>You can export your history as CSV or JSON, or delete photos and records at any time.</li>
				<li>Deleting your account permanently removes your recommendations and photos.</li>
			</ul>
		</div>

		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
			<h2 class="text-2xl font-semibold text-caramel">About the project</h2>
			<p class="mt-3 text-sm leading-relaxed text-cream/80">
				KafeIn is a student capstone project on sustainable reuse of spent coffee grounds. It combines a
				rule-based recommendation engine with optional computer vision and sensor telemetry to support
				better everyday decisions.
			</p>
			<p class="mt-3 text-xs text-cream/50">Version 1.0 · Built with care for coffee and the environment.</p>
		</div>
	</div>
</section>
