<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import SearchIcon from '@iconify-svelte/mdi/search';

	let { data } = $props();

	type SortMode = 'newest' | 'oldest' | 'score';

	let searchQuery = $state('');
	let dateFrom = $state('');
	let dateTo = $state('');
	let sortMode = $state<SortMode>('newest');
	let page = $state(1);
	let deleting = $state<string | null>(null);

	const PAGE_SIZE = 10;

	const classBadge: Record<string, string> = {
		'Wet SCG': 'bg-[#2f5670] text-cream',
		'Dry SCG': 'bg-[#34593f] text-cream',
		Mold: 'bg-[#6e2b25] text-cream'
	};

	const filteredReports = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();

		const filtered = data.records.filter((record) => {
			const createdAt = record.createdAt ?? '';
			const createdDay = createdAt.slice(0, 10);

			if (dateFrom && createdDay < dateFrom) return false;
			if (dateTo && createdDay > dateTo) return false;

			if (!query) return true;

			const classification = record.classification?.label ?? '';

			return (
				record.id.toLowerCase().includes(query) ||
				record.batch.toLowerCase().includes(query) ||
				(record.note ?? '').toLowerCase().includes(query) ||
				classification.toLowerCase().includes(query)
			);
		});

		return [...filtered].sort((a, b) => {
			if (sortMode === 'oldest') {
				return (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
			}

			if (sortMode === 'score') {
				return (b.top?.score ?? -1) - (a.top?.score ?? -1);
			}

			return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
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
		sortMode;
		page = 1;
	});

	function clearFilters() {
		searchQuery = '';
		dateFrom = '';
		dateTo = '';
		sortMode = 'newest';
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
<PageHeader pageTitle="History" description="Browse, filter, and search previous recommendations"></PageHeader>

<!-- Filter Controls -->
<div class="mx-auto mt-8 rounded-lg border-2 border-almond">
	<div class="flex flex-wrap items-end gap-4 rounded-t-lg bg-mocha p-5">
		<div class="min-w-50 flex-1">
			<label class="text-textMuted mb-1 block text-sm font-medium" for="search"
				>Search Recommendations</label
			>
			<div class="relative">
				<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
					<SearchIcon class="h-6 text-hazelnut" />
				</div>
				<!-- Svelte Data Binding for Search -->
				<input
					id="search"
					type="text"
					bind:value={searchQuery}
					placeholder="Search notes, ID, or classification"
					class="block w-full rounded-md border border-espresso bg-cream py-2 pr-3 pl-10 leading-5 text-ground placeholder-mocha transition-colors focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none sm:text-sm"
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
				class="block rounded-md border border-espresso bg-cream px-3 py-2 text-sm text-ground focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			/>
		</div>

		<div>
			<label class="text-textMuted mb-1 block text-sm font-medium" for="dateTo">To</label>
			<input
				id="dateTo"
				type="date"
				bind:value={dateTo}
				min={dateFrom || undefined}
				class="block rounded-md border border-espresso bg-cream px-3 py-2 text-sm text-ground focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			/>
		</div>

		<div>
			<label class="text-textMuted mb-1 block text-sm font-medium" for="sort">Sort by</label>
			<select
				id="sort"
				bind:value={sortMode}
				class="block rounded-md border border-espresso bg-cream px-3 py-2 text-sm text-ground focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			>
				<option value="newest">Newest first</option>
				<option value="oldest">Oldest first</option>
				<option value="score">Highest score</option>
			</select>
		</div>

		<button
			type="button"
			class="rounded-md border border-almond px-3 py-2 text-sm font-medium text-almond hover:bg-almond/20"
			onclick={clearFilters}
		>
			Clear
		</button>
	</div>

	<!-- Interactive Table -->
	<div class="overflow-hidden rounded-b-lg">
		<table class="min-w-full">
			<thead class="bg-hazelnut text-almond">
				<tr>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase"
						>ID</th
					>
					<th scope="col" class=" px-6 py-4 text-left text-xs font-medium tracking-wider uppercase"
						>SCG Batch</th
					>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase"
						>Note</th
					>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase"
						>Classification</th
					>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase"
						>Created At</th
					>
					<th scope="col" class="px-6 py-4 text-left text-xs font-medium tracking-wider uppercase"
						>Action</th
					>
				</tr>
			</thead>
			<tbody class="divide-y divide-almond/25">
				{#each pagedReports as recommendation (recommendation.id)}
					<tr
						class="group cursor-pointer text-milk transition-colors hover:bg-almond/25"
						onclick={() => goto(resolve('/(app)/history/[id]', { id: recommendation.id }))}
					>
						<td class="px-6 py-4 text-sm font-medium whitespace-nowrap">
							{recommendation.id}
						</td>
						<td class=" px-6 py-4 text-sm whitespace-nowrap">{recommendation.batch}</td>
						<td
							class={[' px-6 py-4 text-sm whitespace-nowrap', recommendation.note || 'opacity-50']}
							>{recommendation.note ?? 'No Note'}</td
						>
						<td class="px-6 py-4 text-sm whitespace-nowrap">
							{#if recommendation.classification}
								<span
									class="rounded px-2 py-0.5 text-xs font-bold {classBadge[
										recommendation.classification.label
									] ?? 'bg-[#6e4833] text-cream'}"
								>
									{recommendation.classification.label}
								</span>
								<span class="ml-1 text-xs opacity-60">
									{Math.round(recommendation.classification.confidence * 100)}%
								</span>
							{:else}
								<span class="text-xs opacity-50">—</span>
							{/if}
						</td>
						<td class="px-6 py-4 text-sm whitespace-nowrap text-cream">{recommendation.start}</td>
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
						<td colspan="6" class="px-6 py-8 text-center text-almond italic">
							No records match your filters.
						</td>
					</tr>
				{/if}
			</tbody>
		</table>
	</div>

	{#if filteredReports.length > 0}
		<div class="flex flex-wrap items-center justify-between gap-3 rounded-b-lg bg-mocha px-5 py-3 text-sm text-almond">
			<p>
				Showing {filteredReports.length === 0
					? 0
					: (safePage - 1) * PAGE_SIZE + 1}–{Math.min(
					safePage * PAGE_SIZE,
					filteredReports.length
				)} of {filteredReports.length} record{filteredReports.length === 1 ? '' : 's'}
			</p>
			<div class="flex items-center gap-2">
				<button
					type="button"
					class="rounded border border-almond px-3 py-1 hover:bg-almond/20 disabled:opacity-40"
					disabled={safePage <= 1}
					onclick={() => (page = safePage - 1)}
				>
					Previous
				</button>
				<span>Page {safePage} of {totalPages}</span>
				<button
					type="button"
					class="rounded border border-almond px-3 py-1 hover:bg-almond/20 disabled:opacity-40"
					disabled={safePage >= totalPages}
					onclick={() => (page = safePage + 1)}
				>
					Next
				</button>
			</div>
		</div>
	{/if}
</div>
