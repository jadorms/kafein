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
		'Wet SCG': 'bg-[#2f5670]',
		'Dry SCG': 'bg-[#34593f]',
		Mold: 'bg-[#6e2b25]',
		Unclassified: 'bg-[#6e4833]'
	};

	const levelColors: Record<string, string> = {
		High: 'bg-[#34593f]',
		Moderate: 'bg-[#8a6229]',
		Low: 'bg-[#6e2b25]',
		Unknown: 'bg-[#6e4833]'
	};

	const levelBadge: Record<string, string> = {
		High: 'bg-[#34593f] text-cream',
		Moderate: 'bg-[#8a6229] text-cream',
		Low: 'bg-[#6e2b25] text-cream'
	};

	const statCards = $derived([
		{
			label: 'Recommendations',
			value: data.totals.recommendations,
			hint: 'Saved evaluations'
		},
		{
			label: 'Photos',
			value: data.totals.images,
			hint: 'Stored batch photos'
		},
		{
			label: 'Sensor sessions',
			value: data.totals.sensorSessions,
			hint: `${data.totals.sensorRows} telemetry rows`
		},
		{
			label: 'Average top fit',
			value: `${data.totals.avgScore}%`,
			hint: 'Across saved recommendations'
		}
	]);

	const recent = $derived(data.recent);
</script>

<PageHeader
	pageTitle="Home"
	description="A quick overview of your SCG batches, classifications, and activity"
/>

<section class="mt-8 px-12 pb-12">
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
		{#each statCards as card (card.label)}
			<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
				<p class="text-xs tracking-wide text-cream/60 uppercase">{card.label}</p>
				<p class="mt-2 text-3xl font-bold text-caramel">{card.value}</p>
				<p class="mt-1 text-xs text-cream/50">{card.hint}</p>
			</div>
		{/each}
	</div>

	<div class="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
		<DashboardGraph
			data={dailyChart}
			label="Recommendations · last 14 days"
			unit=""
			theme="caramel"
		/>

		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
			<div class="flex items-center justify-between">
				<h2 class="text-xl font-semibold text-caramel">SCG classification</h2>
				<span class="text-xs text-cream/50">Photo model + batch details</span>
			</div>

			{#if data.classes.length === 0}
				<p class="mt-4 text-sm text-cream/60">No classified batches yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each data.classes as entry (entry.label)}
						<div>
							<div class="flex items-center justify-between text-sm">
								<span class="text-cream">{entry.label}</span>
								<span class="font-mono text-cream/70">{entry.value}</span>
							</div>
							<div class="mt-1 h-2.5 overflow-hidden rounded-full bg-[#362016]">
								<div
									class="h-full rounded-full {classColors[entry.label] ?? 'bg-[#d4a373]'}"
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
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
			<h2 class="text-xl font-semibold text-caramel">Suitability levels</h2>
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
							<div class="mt-1 h-2.5 overflow-hidden rounded-full bg-[#362016]">
								<div
									class="h-full rounded-full {levelColors[entry.level] ?? 'bg-[#d4a373]'}"
									style="width: {(entry.value / maxLevel) * 100}%"
								></div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5 xl:col-span-2">
			<h2 class="text-xl font-semibold text-caramel">Top pathways</h2>
			{#if data.pathways.length === 0}
				<p class="mt-4 text-sm text-cream/60">No pathways scored yet.</p>
			{:else}
				<div class="mt-4 space-y-3">
					{#each data.pathways as entry (entry.title)}
						<div class="flex items-center gap-3">
							<div class="min-w-0 flex-1">
								<div class="flex items-center justify-between gap-3 text-sm">
									<span class="truncate text-cream">{entry.title}</span>
									<span class="shrink-0 font-mono text-cream/70">
										{entry.value}× · avg {entry.avgScore}%
									</span>
								</div>
								<div class="mt-1 h-2.5 overflow-hidden rounded-full bg-[#362016]">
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
					class="rounded-lg bg-caramel px-4 py-2 font-semibold text-[#2b1810] hover:opacity-90"
					href={resolve('/(app)/recommend')}
				>
					New recommendation
				</a>
			</div>
		</div>

		{#if recent.length === 0}
			<p
				class="mt-6 rounded-xl border-2 border-dashed border-[#6e4833] p-8 text-center text-cream/70"
			>
				No recommendations yet. Picture your SCG to get your first one.
			</p>
		{:else}
			<div class="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
				{#each recent as rec (rec.id)}
					<a
						href={resolve('/(app)/history/[id]', { id: rec.id })}
						class="group block overflow-hidden rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] transition-colors hover:border-caramel"
					>
						{#if rec.imageUrl}
							<img
								src={rec.imageUrl}
								alt="Photo of the SCG used for recommendation {rec.id}"
								class="h-48 w-full object-cover"
								loading="lazy"
							/>
						{:else}
							<div
								class="flex h-48 w-full items-center justify-center bg-[#362016] text-sm text-cream/50"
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
											'bg-[#6e2b25] text-cream'}"
									>
										{rec.top.score}% {rec.top.level}
									</span>
								</div>
							{/if}

							{#if rec.classification}
								<span
									class="mt-2 inline-block rounded px-2 py-0.5 text-xs font-semibold {rec
										.classification.label === 'Mold'
										? 'bg-[#6e2b25] text-cream'
										: rec.classification.label === 'Wet SCG'
											? 'bg-[#2f5670] text-cream'
											: 'bg-[#34593f] text-cream'}"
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
