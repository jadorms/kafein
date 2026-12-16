<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import SearchIcon from '@iconify-svelte/mdi/search';

	type SortColumn = 'id' | 'batch' | 'createdAt' | 'score';
	type SortDirection = 'asc' | 'desc';

	let { data } = $props();

	let searchQuery = $state('');
	let dateFrom = $state('');
	let dateTo = $state('');
	let sortColumn = $state<SortColumn>('createdAt');
	let sortDirection = $state<SortDirection>('desc');
	let page = $state(1);
	let deleting = $state<string | null>(null);

	const PAGE_SIZE = 10;

	const classBadge: Record<string, string> = {
		'Wet SCG': 'bg-wet text-ink',
		'Dry SCG': 'bg-success text-ink',
		Mold: 'bg-danger text-ink'
	};

	function toggleSort(column: SortColumn) {
		if (sortColumn === column) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortColumn = column;
			sortDirection = column === 'createdAt' || column === 'score' ? 'desc' : 'asc';
		}
	}

	function getTimestamp(record: (typeof data.records)[number]): number {
		const raw = record.createdAt ?? record.start;
		if (!raw) return 0;
		const time = new Date(raw).getTime();
		return Number.isNaN(time) ? 0 : time;
	}

	const filteredReports = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();

		const matching = data.records.filter((record) => {
			const createdDay = (record.createdAt ?? '').slice(0, 10);
			if (dateFrom && createdDay < dateFrom) return false;
			if (dateTo && createdDay > dateTo) return false;

			if (!query) return true;

			return (
				record.id.toLowerCase().includes(query) ||
				record.batch.toLowerCase().includes(query) ||
				(record.note ?? '').toLowerCase().includes(query) ||
				(record.classification?.label ?? '').toLowerCase().includes(query)
			);
		});

		const dir = sortDirection === 'asc' ? 1 : -1;

		return [...matching].sort((a, b) => {
			switch (sortColumn) {
				case 'id':
					return a.id.localeCompare(b.id, undefined, { numeric: true }) * dir;
				case 'batch':
					return a.batch.localeCompare(b.batch, undefined, { numeric: true }) * dir;
				case 'score':
					return ((a.top?.score ?? -1) - (b.top?.score ?? -1)) * dir;
				case 'createdAt':
				default:
					return (getTimestamp(a) - getTimestamp(b)) * dir;
			}
		});
	});

	const totalPages = $derived(Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE)));
	const safePage = $derived(Math.min(page, totalPages));
	const pagedReports = $derived(
		filteredReports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
	);

	$effect(() => {
		// Reset to the first page whenever a filter changes.
		searchQuery;
		dateFrom;
		dateTo;
		page = 1;
	});

	function resetFilters() {
		searchQuery = '';
		dateFrom = '';
		dateTo = '';
	}

	async function deleteRecord(id: string, event: MouseEvent) {
		event.stopPropagation();
		if (!confirm('Do you want to delete this recommendation?')) return;

		deleting = id;
		try {
			const response = await fetch(`/api/recommendations/${encodeURIComponent(id)}`, {
				method: 'DELETE'
			});

			if (!response.ok) throw new Error('The recommendation could not be deleted.');

			await invalidateAll();
		} catch (error) {
			console.error(error);
			alert('The recommendation could not be deleted. Please try again.');
		} finally {
			deleting = null;
		}
	}
</script>

<!-- Page Content -->
<PageHeader
	pageTitle="History"
	description="Browse, search and filter your saved recommendations"
/>

<!-- Filter Controls -->
<div class="mx-auto mt-8 rounded-lg border border-line-strong">
	<div class="flex flex-wrap items-end gap-4 rounded-t-lg bg-mocha p-5">
		<div class="min-w-50 flex-1">
			<label class="text-textMuted mb-1 block text-sm font-medium" for="search"
				>Search saved recommendations</label
			>
			<div class="relative">
				<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
					<SearchIcon class="h-6 text-ink" />
				</div>
				<!-- Svelte Data Binding for Search -->
				<input
					id="search"
					type="text"
					bind:value={searchQuery}
					placeholder="Search by note, record number or grounds type"
					class="block w-full rounded-md border border-line-strong bg-surface-sunken py-2 pr-3 pl-10 leading-5 text-ink placeholder-ink-faint transition-colors focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none sm:text-sm"
				/>
			</div>
		</div>

		<div>
			<label class="text-textMuted mb-1 block text-sm font-medium" for="dateFrom">From</label>
			<input
				id="dateFrom"
				type="date"
				bind:value={dateFrom}
				max={dateTo || undefined}
				class="block rounded-md border border-line-strong bg-surface-sunken px-3 py-2 text-sm text-ink focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			/>
		</div>

		<div>
			<label class="text-textMuted mb-1 block text-sm font-medium" for="dateTo">To</label>
			<input
				id="dateTo"
				type="date"
				bind:value={dateTo}
				min={dateFrom || undefined}
				class="block rounded-md border border-line-strong bg-surface-sunken px-3 py-2 text-sm text-ink focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			/>
		</div>

		<button
			type="button"
			class="rounded-md border border-line-strong px-3 py-2 text-sm font-medium text-ink-soft hover:bg-ground/20"
			onclick={resetFilters}
		>
			Clear
		</button>
	</div>

	<!-- Interactive Table -->
	<div class="overflow-hidden rounded-b-lg">
		<table class="min-w-full">
			<thead class="bg-hazelnut text-ink-soft">
				<tr>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						<button
							type="button"
							onclick={() => toggleSort('id')}
							class="inline-flex cursor-pointer items-center gap-1.5 font-medium tracking-wider uppercase hover:text-ink"
						>
							<span>Record</span>
							<span class="font-mono text-[11px]">
								{sortColumn === 'id' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}
							</span>
						</button>
					</th>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						<button
							type="button"
							onclick={() => toggleSort('batch')}
							class="inline-flex cursor-pointer items-center gap-1.5 font-medium tracking-wider uppercase hover:text-ink"
						>
							<span>Batch</span>
							<span class="font-mono text-[11px]">
								{sortColumn === 'batch' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}
							</span>
						</button>
					</th>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						Note
					</th>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						Grounds type
					</th>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						<button
							type="button"
							onclick={() => toggleSort('score')}
							class="inline-flex cursor-pointer items-center gap-1.5 font-medium tracking-wider uppercase hover:text-ink"
						>
							<span>Best score</span>
							<span class="font-mono text-[11px]">
								{sortColumn === 'score' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}
							</span>
						</button>
					</th>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						<button
							type="button"
							onclick={() => toggleSort('createdAt')}
							class="inline-flex cursor-pointer items-center gap-1.5 font-medium tracking-wider uppercase hover:text-ink"
						>
							<span>Date</span>
							<span class="font-mono text-[11px]">
								{sortColumn === 'createdAt' ? (sortDirection === 'asc' ? '▲' : '▼') : '⇅'}
							</span>
						</button>
					</th>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase">
						Action
					</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-line-soft/25">
				{#each pagedReports as recommendation (recommendation.id)}
					<tr
						class="group cursor-pointer text-ink transition-colors hover:bg-ground/25"
						onclick={() => goto(resolve('/(app)/history/[id]', { id: recommendation.id }))}
					>
						<td class="px-6 py-4 text-sm font-medium whitespace-nowrap">
							{recommendation.id}
						</td>
						<td class="px-6 py-4 text-sm whitespace-nowrap">{recommendation.batch}</td>
						<td
							class={['px-6 py-4 text-sm whitespace-nowrap', recommendation.note || 'opacity-50']}
							>{recommendation.note ?? 'No note'}</td
						>
						<td class="px-6 py-4 text-sm whitespace-nowrap">
							{#if recommendation.classification}
								<span
									class="rounded px-2 py-0.5 text-xs font-bold {classBadge[
										recommendation.classification.label
									] ?? 'bg-line text-ink'}"
								>
									{recommendation.classification.label}
								</span>
								<span class="ml-1 text-xs opacity-60">
									{Math.round(recommendation.classification.confidence * 100)}% sure
								</span>
							{:else}
								<span class="text-xs opacity-50">—</span>
							{/if}
						</td>
						<td class="px-6 py-4 text-sm whitespace-nowrap">
							{#if recommendation.top}
								{recommendation.top.score}% <span class="opacity-60">{recommendation.top.level}</span>
							{:else}
								<span class="opacity-50">—</span>
							{/if}
						</td>
						<td class="px-6 py-4 text-sm whitespace-nowrap text-ink">{recommendation.start}</td>
						<td class="px-6 py-4 text-sm font-medium whitespace-nowrap">
							<BaseButton
								palette="berry"
								disabled={deleting === recommendation.id}
								onclick={(event) => deleteRecord(recommendation.id, event)}
							>
								{deleting === recommendation.id ? 'Deleting…' : 'Delete'}
							</BaseButton>
						</td>
					</tr>
				{/each}
				{#if filteredReports.length === 0}
					<tr>
						<td colspan="7" class="px-6 py-8 text-center text-ink-soft italic">
							No records match your filters.
						</td>
					</tr>
				{/if}
			</tbody>
		</table>
	</div>

	{#if filteredReports.length > 0}
		<div class="flex flex-wrap items-center justify-between gap-3 rounded-b-lg bg-mocha px-5 py-3 text-sm text-ink-soft">
			<p>
				Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(
					safePage * PAGE_SIZE,
					filteredReports.length
				)} of {filteredReports.length} record{filteredReports.length === 1 ? '' : 's'}
			</p>
			<div class="flex items-center gap-2">
				<button
					type="button"
					class="rounded border border-line-strong px-3 py-1 hover:bg-ground/20 disabled:opacity-40"
					disabled={safePage <= 1}
					onclick={() => (page = safePage - 1)}
				>
					Previous
				</button>
				<span>Page {safePage} of {totalPages}</span>
				<button
					type="button"
					class="rounded border border-line-strong px-3 py-1 hover:bg-ground/20 disabled:opacity-40"
					disabled={safePage >= totalPages}
					onclick={() => (page = safePage + 1)}
				>
					Next
				</button>
			</div>
		</div>
	{/if}
</div>
