<script lang="ts">
	import { resolve } from '$app/paths';

	import DashboardGraph from '$lib/components/graphs/DashboardGraph.svelte';
	import PageHeader from '$lib/components/text/PageHeader.svelte';

	let { data } = $props();

	const dailyChart = $derived(
		data.daily
			.map((point) => ({ x: new Date(point.day), y: point.value }))
			.reverse()
	);

	const maxClass = $derived(Math.max(1, ...data.classes.map((entry) => entry.value)));
	const maxLevel = $derived(Math.max(1, ...data.levels.map((entry) => entry.value)));
	const maxPathway = $derived(Math.max(1, ...data.pathways.map((entry) => entry.value)));

	const classColors: Record<string, string> = {
		'Wet SCG': 'bg-wet',
		'Dry SCG': 'bg-success',
		Mold: 'bg-danger',
		Unclassified: 'bg-line'
	};

	const levelColors: Record<string, string> = {
		High: 'bg-success',
		Moderate: 'bg-warning',
		Low: 'bg-danger',
		Unknown: 'bg-line'
	};

	const levelBadge: Record<string, string> = {
		High: 'bg-success text-cream',
		Moderate: 'bg-warning text-cream',
		Low: 'bg-danger text-cream'
	};

	const statCards = $derived([
		{
			label: 'Recommendations',
			value: data.totals.recommendations,
			hint: 'Saved results'
		},
		{
			label: 'Photos',
			value: data.totals.images,
			hint: 'Batch photos you kept'
		},
		{
			label: 'Sensor checks',
			value: data.totals.sensorSessions,
			hint: `${data.totals.sensorRows} readings recorded`
		},
		{
			label: 'Average top score',
			value: `${data.totals.avgScore}%`,
			hint: 'Across saved recommendations'
		}
	]);

	const recent = $derived(data.recent);
</script>

<PageHeader
	pageTitle="Home"
	description="A quick overview of your spent coffee grounds (SCG), photos and saved suggestions"
/>

<section class="mt-8 px-12 pb-12">
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
		{#each statCards as card (card.label)}
			<div class="rounded-xl border-2 border-line bg-surface p-5">
				<p class="text-xs tracking-wide text-cream/60 uppercase">{card.label}</p>
				<p class="mt-2 text-3xl font-bold text-caramel">{card.value}</p>
				<p class="mt-1 text-xs text-cream/50">{card.hint}</p>
			</div>
		{/each}
	</div>

	<div class="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
		<DashboardGraph
			data={dailyChart}
			label="Saved recommendations · last 14 days"
			unit=""
			theme="caramel"
		/>

		<div class="rounded-xl border-2 border-line bg-surface p-5">
			<div class="flex items-center justify-between">
				<h2 class="text-xl font-semibold text-caramel">Grounds type</h2>
				<span class="text-xs text-cream/50">From your photo and details</span>
			</div>

			{#if data.classes.length === 0}
				<p class="mt-4 text-sm text-cream/60">No batches checked yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each data.classes as entry (entry.label)}
						<div>
							<div class="flex items-center justify-between text-sm">
								<span class="text-cream">{entry.label}</span>
								<span class="font-mono text-cream/70">{entry.value}</span>
							</div>
							<div class="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-sunken">
								<div
									class="h-full rounded-full {classColors[entry.label] ?? 'bg-caramel'}"
									style="width: {(entry.value / maxClass) * 100}%"
								></div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>

	<div class="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
		<div class="rounded-xl border-2 border-line bg-surface p-5">
			<h2 class="text-xl font-semibold text-caramel">How good the match is</h2>
			{#if data.levels.length === 0}
				<p class="mt-4 text-sm text-cream/60">No recommendations yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each data.levels as entry (entry.level)}
						<div>
							<div class="flex items-center justify-between text-sm">
								<span class="text-cream">{entry.level}</span>
								<span class="font-mono text-cream/70">{entry.value}</span>
							</div>
							<div class="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-sunken">
								<div
									class="h-full rounded-full {levelColors[entry.level] ?? 'bg-caramel'}"
									style="width: {(entry.value / maxLevel) * 100}%"
								></div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<div class="rounded-xl border-2 border-line bg-surface p-5 xl:col-span-2">
			<h2 class="text-xl font-semibold text-caramel">Most suggested uses</h2>
			{#if data.pathways.length === 0}
				<p class="mt-4 text-sm text-cream/60">No suggestions yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each data.pathways as entry (entry.title)}
						<div class="flex items-center gap-3">
							<div class="min-w-0 flex-1">
								<div class="flex items-center justify-between gap-3 text-sm">
									<span class="truncate text-cream">{entry.title}</span>
									<span class="shrink-0 font-mono text-cream/70">
										{entry.value} saved · average {entry.avgScore}%
									</span>
								</div>
								<div class="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-sunken">
									<div
										class="h-full rounded-full bg-caramel"
										style="width: {(entry.value / maxPathway) * 100}%"
									></div>
								</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>

	<div class="mt-6">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-2xl font-semibold text-caramel">Recent recommendations</h2>
			<div class="flex items-center gap-5 text-sm">
				<a class="text-cream/80 underline hover:text-caramel" href={resolve('/(app)/history')}>
					View all
				</a>
				<a
					class="rounded-lg bg-caramel px-4 py-2 font-semibold text-surface-deep hover:opacity-90"
					href={resolve('/(app)/recommend')}
				>
					New recommendation
				</a>
			</div>
		</div>

		{#if recent.length === 0}
			<p
				class="mt-6 rounded-xl border-2 border-dashed border-line p-8 text-center text-cream/70"
			>
				No recommendations yet. Take a photo of your grounds to get your first one.
			</p>
		{:else}
			<div class="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
				{#each recent as rec (rec.id)}
					<a
						href={resolve('/(app)/history/[id]', { id: rec.id })}
						class="group block overflow-hidden rounded-xl border-2 border-line bg-surface transition-colors hover:border-caramel"
					>
						{#if rec.imageUrl}
							<img
								src={rec.imageUrl}
								alt="Photo of the spent coffee grounds for recommendation {rec.id}"
								class="h-48 w-full object-cover"
								loading="lazy"
							/>
						{:else}
							<div
								class="flex h-48 w-full items-center justify-center bg-surface-sunken text-sm text-cream/50"
							>
								No photo available
							</div>
						{/if}

						<div class="p-4">
							<div class="flex items-start justify-between gap-3">
								<h3 class="text-lg font-semibold text-caramel">{rec.note ?? rec.batch ?? rec.id}</h3>
								<span class="shrink-0 text-xs text-cream/60">{rec.start}</span>
							</div>

							{#if rec.top}
								<div class="mt-3 flex items-center justify-between gap-3 text-sm">
									<span class="truncate text-cream">Best match: {rec.top.title}</span>
									<span
										class="shrink-0 rounded px-2 py-0.5 text-xs font-bold {levelBadge[rec.top.level] ??
											'bg-danger text-cream'}"
									>
										{rec.top.score}% {rec.top.level}
									</span>
								</div>
							{/if}

							{#if rec.classification}
								<span
									class="mt-2 inline-block rounded px-2 py-0.5 text-xs font-semibold {rec
										.classification.label === 'Mold'
										? 'bg-danger text-cream'
										: rec.classification.label === 'Wet SCG'
											? 'bg-wet text-cream'
											: 'bg-success text-cream'}"
								>
									{rec.classification.label}
								</span>
							{/if}
						</div>
					</a>
				{/each}
			</div>
		{/if}
	</div>
</section>
