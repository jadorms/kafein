<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import {
		contaminationOptions,
		materialOptions,
		equipmentOptions
	} from '$lib/recommend/options';

	import { Plot, BarX } from 'svelteplot';
	import CheckIcon from '@iconify-svelte/mdi/check-circle';

	let { data } = $props();

	const record = $derived(data.record);
	const form = $derived(record.form ?? {});
	const results = $derived(record.results ?? []);
	const rankedResults = $derived(results.filter((result) => !result.isInfo));
	const infoResults = $derived(results.filter((result) => result.isInfo));
	const top = $derived(record.top ?? rankedResults[0] ?? null);
	const chartData = $derived(rankedResults.map((r) => ({ label: r.title, value: r.score })));

	let deleting = $state(false);

	async function deleteRecord() {
		if (!confirm('Do you want to delete this recommendation?')) return;

		deleting = true;
		try {
			const response = await fetch(`/api/recommendations/${encodeURIComponent(record.id)}`, {
				method: 'DELETE'
			});

			if (!response.ok) throw new Error('The recommendation could not be deleted.');

			await goto(resolve('/(app)/history'));
		} catch (error) {
			console.error(error);
			alert('The recommendation could not be deleted. Please try again.');
			deleting = false;
		}
	}
</script>

{#snippet checklist(title: string, options: string[], selected: string[])}
	<div>
		<h3 class="mb-2 text-xs font-medium tracking-wider text-almond uppercase">{title}</h3>
		<ul class="space-y-1.5 text-sm text-cream">
			{#each options as option (option)}
				{#if selected.includes(option)}
					<li class="flex items-center gap-1.5 font-medium">
						<CheckIcon class="h-4" />{option}
					</li>
				{:else}
					<li class="opacity-40">{option}</li>
				{/if}
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet field(label: string, value: string)}
	<div>
		<h3 class="text-xs font-medium tracking-wider text-almond uppercase">{label}</h3>
		<p class="mt-0.5 text-sm font-semibold text-cream">{value}</p>
	</div>
{/snippet}

{#snippet resultDetails(item: (typeof results)[number])}
	<div class="mt-3 space-y-2 text-sm text-cream/90">
		<p>
			<strong>{item.predictionLabel}:</strong>
			{item.predictionValue}
		</p>
		<p class="font-mono text-xs opacity-70">
			{item.regressionFormula} · {item.regressionInputs}
		</p>
		<p><strong>Preparation:</strong> {item.recipe}</p>
		{#each (item.supporting ?? []) as reason (reason)}
			<p class="text-[#9be0af]">✓ {reason}</p>
		{/each}
		{#each (item.limiting ?? []) as reason (reason)}
			<p class="text-[#f29b94]">✕ {reason}</p>
		{/each}
		{#if item.remediation}
			<p><strong>To improve:</strong> {item.remediation}</p>
		{/if}
		<p class="text-xs opacity-60">Reference: {item.citation}</p>
	</div>
{/snippet}

<PageHeader pageTitle="Record {record.id}" description="View your previous recommendation">
	<BaseButton palette="berry" onclick={deleteRecord} disabled={deleting}>
		{deleting ? 'Deleting…' : 'Delete Record'}
	</BaseButton>
</PageHeader>

{#if results.length === 0}
	<div class="mt-4 rounded-lg border border-almond bg-caramel/40 p-6 text-cream">
		<h2 class="text-xl font-semibold">No recommendation details saved</h2>
		<p class="mt-1 text-sm opacity-80">
			This record ({record.batch}, {record.start}) was created without recommendation data.
		</p>
	</div>
{:else}
	<div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
		<div class="rounded-lg border border-almond bg-matcha/50 p-4">
			<h2 class="text-xl font-semibold">Recommendation</h2>
			<p class="mt-1">
				The SCG batch is best suited for <u>{top?.title}</u>
				({top?.score}% – {top?.level} suitability).
			</p>
			{#if form.intendedApp && form.intendedApp !== 'Explore All Applications'}
				<p class="mt-1 text-sm opacity-80">Your intended application: {form.intendedApp}</p>
			{/if}
			{#if record.note}
				<p class="mt-2 rounded bg-black/10 p-2 text-sm"><strong>Note:</strong> {record.note}</p>
			{/if}
		</div>

		{#if record.imageUrl}
			<figure class="overflow-hidden rounded-lg border border-almond">
				<img src={record.imageUrl} alt="SCG photo for {record.id}" class="h-full max-h-56 w-full object-cover" />
				<figcaption class="bg-caramel/40 p-2 text-xs text-cream/80">Photo attached to this record</figcaption>
			</figure>
		{/if}
	</div>

	<div class="mt-4 space-y-6 rounded-lg border border-almond bg-caramel/40 p-6">
		<h2 class="border-b border-almond/30 pb-3 text-xl font-semibold text-cream">Input Details</h2>

		<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
			{@render field('Coffee Blend', String(form.coffeeBlend ?? '—'))}
			{@render field('Processing State', String(form.processingState ?? '—'))}
			{@render field('Moisture Condition', String(form.moistureCondition ?? '—'))}
			{@render field(
				'Brewing Method & Cycles',
				`${String(form.brewingMethod ?? '—')} (${String(form.brewingCycles ?? '—')})`
			)}
			{@render field('Ground Size', String(form.groundSize ?? '—'))}
			{@render field(
				'Amount & Storage',
				`${String(form.scgAmount ?? '—')} Grams (${String(form.storageDuration ?? '—')})`
			)}
			{@render field('Drying Condition', String(form.dryingCondition ?? '—'))}
			{@render field('Composting Status', String(form.compostingStatus ?? '—'))}
		</div>

		<div class="grid grid-cols-1 gap-6 border-t border-almond/30 pt-4 md:grid-cols-3">
			{@render checklist('Visible Contamination', contaminationOptions, form.contamination ?? [])}
			{@render checklist('Materials Mixed In', materialOptions, form.materials ?? [])}
			{@render checklist('Available Equipment', equipmentOptions, form.equipment ?? [])}
		</div>
	</div>

	<div class="mt-4 rounded-lg border border-almond bg-navy/50 p-4">
		<h2 class="text-xl font-semibold">System Interpretation</h2>

		<Plot marginLeft={180} x={{ domain: [0, 100] }}>
			<BarX data={chartData} x="value" y="label" />
		</Plot>

		<div class="mt-4 space-y-3">
			{#each rankedResults as item, i (item.id)}
				<details class="rounded-lg border border-almond/40 bg-black/10 p-3" open={i === 0}>
					<summary class="cursor-pointer font-semibold text-cream">
						{item.title} — {item.score}% ({item.level})
					</summary>
					{@render resultDetails(item)}
				</details>
			{/each}
		</div>

		{#if infoResults.length > 0}
			<div class="mt-6 border-t border-almond/30 pt-4">
				<h3 class="text-lg font-semibold text-cream">Additional Information</h3>
				<p class="mt-1 text-sm text-cream/70">
					For reference only. These pathways are not scored or ranked as recommendations.
				</p>
				<div class="mt-3 space-y-3">
					{#each infoResults as item (item.id)}
						<details class="rounded-lg border border-almond/40 bg-black/10 p-3">
							<summary class="cursor-pointer font-semibold text-cream">{item.title}</summary>
							{@render resultDetails(item)}
						</details>
					{/each}
				</div>
			</div>
		{/if}
	</div>
{/if}
