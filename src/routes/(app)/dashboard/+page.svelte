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
</script>

<PageHeader
	pageTitle="Dashboard"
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

	<div class="mt-6 rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-xl font-semibold text-caramel">Recent recommendations</h2>
			<a class="text-sm text-cream/80 underline hover:text-caramel" href={resolve('/(app)/history')}>
				View history
			</a>
		</div>

		{#if data.recent.length === 0}
			<p class="mt-4 text-sm text-cream/60">
				Nothing saved yet. <a class="underline hover:text-caramel" href={resolve('/(app)/recommend')}
					>Create your first recommendation</a
				>.
			</p>
		{:else}
			<ul class="mt-4 divide-y divide-[#6e4833]/60">
				{#each data.recent as record (record.id)}
					<li>
						<a
							href={resolve('/(app)/history/[id]', { id: record.id })}
							class="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-caramel"
						>
							<span class="min-w-0">
								<span class="block truncate text-cream">{record.note ?? record.batch}</span>
								<span class="text-xs text-cream/50">{record.start}</span>
							</span>
							<span class="flex items-center gap-2">
								{#if record.classification}
									<span
										class="rounded px-2 py-0.5 text-xs font-semibold {record.classification.label ===
										'Mold'
											? 'bg-[#6e2b25] text-cream'
											: record.classification.label === 'Wet SCG'
												? 'bg-[#2f5670] text-cream'
												: 'bg-[#34593f] text-cream'}"
									>
										{record.classification.label}
									</span>
								{/if}
								{#if record.top}
									<span
										class="rounded px-2 py-0.5 text-xs font-bold {levelBadge[record.top.level] ??
											'bg-[#6e2b25] text-cream'}"
									>
										{record.top.score}% {record.top.level}
									</span>
								{/if}
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
