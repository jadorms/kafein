<script lang="ts">
	import { enhance } from '$app/forms';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import BasicButton from '$lib/components/inputs/BasicButton.svelte';

	import SearchIcon from '@iconify-svelte/mdi/search';
	import DownloadIcon from '@iconify-svelte/mdi/download';
	import ImageMultipleIcon from '@iconify-svelte/mdi/image-multiple';
	import CheckDecagramIcon from '@iconify-svelte/mdi/check-decagram';
	import AlertCircleIcon from '@iconify-svelte/mdi/alert-circle-outline';
	import LightbulbIcon from '@iconify-svelte/mdi/lightbulb-on-outline';

	let { data, form } = $props();

	type ActionData = {
		intent?: string;
		error?: string;
		success?: string;
		filename?: string;
		mimeType?: string;
		content?: string;
	} | null;

	const actionData = $derived(form as ActionData);

	const LABELS = ['Wet SCG', 'Dry SCG', 'Mold'];
	const SPLITS = [
		{ value: 'train', label: 'Train' },
		{ value: 'validation', label: 'Validation' },
		{ value: 'test', label: 'Test' }
	];

	const classBadge: Record<string, string> = {
		'Wet SCG': 'bg-[#2f5670] text-cream',
		'Dry SCG': 'bg-[#34593f] text-cream',
		Mold: 'bg-[#6e2b25] text-cream'
	};

	let searchQuery = $state('');
	let labelFilter = $state('all');
	let splitFilter = $state('all');
	let labeledOnlyExport = $state(true);

	const filtered = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();

		return data.items.filter((item) => {
			if (labelFilter === 'unlabeled' && item.label) return false;
			if (LABELS.includes(labelFilter) && item.label !== labelFilter) return false;

			if (splitFilter === 'unassigned' && item.split) return false;
			if (splitFilter !== 'all' && splitFilter !== 'unassigned' && item.split !== splitFilter) {
				return false;
			}

			if (!query) return true;
			return (
				item.id.toLowerCase().includes(query) ||
				(item.label ?? '').toLowerCase().includes(query) ||
				(item.suggestion?.label ?? '').toLowerCase().includes(query)
			);
		});
	});

	function formatBytes(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	function formatDate(value: string): string {
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
	}

	function defaultLabel(item: (typeof data.items)[number]): string {
		return item.label ?? item.suggestion?.label ?? '';
	}

	function triggerDownload(content: string, filename: string, mimeType: string) {
		const blob = new Blob([content], { type: mimeType });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = filename;
		document.body.appendChild(link);
		link.click();
		link.remove();
		URL.revokeObjectURL(url);
	}
</script>

<PageHeader
	pageTitle="Dataset Management"
	description="Curate SCG photos and export a training manifest"
/>

<div class="mt-8 space-y-6">
	<!-- Overview -->
	<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-4">
			<ImageMultipleIcon class="h-6 text-caramel" />
			<p class="mt-3 text-3xl font-semibold text-cream">{data.totals.images}</p>
			<p class="text-xs tracking-wide text-cream/60 uppercase">Images</p>
		</div>
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-4">
			<CheckDecagramIcon class="h-6 text-caramel" />
			<p class="mt-3 text-3xl font-semibold text-cream">{data.totals.labeled}</p>
			<p class="text-xs tracking-wide text-cream/60 uppercase">Labeled</p>
		</div>
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-4">
			<AlertCircleIcon class="h-6 text-caramel" />
			<p class="mt-3 text-3xl font-semibold text-cream">{data.totals.unlabeled}</p>
			<p class="text-xs tracking-wide text-cream/60 uppercase">Unlabeled</p>
		</div>
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-4">
			<LightbulbIcon class="h-6 text-caramel" />
			<p class="mt-3 text-3xl font-semibold text-cream">{data.totals.withSuggestion}</p>
			<p class="text-xs tracking-wide text-cream/60 uppercase">Suggestions ready</p>
		</div>
	</div>

	<!-- Class balance + export -->
	<div class="grid grid-cols-1 gap-6 xl:grid-cols-3">
		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5 xl:col-span-2">
			<h2 class="text-xl font-semibold text-caramel">Class balance</h2>
			<p class="mt-1 text-sm text-cream/70">
				Labels use the same SCG classes as recommendations. Aim for a similar number of images in
				each class before training.
			</p>
			<div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
				{#each LABELS as label (label)}
					<div class="rounded-lg border border-[#6e4833] bg-[#362016]/70 p-4">
						<span class="rounded px-2 py-0.5 text-xs font-bold {classBadge[label]}">{label}</span>
						<p class="mt-3 text-2xl font-semibold text-cream">{data.totals.byLabel[label] ?? 0}</p>
						<p class="text-xs text-cream/50">labeled images</p>
					</div>
				{/each}
			</div>
		</div>

		<div class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5">
			<div class="flex items-center gap-2">
				<DownloadIcon class="h-6 text-caramel" />
				<h2 class="text-xl font-semibold text-caramel">Export manifest</h2>
			</div>
			<p class="mt-1 text-sm text-cream/70">
				Download image IDs, files, labels, and splits for training scripts or Roboflow import.
			</p>

			{#if actionData?.intent === 'export' && actionData?.error}
				<p
					class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream"
					role="alert"
				>
					{actionData.error}
				</p>
			{/if}
			{#if actionData?.intent === 'export' && actionData?.success}
				<p
					class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream"
					role="status"
				>
					{actionData.success}
				</p>
			{/if}

			<label class="mt-4 flex items-center gap-2 text-sm text-cream/80">
				<input
					type="checkbox"
					bind:checked={labeledOnlyExport}
					class="h-4 w-4 rounded border-[#6e4833] bg-[#362016] accent-[#d4a373]"
				/>
				Labeled images only
			</label>

			<div class="mt-4 flex flex-wrap gap-3">
				{#each [{ format: 'csv', label: 'CSV' }, { format: 'json', label: 'JSON' }] as option (option.format)}
					<form
						method="POST"
						action="?/exportManifest"
						use:enhance={() => {
							return async ({ result, update }) => {
								await update();
								const payload = result.type === 'success' ? (result.data as ActionData) : null;
								if (payload?.content && payload?.filename) {
									triggerDownload(
										payload.content,
										payload.filename,
										payload.mimeType ?? 'text/csv;charset=utf-8'
									);
								}
							};
						}}
					>
						<input type="hidden" name="format" value={option.format} />
						<input type="hidden" name="labeledOnly" value={labeledOnlyExport ? 'true' : 'false'} />
						<BasicButton type="submit" variant="secondary">{option.label}</BasicButton>
					</form>
				{/each}
			</div>
		</div>
	</div>

	<!-- Filters -->
	<div
		class="flex flex-wrap items-end gap-4 rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5"
	>
		<div class="min-w-64 flex-1">
			<label class="mb-1 block text-sm font-medium text-cream/70" for="datasetSearch">
				Search images
			</label>
			<div class="relative">
				<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
					<SearchIcon class="h-5 text-cream/60" />
				</div>
				<input
					id="datasetSearch"
					type="text"
					bind:value={searchQuery}
					placeholder="Search by ID, label, or suggestion"
					class="block w-full rounded-md border border-[#6e4833] bg-[#362016] py-2 pr-3 pl-10 text-sm text-cream placeholder-cream/40 focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
				/>
			</div>
		</div>

		<div>
			<label class="mb-1 block text-sm font-medium text-cream/70" for="labelFilter">Label</label>
			<select
				id="labelFilter"
				bind:value={labelFilter}
				class="rounded-md border border-[#6e4833] bg-[#362016] px-3 py-2 text-sm text-cream focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			>
				<option value="all">All labels</option>
				{#each LABELS as label (label)}
					<option value={label}>{label}</option>
				{/each}
				<option value="unlabeled">Unlabeled</option>
			</select>
		</div>

		<div>
			<label class="mb-1 block text-sm font-medium text-cream/70" for="splitFilter">Split</label>
			<select
				id="splitFilter"
				bind:value={splitFilter}
				class="rounded-md border border-[#6e4833] bg-[#362016] px-3 py-2 text-sm text-cream focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
			>
				<option value="all">All splits</option>
				{#each SPLITS as split (split.value)}
					<option value={split.value}>{split.label}</option>
				{/each}
				<option value="unassigned">Unassigned</option>
			</select>
		</div>

		<p class="ml-auto text-sm text-cream/60">
			{filtered.length} of {data.items.length} image{data.items.length === 1 ? '' : 's'}
		</p>
	</div>

	{#if actionData?.intent === 'setMeta' && actionData?.error}
		<p
			class="rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream"
			role="alert"
		>
			{actionData.error}
		</p>
	{/if}
	{#if actionData?.intent === 'setMeta' && actionData?.success}
		<p
			class="rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream"
			role="status"
		>
			{actionData.success}
		</p>
	{/if}

	<!-- Image grid -->
	{#if data.items.length === 0}
		<div class="rounded-xl border-2 border-dashed border-[#6e4833] p-10 text-center text-cream/70">
			<p class="text-lg">No images to curate yet.</p>
			<p class="mt-1 text-sm">Photos saved with recommendations will appear here.</p>
		</div>
	{:else if filtered.length === 0}
		<div class="rounded-xl border-2 border-dashed border-[#6e4833] p-10 text-center text-cream/70">
			No images match the current filters.
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
			{#each filtered as image (image.id)}
				<article class="flex flex-col overflow-hidden rounded-xl border-2 border-[#6e4833] bg-[#4a2e20]">
					<a
						class="block aspect-4/3 overflow-hidden bg-[#362016]"
						href={image.url}
						target="_blank"
						rel="noopener"
					>
						<img
							src={image.url}
							alt={image.label ?? 'SCG dataset image'}
							loading="lazy"
							class="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
						/>
					</a>

					<div class="flex flex-1 flex-col gap-3 p-4">
						<div class="flex items-start justify-between gap-2">
							{#if image.label}
								<span class="rounded px-2 py-0.5 text-xs font-bold {classBadge[image.label]}">
									{image.label}
								</span>
							{:else}
								<span class="rounded bg-[#6e4833] px-2 py-0.5 text-xs text-cream/70">
									Unlabeled
								</span>
							{/if}
							<span class="text-xs text-cream/50">{formatBytes(image.sizeBytes)}</span>
						</div>

						{#if image.suggestion}
							<p class="flex items-center gap-1.5 text-xs text-cream/60">
								<LightbulbIcon class="h-3.5 shrink-0 text-caramel" />
								Suggested: {image.suggestion.label}{#if image.suggestion.confidence != null}
									({Math.round(image.suggestion.confidence * 100)}%){/if}
							</p>
						{/if}

						<form method="POST" action="?/setMeta" class="flex flex-col gap-2" use:enhance>
							<input type="hidden" name="imageId" value={image.id} />

							<label class="text-xs font-medium text-cream/70">
								Label
								<select
									name="label"
									class="mt-1 w-full rounded-md border border-[#6e4833] bg-[#362016] px-2 py-1.5 text-sm text-cream focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
								>
									<option value="" selected={!image.label}>Unlabeled</option>
									{#each LABELS as label (label)}
										<option value={label} selected={defaultLabel(image) === label}>{label}</option>
									{/each}
								</select>
							</label>

							<label class="text-xs font-medium text-cream/70">
								Split
								<select
									name="split"
									class="mt-1 w-full rounded-md border border-[#6e4833] bg-[#362016] px-2 py-1.5 text-sm text-cream focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
								>
									<option value="" selected={!image.split}>Unassigned</option>
									{#each SPLITS as split (split.value)}
										<option value={split.value} selected={image.split === split.value}>
											{split.label}
										</option>
									{/each}
								</select>
							</label>

							<div class="mt-1 flex items-center justify-between gap-2">
								<p class="text-[0.7rem] text-cream/40">{formatDate(image.createdAt)}</p>
								<BasicButton type="submit" variant="secondary">Save</BasicButton>
							</div>
						</form>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</div>
