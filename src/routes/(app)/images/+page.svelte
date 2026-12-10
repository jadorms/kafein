<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import SearchIcon from '@iconify-svelte/mdi/search';

	let { data } = $props();

	let searchQuery = $state('');
	let deleting = $state<string | null>(null);

	const filtered = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();
		if (!query) return data.images;

		return data.images.filter((image) => {
			const batch = image.recommendation?.batch ?? '';
			const note = image.recommendation?.note ?? '';
			const label = image.recommendation?.classification ?? '';
			return (
				image.id.toLowerCase().includes(query) ||
				batch.toLowerCase().includes(query) ||
				note.toLowerCase().includes(query) ||
				label.toLowerCase().includes(query)
			);
		});
	});

	const totalSize = $derived(
		`${(data.totals.bytes / (1024 * 1024)).toFixed(2)} MB across ${data.totals.count} photo${data.totals.count === 1 ? '' : 's'}`
	);

	function formatDate(value: string): string {
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
	}

	function formatSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	const classBadge: Record<string, string> = {
		'Wet SCG': 'bg-[#2f5670] text-cream',
		'Dry SCG': 'bg-[#34593f] text-cream',
		Mold: 'bg-[#6e2b25] text-cream'
	};

	async function deleteImage(id: string) {
		if (!confirm('Delete this photo? Any recommendation using it will keep its other details.')) {
			return;
		}

		deleting = id;
		try {
			const response = await fetch(`/api/images/${encodeURIComponent(id)}`, {
				method: 'DELETE'
			});

			if (!response.ok) throw new Error('The image could not be deleted.');

			await invalidateAll();
		} catch (error) {
			console.error(error);
			alert('The image could not be deleted. Please try again.');
		} finally {
			deleting = null;
		}
	}
</script>

<PageHeader
	pageTitle="Image Library"
	description="Every SCG photo saved with your recommendations"
/>

<section class="mt-8 px-12 pb-12">
	<div class="flex flex-wrap items-end justify-between gap-4 rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
		<div class="min-w-64 flex-1">
			<label class="mb-1 block text-sm font-medium text-cream/70" for="imageSearch">
				Search photos
			</label>
			<div class="relative">
				<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
					<SearchIcon class="h-5 text-cream/60" />
				</div>
				<input
					id="imageSearch"
					type="text"
					bind:value={searchQuery}
					placeholder="Search by batch, note, or classification"
					class="block w-full rounded-md border border-[#6e4833] bg-[#362016] py-2 pr-3 pl-10 text-sm text-cream placeholder-cream/40 focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
				/>
			</div>
		</div>
		<p class="text-sm text-cream/60">{totalSize}</p>
	</div>

	{#if data.images.length === 0}
		<div class="mt-6 rounded-xl border-2 border-dashed border-[#6e4833] p-10 text-center text-cream/70">
			<p class="text-lg">No photos saved yet.</p>
			<p class="mt-1 text-sm">
				Photos you attach when creating a recommendation appear here.
				<a class="underline hover:text-caramel" href={resolve('/(app)/recommend')}>Create one now</a>.
			</p>
		</div>
	{:else if filtered.length === 0}
		<div class="mt-6 rounded-xl border-2 border-dashed border-[#6e4833] p-10 text-center text-cream/70">
			No photos match “{searchQuery}”.
		</div>
	{:else}
		<div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
			{#each filtered as image (image.id)}
				<article class="flex flex-col overflow-hidden rounded-xl border-2 border-[#6e4833] bg-[#4a2e20]">
					<a
						class="block aspect-4/3 overflow-hidden bg-[#362016]"
						href={image.recommendation
							? resolve('/(app)/history/[id]', { id: image.recommendation.id })
							: image.url}
						target={image.recommendation ? undefined : '_blank'}
						rel={image.recommendation ? undefined : 'noopener'}
					>
						<img
							src={image.url}
							alt={image.recommendation?.note ?? 'Saved SCG photo'}
							loading="lazy"
							class="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
						/>
					</a>

					<div class="flex flex-1 flex-col gap-2 p-4">
						<div class="flex items-start justify-between gap-2">
							{#if image.recommendation?.classification}
								<span
									class="rounded px-2 py-0.5 text-xs font-bold {classBadge[
										image.recommendation.classification
									] ?? 'bg-[#6e4833] text-cream'}"
								>
									{image.recommendation.classification}
								</span>
							{:else}
								<span class="rounded bg-[#6e4833] px-2 py-0.5 text-xs text-cream/70">
									Unclassified
								</span>
							{/if}
							<span class="text-xs text-cream/50">{formatSize(image.sizeBytes)}</span>
						</div>

						{#if image.recommendation}
							<a
								class="truncate text-sm font-semibold text-cream hover:text-caramel"
								href={resolve('/(app)/history/[id]', { id: image.recommendation.id })}
							>
								{image.recommendation.note || image.recommendation.batch}
							</a>
						{:else}
							<p class="text-sm text-cream/50 italic">Not linked to a recommendation</p>
						{/if}

						<p class="mt-auto text-xs text-cream/50">{formatDate(image.createdAt)}</p>

						<div class="flex justify-end">
							<BaseButton
								palette="berry"
								disabled={deleting === image.id}
								onclick={() => deleteImage(image.id)}
							>
								{deleting === image.id ? 'Deleting…' : 'Delete'}
							</BaseButton>
						</div>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</section>
