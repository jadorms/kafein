<script lang="ts">
	import { experimentStore } from '$lib/dummyData/experimentStore';
	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import { resolve } from '$app/paths';

	type SavedRecord = {
		id: string;
		name?: string;
		batch?: string;
		start?: string;
		image?: string | null;
		results?: {
			title: string;
			score: number;
			level: 'High' | 'Moderate' | 'Low';
			isInfo?: boolean;
		}[];
	};

	let recentList = $derived(($experimentStore as unknown as SavedRecord[]).slice(0, 5));

	//recent recomendation made by the user, sorted by most recent first
	const recentRecommendation = (rec: SavedRecord) => rec.results?.find((r) => !r.isInfo) ?? null;

	const levelBadge = {
		High: 'bg-[#34593f] text-cream',
		Moderate: 'bg-[#8a6229] text-cream',
		Low: 'bg-[#6e2b25] text-cream'
	} as const;
</script>

<PageHeader pageTitle="Home"></PageHeader>

<section class="mt-8 px-12 pb-12">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h2 class="text-2xl font-semibold text-caramel">Recent Recommendations</h2>
		<div class="flex items-center gap-5 text-sm">
			<a class="text-cream/80 underline hover:text-caramel" href={resolve('/(app)/history')}>View all</a>
			<a
				class="rounded-lg bg-caramel px-4 py-2 font-semibold text-[#2b1810] hover:opacity-90"
				href={resolve('/(app)/recommend')}
			>
				New recommendation
			</a>
		</div>
	</div>

	{#if recentList.length === 0}
		<p class="mt-6 rounded-xl border-2 border-dashed border-[#6e4833] p-8 text-center text-cream/70">
			No recommendations yet. Picture your SCG to get your first one.
		</p>
	{:else}
		<div class="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
			{#each recentList as rec (rec.id)}
				{@const top = recentRecommendation(rec)}
				<a
					href={resolve('/(app)/history/[id]', { id: rec.id })}
					class="group block overflow-hidden rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] transition-colors hover:border-caramel"
				>
					{#if rec.image}
						<img
							src={rec.image}
							alt="Photo of the SCG used for recommendation {rec.id}"
							class="h-48 w-full object-cover"
							loading="lazy"
						/>
					{:else}
						<div class="flex h-48 w-full items-center justify-center bg-[#362016] text-sm text-cream/50">
							No photo available
						</div>
					{/if}

					<div class="p-4">
						<div class="flex items-start justify-between gap-3">
							<h3 class="text-lg font-semibold text-caramel">{rec.name ?? rec.batch ?? rec.id}</h3>
							<span class="shrink-0 text-xs text-cream/60">{rec.start ?? ''}</span>
						</div>

						{#if top}
							<div class="mt-3 flex items-center justify-between gap-3 text-sm">
								<span class="truncate text-cream">Best match: {top.title}</span>
								<span class="shrink-0 rounded px-2 py-0.5 text-xs font-bold {levelBadge[top.level]}">
									{top.score}% {top.level}
								</span>
							</div>
						{/if}
					</div>
				</a>
			{/each}
		</div>
	{/if}
</section>