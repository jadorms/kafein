<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import {
		contaminationOptions,
		materialOptions,
		equipmentOptions,
		applicationLabel
	} from '$lib/recommend/options';

	import { Plot, BarX } from 'svelteplot';
	import CheckIcon from '@iconify-svelte/mdi/check-circle';
	import PrinterIcon from '@iconify-svelte/mdi/printer';

	let { data } = $props();

	const classificationSourceLabel: Record<string, string> = {
		'photo-model': 'From photo',
		'form-estimate': 'Estimated from your details',
		combined: 'Photo + details'
	};

	const record = $derived(data.record);
	const form = $derived(record.form ?? {});
	const results = $derived(record.results ?? []);
	const rankedResults = $derived(results.filter((result) => !result.isInfo));
	const infoResults = $derived(results.filter((result) => result.isInfo));
	const top = $derived(record.top ?? rankedResults[0] ?? null);
	const chartData = $derived(rankedResults.map((r) => ({ label: r.title, value: r.score })));

	const autoFor = (group: 'contamination' | 'materials' | 'equipment') =>
		(form.autoFilled ?? [])
			.filter((key) => key.startsWith(`${group}:`))
			.map((key) => key.slice(group.length + 1));

	let deleting = $state(false);
	let reportRoot = $state<HTMLElement | undefined>(undefined);

	function printOrSavePdf() {
		if (!reportRoot) {
			window.print();
			return;
		}

		// Expand all <details> elements so every pathway breakdown prints in full
		const detailsEls = Array.from(reportRoot.querySelectorAll('details'));
		const previousStates = detailsEls.map((el) => el.open);
		detailsEls.forEach((el) => (el.open = true));

		const previousTitle = document.title;
		document.title = `KafeIn-Report-${record.batch || record.id}`;

		const cleanup = () => {
			detailsEls.forEach((el, idx) => {
				el.open = previousStates[idx];
			});
			document.title = previousTitle;
			window.removeEventListener('afterprint', cleanup);
		};

		window.addEventListener('afterprint', cleanup);
		window.print();
	}

	function downloadFile(filename: string, content: string, mime: string) {
		const blob = new Blob([content], { type: mime });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = filename;
		link.click();
		URL.revokeObjectURL(url);
	}

	function csvCell(value: unknown): string {
		let str = value == null ? '' : String(value);
		if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
		if (/[",\r\n]/.test(str)) str = `"${str.replace(/"/g, '""')}"`;
		return str;
	}

	function downloadCsv() {
		const rows: unknown[][] = [
			['Field', 'Value'],
			['Record number', record.id],
			['Batch', record.batch],
			['Date', record.createdAt],
			['Grounds type', record.classification?.label ?? ''],
			[
				'How sure (%)',
				record.classification ? Math.round(record.classification.confidence * 100) : ''
			],
			[
				'Where the type came from',
				record.classification
					? (classificationSourceLabel[record.classification.source] ?? record.classification.source)
					: ''
			],
			['Amount (g)', Number(form.scgAmount) > 0 ? form.scgAmount : 'Not provided'],
			['Note', record.note ?? '']
		];

		for (const [key, value] of Object.entries(form)) {
			if (key === 'scgAmount' || key === 'autoFilled') continue;
			rows.push([`Input: ${key}`, Array.isArray(value) ? value.join('; ') : (value ?? '')]);
		}

		for (const item of results) {
			rows.push([`Result: ${item.title}`, `${item.score}% (${item.level})`]);
			if (item.usage) {
				rows.push([`Usage: ${item.title}`, item.usage.purpose]);
				item.usage.steps.forEach((step, index) => {
					rows.push([`Usage step ${index + 1}: ${item.title}`, step]);
				});
				if (item.usage.caution) rows.push([`Usage caution: ${item.title}`, item.usage.caution]);
			}
		}

		const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
		downloadFile(`kafein-${record.id}.csv`, csv, 'text/csv;charset=utf-8');
	}

	function downloadJson() {
		const payload = { exportedAt: new Date().toISOString(), record };
		downloadFile(`kafein-${record.id}.json`, JSON.stringify(payload, null, 2), 'application/json');
	}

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

{#snippet checklist(title: string, options: string[], selected: string[], autoFilled: string[] = [])}
	<div>
		<h3 class="mb-2 text-xs font-medium tracking-wider text-ink-soft uppercase print:text-neutral-600">
			{title}
		</h3>
		<ul class="space-y-1.5 text-sm text-ink print:text-neutral-900">
			{#each options as option (option)}
				{#if selected.includes(option)}
					<li class="flex flex-wrap items-center gap-1.5 font-medium">
						<CheckIcon class="h-4" />{option}
						{#if autoFilled.includes(option)}
							<span
								class="rounded bg-wet/60 px-1.5 py-0.5 text-[0.6rem] tracking-wide text-ink uppercase print:border print:border-neutral-400 print:bg-neutral-100 print:text-neutral-700"
							>
								From photo
							</span>
						{/if}
					</li>
				{:else}
					<li class="opacity-40 print:opacity-50">{option}</li>
				{/if}
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet field(label: string, value: string)}
	<div>
		<h3 class="text-xs font-medium tracking-wider text-ink-soft uppercase print:text-neutral-600">
			{label}
		</h3>
		<p class="mt-0.5 text-sm font-semibold text-ink print:text-neutral-900">{value}</p>
	</div>
{/snippet}

{#snippet resultDetails(item: (typeof results)[number])}
	<div class="mt-3 space-y-2 text-sm text-ink/90 print:text-neutral-800">
		<p>
			<strong>{item.predictionLabel ?? 'What this means'}:</strong>
			{item.predictionValue}
		</p>
		<p><strong>How to prepare it:</strong> {item.recipe}</p>
		{#if item.usage}
			<div class="rounded border border-line/50 bg-surface-sunken/50 p-3 print:border-neutral-300 print:bg-neutral-50">
				<p class="font-semibold text-ink print:text-neutral-900">How to use it</p>
				<p class="mt-1">{item.usage.purpose}</p>
				<ol class="mt-2 list-decimal space-y-1 pl-5">
					{#each item.usage.steps as step (step)}
						<li>{step}</li>
					{/each}
				</ol>
				{#if item.usage.caution}
					<p class="mt-2 text-ink print:text-red-700">
						<strong>Keep in mind:</strong> {item.usage.caution}
					</p>
				{/if}
			</div>
		{/if}
		{#each (item.supporting ?? []) as reason (reason)}
			<p class="text-ink print:text-emerald-800">✓ {reason}</p>
		{/each}
		{#each (item.limiting ?? []) as reason (reason)}
			<p class="text-ink print:text-red-700">✕ {reason}</p>
		{/each}
		{#if item.remediation}
			<p><strong>To get a better result:</strong> {item.remediation}</p>
		{/if}
		<p class="text-xs opacity-60 print:text-neutral-500 print:opacity-100">
			Based on research by {item.citation}
		</p>
	</div>
{/snippet}

<!-- Print-only Report Header -->
<div class="hidden border-b-2 border-neutral-800 pb-3 mb-4 print:block">
	<div class="flex items-baseline justify-between">
		<span class="text-xl font-bold tracking-tight text-neutral-900">
			KafeIn — Spent Coffee Grounds Reuse Report
		</span>
		<span class="font-mono text-xs text-neutral-600">Record {record.id}</span>
	</div>
	<p class="mt-1 text-xs text-neutral-600">
		Batch: {record.batch ?? '—'} · Evaluated: {record.start ?? '—'} · Printed: {new Date().toLocaleDateString()}
	</p>
</div>

<div class="print:hidden">
	<PageHeader pageTitle="Record {record.id}" description="A saved recommendation you can review, print or download">
		<div class="flex flex-wrap items-center gap-2">
			{#if results.length > 0}
				<BaseButton palette="mocha" onclick={downloadCsv}>Download CSV (spreadsheet)</BaseButton>
				<BaseButton palette="mocha" onclick={downloadJson}>Download JSON (data file)</BaseButton>
				<BaseButton palette="mocha" onclick={printOrSavePdf}>
					<span class="flex items-center gap-1.5">
						<PrinterIcon class="h-4 w-4" />
						Print / Save PDF
					</span>
				</BaseButton>
			{/if}
			<BaseButton palette="berry" onclick={deleteRecord} disabled={deleting}>
				{deleting ? 'Deleting…' : 'Delete record'}
			</BaseButton>
		</div>
	</PageHeader>
</div>

<div bind:this={reportRoot} class="print-report">
	{#if results.length === 0}
		<div class="mt-4 rounded-lg border border-line-strong bg-caramel/40 p-6 text-ink">
			<h2 class="text-xl font-semibold">No recommendation details saved</h2>
			<p class="mt-1 text-sm opacity-80">
				This record ({record.batch}, {record.start}) was created without recommendation data.
			</p>
		</div>
	{:else}
		<div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] print:grid-cols-[1fr_14rem]">
			<div class="print-card rounded-lg border border-line-strong bg-matcha/50 p-4">
				<h2 class="text-xl font-semibold">Best option for this batch</h2>
				<p class="mt-1">
					<u>{top?.title}</u> is a <strong>{top?.level}</strong> match at <strong>{top?.score}%</strong>.
				</p>
				{#if form.intendedApp && form.intendedApp !== 'Explore All Applications'}
					<p class="mt-1 text-sm opacity-80">
						The use you chose: {applicationLabel(form.intendedApp)}
					</p>
				{/if}
				{#if record.classification}
					<p class="mt-2 text-sm">
						<span
							class="rounded bg-black/20 px-2 py-0.5 font-semibold print:border print:border-neutral-400 print:bg-neutral-100"
						>
							Grounds type: {record.classification.label}
						</span>
						<span class="ml-2 text-xs opacity-70 print:opacity-100">
							{Math.round(record.classification.confidence * 100)}% sure · {classificationSourceLabel[
								record.classification.source
							] ?? record.classification.source}
						</span>
					</p>
				{/if}
				{#if record.note}
					<p class="mt-2 rounded bg-black/10 p-2 text-sm print:border print:border-neutral-300 print:bg-neutral-100">
						<strong>Note:</strong> {record.note}
					</p>
				{/if}
			</div>

			{#if record.imageUrl}
				<figure class="print-card overflow-hidden rounded-lg border border-line-strong">
					<img
						src={record.imageUrl}
						alt="SCG photo for {record.id}"
						class="h-full max-h-56 w-full object-cover"
					/>
					<figcaption class="bg-caramel/40 p-2 text-xs text-ink/80 print:bg-neutral-100 print:text-neutral-700">
						Photo attached to this record
					</figcaption>
				</figure>
			{/if}
		</div>

		<div class="print-card mt-4 space-y-6 rounded-lg border border-line-strong bg-caramel/40 p-6">
			<h2 class="border-b border-line-strong/30 pb-3 text-xl font-semibold text-ink print:border-neutral-300 print:text-neutral-900">
				Your batch details
			</h2>

			<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
				{@render field('Coffee type', String(form.coffeeBlend ?? '—'))}
				{@render field('What was already done', String(form.processingState ?? '—'))}
				{@render field('How wet it is', String(form.moistureCondition ?? '—'))}
				{@render field(
					'Brewing method and times',
					`${String(form.brewingMethod ?? '—')} (${String(form.brewingCycles ?? '—')})`
				)}
				{@render field('Ground size', String(form.groundSize ?? '—'))}
				{@render field(
					'Amount and storage',
					`${Number(form.scgAmount) > 0 ? `${form.scgAmount} g` : 'Not provided'} (${String(form.storageDuration ?? '—')})`
				)}
				{@render field('Drying', String(form.dryingCondition ?? '—'))}
				{@render field('Composting', String(form.compostingStatus ?? '—'))}
			</div>

			<div class="grid grid-cols-1 gap-6 border-t border-line-strong/30 pt-4 md:grid-cols-3 print:grid-cols-3 print:border-neutral-300">
				{@render checklist('Visible mold or debris', contaminationOptions, form.contamination ?? [], autoFor('contamination'))}
				{@render checklist('Materials mixed in', materialOptions, form.materials ?? [], autoFor('materials'))}
				{@render checklist('Equipment you have', equipmentOptions, form.equipment ?? [], autoFor('equipment'))}
			</div>
		</div>

		<div class="print-card mt-4 rounded-lg border border-line-strong bg-navy/50 p-4">
			<h2 class="text-xl font-semibold">Scores and practical guidance</h2>

			<div class="print-chart">
				<Plot marginLeft={180} x={{ domain: [0, 100] }}>
					<BarX data={chartData} x="value" y="label" />
				</Plot>
			</div>

			<div class="mt-4 space-y-3">
				{#each rankedResults as item, i (item.id)}
					<details
						class="print-card rounded-lg border border-line-strong/40 bg-black/10 p-3"
						open={i === 0}
					>
						<summary class="cursor-pointer font-semibold text-ink print:text-neutral-900">
							{item.title} — {item.score}% ({item.level})
						</summary>
						{@render resultDetails(item)}
					</details>
				{/each}
			</div>

			{#if infoResults.length > 0}
				<div class="mt-6 border-t border-line-strong/30 pt-4 print:border-neutral-300">
					<h3 class="text-lg font-semibold text-ink print:text-neutral-900">
						Other uses (for reference)
					</h3>
					<p class="mt-1 text-sm text-ink/70 print:text-neutral-600">
						These options are shown for reference only. They are not scored or ranked.
					</p>
					<div class="mt-3 space-y-3">
						{#each infoResults as item (item.id)}
							<details class="print-card rounded-lg border border-line-strong/40 bg-black/10 p-3">
								<summary class="cursor-pointer font-semibold text-ink print:text-neutral-900">
									{item.title}
								</summary>
								{@render resultDetails(item)}
							</details>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	@media print {
		@page {
			size: A4 portrait;
			margin: 12mm;
		}

		:global(body) {
			background: #ffffff !important;
			color: #111827 !important;
			-webkit-print-color-adjust: exact;
			print-color-adjust: exact;
		}

		/* Hide sidebar/navigation chrome in (app)/+layout.svelte */
		:global(nav),
		:global(aside),
		:global(header) {
			display: none !important;
		}

		:global(main) {
			margin: 0 !important;
			padding: 0 !important;
			width: 100% !important;
			max-width: 100% !important;
		}

		.print-card {
			background: #ffffff !important;
			color: #111827 !important;
			border-color: #d1d5db !important;
			break-inside: avoid;
		}

		.print-chart :global(svg) {
			color: #111827 !important;
		}

		.print-chart :global(text) {
			fill: #111827 !important;
		}
	}
</style>