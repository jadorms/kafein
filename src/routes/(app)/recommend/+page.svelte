<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onDestroy } from 'svelte';
	import { fileToThumbnail } from '$lib/components/layout/photoThumbnail';
	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import InputField from '$lib/components/inputs/FormInput.svelte';
	import BasicButton from '$lib/components/inputs/BasicButton.svelte';

	let { form: actionData } = $props();

	let evaluating = $state(false);
	let saving = $state(false);
	let saved = $state(false);
	let saveError = $state('');
	let note = $state('');
	let showLeaveModal = $state(false);
	let pendingUrl: URL | null = null;
	let leaving = false;

	type Group = 'contamination' | 'materials' | 'equipment';
	type SuitabilityLevel = 'High' | 'Moderate' | 'Low';

	interface PathwayResult {
		id: string;
		title: string;
		score: number;
		level: SuitabilityLevel;
		ruleId?: string;
		matchedConditions?: string[];
		predictionLabel?: string;
		predictionValue?: string;
		recipe?: string;
		supporting?: string[];
		limiting?: string[];
		remediation?: string;
		citation?: string;
		isInfo?: boolean;
	}

	type ClassificationLabel = 'Wet SCG' | 'Dry SCG' | 'Mold';
	type ClassificationSource = 'photo-model' | 'form-estimate' | 'combined';

	interface Classification {
		label: ClassificationLabel;
		confidence: number;
		source: ClassificationSource;
		reasons?: string[];
	}

	const classificationBadge: Record<ClassificationLabel, string> = {
		'Wet SCG': 'bg-[#2f5670] text-cream',
		'Dry SCG': 'bg-[#34593f] text-cream',
		Mold: 'bg-[#6e2b25] text-cream'
	};

	const classificationSourceLabel: Record<ClassificationSource, string> = {
		'photo-model': 'Photo model',
		'form-estimate': 'Estimated from details',
		combined: 'Photo + details'
	};

	const NO_CONTAMINATION = 'No Contamination';

	const intendedApplications = [
		'Explore All Applications',
		'Compost & Soil Amendment',
		'Adsorbent Applications',
		'Gardening'
	];

	const coffeeBlends = ['Arabica', 'Robusta', 'Mixed', 'Unknown'];
	const brewingCycles = ['1 Time', '2 Times', '3 Times', 'More than 4 times'];
	const brewingMethods = ['Espresso', 'Drip', 'French Press', 'Pour Over', 'Not Indicated'];
	const groundSizes = ['Fine', 'Medium', 'Coarse', 'Unsure'];
	const moistureConditions = ['Wet', 'Damp', 'Slightly Moist', 'Dry'];
	const storageDurations = [
		'Freshly Collected',
		'Stored for a Few Hours',
		'Stored for 1-2 Days',
		'Stored for longer'
	];
	const processingStates = ['Raw', 'Dried', 'Composted', 'Thermally Processed'];
	const dryingConditions = ['Not Dried', 'Air-Dried', 'Oven-Dried'];
	const compostingStatuses = [
		'Not Composted',
		'Currently Composting',
		'Composting',
		'Fully Composted'
	];

	const contaminationOptions = [NO_CONTAMINATION, 'Mold', 'Foreign Materials', 'Unsure'];
	const materialOptions = ['Soil', 'Peat Moss', 'Manure', 'Paper Pulp', 'Sawdust'];
	const equipmentOptions = ['Oven', 'Grinder', 'Blender'];

	const defaults = () => ({
		intendedApp: intendedApplications[0],
		coffeeBlend: coffeeBlends[0],
		brewingCycles: brewingCycles[0],
		brewingMethod: brewingMethods[0],
		groundSize: groundSizes[0],
		moistureCondition: moistureConditions[0],
		scgAmount: '' as string | number,
		storageDuration: storageDurations[0],
		processingState: processingStates[0],
		dryingCondition: dryingConditions[0],
		compostingStatus: compostingStatuses[0],
		contamination: [] as string[],
		materials: [] as string[],
		equipment: [] as string[]
	});

	let form = $state(defaults());
	let results = $state<PathwayResult[] | null>(null);
	let classification = $state<Classification | null>(null);

	// Photo upload
	const MAX_PHOTO_MB = 10;
	type PhotoStatus = 'pending' | 'added' | 'skipped';

	let photoStatus = $state<PhotoStatus>('pending');
	let photoFile = $state<File | null>(null);
	let previewUrl = $state<string | null>(null);
	let photoDataUrl = $state<string | null>(null);
	let photoError = $state('');
	let cameraInput: HTMLInputElement | undefined = $state();
	let uploadInput: HTMLInputElement | undefined = $state();

	let formVisible = $derived(photoStatus !== 'pending');
	// 1 = photo, 2 = details, 3 = recommendations
	let currentStep = $derived(results ? 3 : formVisible ? 2 : 1);

	function setPreview(file: File | null) {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = file ? URL.createObjectURL(file) : null;
	}

	async function handleFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			photoError = 'Please choose an image file (JPG or PNG).';
			return;
		}
		if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
			photoError = `That photo is larger than ${MAX_PHOTO_MB} MB. Please use a smaller one.`;
			return;
		}
		photoError = '';
		photoFile = file;
		setPreview(file);
		photoDataUrl = null;
		clearCvAnalysis();
		try {
			photoDataUrl = await fileToThumbnail(file);
		} catch {
			photoError = 'That photo could not be processed. Please try another one.';
		}
	}

	async function continueWithPhoto() {
		if (!photoFile || !photoDataUrl || cvLoading) return;

		const analysis = cvAnalysis ?? (await analyzePhoto());
		if (!analysis?.available) {
			cvError =
				'Could not verify this photo. Try again or skip the photo to enter details manually.';
			return;
		}
		if (!analysis.properties?.coffeeGrounds) return;

		photoStatus = 'added';
	}

	function skipPhoto() {
		setPreview(null);
		photoFile = null;
		photoDataUrl = null;
		photoStatus = 'skipped';
		photoError = '';
		clearCvAnalysis();
	}

	function changePhoto() {
		photoStatus = 'pending';
	}

	function clearPhoto() {
		setPreview(null);
		photoFile = null;
		photoDataUrl = null;
		photoError = '';
		photoStatus = 'pending';
		clearCvAnalysis();
	}

	onDestroy(() => {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
	});

	// Computer vision (YOLO) analysis
	type CvDetection = { label: string; confidence: number };
	type CvAnalysis = {
		available: boolean;
		model: string;
		detections: CvDetection[];
		properties?: { mold?: boolean; foreignMaterials?: string[]; coffeeGrounds?: boolean };
		suggestions?: { contamination?: string[]; materials?: string[] };
		classification?: Classification | null;
		reason?: string;
	};

	let cvLoading = $state(false);
	let cvAnalysis = $state<CvAnalysis | null>(null);
	let cvError = $state('');
	let cvDetectionsJson = $derived(JSON.stringify(cvAnalysis?.detections ?? []));

	async function analyzePhoto(): Promise<CvAnalysis | null> {
		if (!photoDataUrl || cvLoading) return null;

		cvLoading = true;
		cvError = '';
		cvAnalysis = null;

		try {
			const response = await fetch('/api/cv/analyze', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ image: photoDataUrl })
			});

			const body = await response.json().catch(() => null);
			if (!response.ok) {
				throw new Error(body?.message ?? 'Photo analysis failed.');
			}

			cvAnalysis = body as CvAnalysis;

			const suggestedContamination = cvAnalysis.suggestions?.contamination;
			const suggestedMaterials = cvAnalysis.suggestions?.materials;

			if (cvAnalysis.available && suggestedContamination?.length) {
				form.contamination = [...suggestedContamination];
			}
			if (cvAnalysis.available && suggestedMaterials?.length) {
				form.materials = Array.from(new Set([...form.materials, ...suggestedMaterials]));
			}
			return cvAnalysis;
		} catch (error) {
			cvError = error instanceof Error ? error.message : 'Photo analysis failed.';
			return null;
		} finally {
			cvLoading = false;
		}
	}

	function clearCvAnalysis() {
		cvAnalysis = null;
		cvError = '';
	}

	let recommended = $derived((results ?? []).filter((r) => !r.isInfo));

	const pathwayColors: Record<string, string> = {
		'Compost & Soil Amendment': '#5c996e',
		'Adsorbent Applications': '#e0b45c',
		Gardening: '#7c9eb2'
	};

	let summaryStats = $derived.by(() => {
		const list = recommended;
		if (list.length === 0) return null;

		const totalScore = list.reduce((sum, item) => sum + item.score, 0) || 1;
		let currentAngle = 0;

		const pathwaySlices = list.map((item) => {
			const sharePercent = (item.score / totalScore) * 100;
			const startAngle = currentAngle;
			const endAngle = currentAngle + (sharePercent * 360) / 100;
			currentAngle = endAngle;
			return {
				...item,
				sharePercent: Math.round(sharePercent),
				color: pathwayColors[item.id] ?? '#d4a373',
				gradientStop: `${pathwayColors[item.id] ?? '#d4a373'} ${startAngle.toFixed(1)}deg ${endAngle.toFixed(1)}deg`
			};
		});

		const highCount = list.filter((r) => r.level === 'High').length;
		const modCount = list.filter((r) => r.level === 'Moderate').length;
		const lowCount = list.filter((r) => r.level === 'Low').length;
		const totalCount = list.length;

		const highDeg = (highCount / totalCount) * 360;
		const modDeg = highDeg + (modCount / totalCount) * 360;
		const tierGradient = `conic-gradient(#5c996e 0deg ${highDeg.toFixed(1)}deg, #d4a373 ${highDeg.toFixed(1)}deg ${modDeg.toFixed(1)}deg, #b84a39 ${modDeg.toFixed(1)}deg 360deg)`;

		const avgScore = Math.round(totalScore / totalCount);

		return {
			pathwaySlices,
			pathwayGradient: `conic-gradient(${pathwaySlices.map((s) => s.gradientStop).join(', ')})`,
			tierGradient,
			highCount,
			modCount,
			lowCount,
			total: totalCount,
			avgScore,
			topMatch: list[0]
		};
	});

	function resolveContamination(selected: string[], changed: string) {
		if (!selected.includes(changed)) return selected;
		return changed === NO_CONTAMINATION
			? [NO_CONTAMINATION]
			: selected.filter((option) => option !== NO_CONTAMINATION);
	}

	function toggleOption(group: Group, option: string) {
		const selected = form[group].includes(option)
			? form[group].filter((item) => item !== option)
			: [...form[group], option];

		form[group] = group === 'contamination' ? resolveContamination(selected, option) : selected;
	}

	let isFormValid = $derived(
		!evaluating && Number(form.scgAmount) > 0 && form.contamination.length > 0
	);

	function resetForm() {
		if (results && !saved && !confirm('This recommendation is not saved. Reset anyway?')) return;
		form = defaults();
		results = null;
		classification = null;
		saved = false;
		saveError = '';
		note = '';
		clearPhoto();
	}

	// Only warn before leaving if results were generated and haven't been saved yet
	beforeNavigate(({ cancel, to, willUnload }) => {
		if (leaving || !results || saved) return;
		cancel();
		if (willUnload) return;
		pendingUrl = to?.url ?? null;
		showLeaveModal = true;
	});

	function stay() {
		showLeaveModal = false;
		pendingUrl = null;
	}

	async function leaveWithoutSaving() {
		leaving = true;
		showLeaveModal = false;
		if (pendingUrl) await goto(pendingUrl);
	}

	let saveFormEl: HTMLFormElement | undefined = $state();
	let redirectAfterSave = $state(false);

	function saveAndLeave() {
		redirectAfterSave = true;
		showLeaveModal = false;
		saveFormEl?.requestSubmit();
	}
</script>

{#snippet checkGroup(label: string, group: Group, options: string[])}
	<div class="md:col-span-2">
		<h2 class="mb-4 text-2xl font-semibold text-caramel">
			{label}
			{#if group === 'contamination'}
				<span class="text-danger ml-0.5" aria-hidden="true">*</span>
			{/if}
		</h2>
		<fieldset class="coffee-fieldset rounded-lg p-4">
			<legend class="sr-only">{label}</legend>
			<div class="flex flex-wrap gap-x-8 gap-y-2.5">
				{#each options as option (option)}
					<label class="coffee-check-label flex cursor-pointer items-center gap-2 text-cream">
						<input
							class="coffee-checkbox"
							type="checkbox"
							name={group}
							value={option}
							checked={form[group].includes(option)}
							onchange={() => toggleOption(group, option)}
						/>
						{option}
					</label>
				{/each}
			</div>
		</fieldset>
	</div>
{/snippet}

<PageHeader pageTitle="Recommend" description="Get a recommendation for reusing your SCG" />

<!-- Progress -->
<nav class="mt-16 px-12" aria-label="Progress">
	<ol class="flex flex-wrap items-center gap-x-3 gap-y-2 text-4xl">
		{#each ['Photo', 'Details', 'Recommendations'] as label, i (label)}
			{@const n = i + 1}
			<li class="flex items-center gap-2">
				<span
					class="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold {currentStep === n
						? 'bg-caramel text-[#2b1810]'
						: currentStep > n
							? 'bg-[#34593f] text-cream'
							: 'bg-[#362016] text-cream/60'}"
				>
					{currentStep > n ? '✓' : n}
				</span>
				<span class={currentStep === n ? 'font-semibold text-caramel' : 'text-cream/70'}>{label}</span>
				{#if n < 3}<span class="mx-5 h-px w-8 bg-[#6e4833]"></span>{/if}
			</li>
		{/each}
	</ol>
</nav>

<!-- Step 1: photo -->
<section class="coffee-form mt-6 px-12 {formVisible ? 'pb-0' : 'pb-12'}">
	<div
		class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] {formVisible
			? 'p-6'
			: 'flex min-h-[70vh] flex-col p-8 md:p-10'}"
	>
		{#if !formVisible}
			<h2 class="text-4xl font-semibold text-caramel">Step 1: Photograph your SCG</h2>
			<p class="mt-3 max-w-4xl text-lg leading-relaxed text-cream/80">
				Spread the grounds on a plain, light-colored tray in even light (no flash, no shadows) and take a photo from
				directly above. The photo is kept with your batch record.
			</p>

			{#if photoError}
				<p class="mt-4 rounded bg-[#6e2b25] p-3 text-base text-cream" role="alert">{photoError}</p>
			{/if}

			<div class="mt-8 flex grow flex-col gap-8 lg:flex-row">
				<div
					class="flex min-h-80 grow items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#875940] bg-[#362016]"
				>
					{#if previewUrl}
						<img
							src={previewUrl}
							alt="Spent coffee grounds"
							class="max-h-[60vh] w-full object-contain"
						/>
					{:else}
						<div class="px-6 text-center">
							<p class="text-2xl font-semibold text-cream/80">No photo yet</p>
							<p class="mt-2 text-base text-cream/60">Take a photo or upload one to begin.</p>
						</div>
					{/if}
				</div>

				<div
					class="flex w-full shrink-0 flex-col justify-center gap-4 lg:w-96 [&_button]:w-full [&_button]:py-4 [&_button]:text-xl"
				>
					<input
						bind:this={cameraInput}
						onchange={handleFile}
						type="file"
						accept="image/*"
						capture="environment"
						class="hidden"
					/>
					<input
						bind:this={uploadInput}
						onchange={handleFile}
						type="file"
						accept="image/*"
						class="hidden"
					/>

					<BasicButton type="button" onclick={() => uploadInput?.click()}>Upload Photo</BasicButton>
					<BasicButton
						type="button"
						onclick={continueWithPhoto}
						disabled={!photoFile ||
							!photoDataUrl ||
							cvLoading ||
							Boolean(
								cvAnalysis && (!cvAnalysis.available || !cvAnalysis.properties?.coffeeGrounds)
							)}
					>
						Continue
					</BasicButton>

					<button
						type="button"
						class="mt-2 text-left text-base text-cream/70 underline hover:text-caramel"
						onclick={skipPhoto}
					>
						Skip the photo and enter details manually
					</button>

					{#if photoDataUrl}
						<div class="border-t border-[#6e4833] pt-4 text-left">
							<BasicButton
								type="button"
								variant="secondary"
								onclick={analyzePhoto}
								disabled={cvLoading}
							>
								{cvLoading ? 'Analyzing photo…' : 'Analyze Photo (YOLO)'}
							</BasicButton>

							{#if cvError}
								<p class="mt-2 text-sm text-[#f29b94]" role="alert">{cvError}</p>
							{/if}

							{#if cvAnalysis}
								{#if cvAnalysis.available}
									<p class="mt-3 text-xs tracking-wide text-cream/60 uppercase">
										{cvAnalysis.model} · {cvAnalysis.detections.length} detection(s)
									</p>
									{#if cvAnalysis.classification}
										<div class="mt-2 flex flex-wrap items-center gap-2 text-sm text-cream">
											<span>Photo classification</span>
											<span
												class="rounded px-2 py-0.5 text-xs font-bold {classificationBadge[
													cvAnalysis.classification.label
												]}"
											>
												{cvAnalysis.classification.label}
											</span>
											<span class="font-mono text-xs text-caramel">
												{Math.round(cvAnalysis.classification.confidence * 100)}%
											</span>
										</div>
									{/if}
									{#if cvAnalysis.detections.length > 0}
										<ul class="mt-1 space-y-1 text-sm text-cream">
											{#each cvAnalysis.detections as detection (detection)}
												<li class="flex items-center justify-between gap-2">
													<span>{detection.label}</span>
													<span class="font-mono text-xs text-caramel">
														{Math.round(detection.confidence * 100)}%
													</span>
												</li>
											{/each}
										</ul>
									{/if}
									{#if !cvAnalysis.properties?.coffeeGrounds}
										<p class="mt-2 text-sm font-semibold text-[#f29b94]" role="alert">
											Invalid photo — no spent coffee grounds detected. Upload another photo or skip
											the photo.
										</p>
									{:else if cvAnalysis.properties?.mold}
										<p class="mt-2 text-sm text-[#f29b94]">
											Mold detected — Visible Contamination was pre-filled.
										</p>
									{:else if cvAnalysis.suggestions?.contamination?.length}
										<p class="mt-2 text-sm text-[#f29b94]">
											Possible contamination found — check the pre-filled options.
										</p>
									{:else}
										<p class="mt-2 text-sm text-cream/70">No contamination detected.</p>
									{/if}
								{:else}
									<p class="mt-2 text-sm text-cream/70">{cvAnalysis.reason}</p>
								{/if}
							{/if}
						</div>
					{/if}
				</div>
			</div>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-4">
				<div class="flex items-center gap-4">
					{#if previewUrl}
						<img
							src={previewUrl}
							alt="Spent coffee grounds"
							class="h-16 w-16 rounded-md border border-[#875940] object-cover"
						/>
					{/if}
					<div>
						<h2 class="text-lg font-semibold text-caramel">
							{photoStatus === 'added' ? 'Photo added' : 'No photo added'}
						</h2>
						<p class="text-xs text-cream/70">
							{photoStatus === 'added' ? photoFile?.name : 'You are entering the details manually.'}
						</p>
					</div>
				</div>
				<button type="button" class="text-sm text-cream/70 underline hover:text-caramel" onclick={changePhoto}>
					{photoStatus === 'added' ? 'Change photo' : 'Add a photo'}
				</button>
			</div>
		{/if}
	</div>
</section>

<!-- Step 2: Form evaluated on server -->
{#if formVisible}
	<form
		method="POST"
		action="?/evaluate"
		use:enhance={() => {
			evaluating = true;
			return async ({ result, update }) => {
				evaluating = false;
				if (result.type === 'success' && result.data?.evaluated) {
					const ev = result.data.evaluated as {
						results: PathwayResult[];
						classification?: Classification | null;
					};
					results = ev.results;
					classification = ev.classification ?? null;
					saved = false;
					saveError = '';
					note = '';
					setTimeout(() => {
						document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
					}, 50);
				}
				await update({ reset: false });
			};
		}}
		class="coffee-form mt-8 px-12 pb-12"
	>
		<input type="hidden" name="cvDetections" value={cvDetectionsJson} />
		<input type="hidden" name="imageDataUrl" value={photoDataUrl ?? ''} />

		{#if actionData?.message}
			<div class="mb-6 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-4 text-sm text-cream" role="alert">
				{actionData.message}
			</div>
		{/if}

		<div class="grid grid-cols-1 gap-x-8 gap-y-8 md:grid-cols-2">
			<div class="md:col-span-2">
				<h2 class="text-2xl font-semibold text-caramel">Step 2: Enter the details</h2>
				<p class="mt-1 text-sm text-cream/80">
					Describe the batch in the photo. Every field can be filled in or changed.
				</p>
			</div>

			<div class="md:col-span-2">
				<InputField
					id="intended_app"
					name="intendedApp"
					label="Intended Application (Target Goal)"
					component="select"
					bind:value={form.intendedApp}
				>
					{#each intendedApplications as option (option)}
						<option value={option}>{option}</option>
					{/each}
				</InputField>
			</div>

			<InputField
				id="coffee_blend"
				name="coffeeBlend"
				label="Coffee Blend"
				component="select"
				required
				bind:value={form.coffeeBlend}
			>
				{#each coffeeBlends as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="brewing_cycles"
				name="brewingCycles"
				label="Brewing Cycle"
				component="select"
				required
				bind:value={form.brewingCycles}
			>
				{#each brewingCycles as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="brewing_method"
				name="brewingMethod"
				label="Brewing Method"
				component="select"
				required
				bind:value={form.brewingMethod}
			>
				{#each brewingMethods as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="ground_size"
				name="groundSize"
				label="Ground Size"
				component="select"
				required
				bind:value={form.groundSize}
			>
				{#each groundSizes as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="moisture_condition"
				name="moistureCondition"
				label="Moisture Condition"
				component="select"
				required
				bind:value={form.moistureCondition}
			>
				{#each moistureConditions as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="scg_amount"
				name="scgAmount"
				type="number"
				inputmode="numeric"
				label="SCG Amount (grams)"
				required
				min={1}
				placeholder="Enter amount in grams (e.g. 250)"
				bind:value={form.scgAmount}
				onkeydown={(e) => {
					if (['e', 'E', '+', '-'].includes(e.key)) {
						e.preventDefault();
					}
				}}
				oninput={(e) => {
					const target = e.currentTarget as HTMLInputElement;
					target.value = target.value.replace(/[^0-9.]/g, '');
					form.scgAmount = target.value;
				}}
			/>

			<InputField
				id="storage_duration"
				name="storageDuration"
				label="Storage Duration"
				component="select"
				required
				bind:value={form.storageDuration}
			>
				{#each storageDurations as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="processing_state"
				name="processingState"
				label="Processing State"
				component="select"
				required
				bind:value={form.processingState}
			>
				{#each processingStates as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="drying_condition"
				name="dryingCondition"
				label="Drying Condition"
				component="select"
				required
				bind:value={form.dryingCondition}
			>
				{#each dryingConditions as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			<InputField
				id="composting_status"
				name="compostingStatus"
				label="Composting Status"
				component="select"
				required
				bind:value={form.compostingStatus}
			>
				{#each compostingStatuses as option (option)}
					<option value={option}>{option}</option>
				{/each}
			</InputField>

			{@render checkGroup('Visible Contamination', 'contamination', contaminationOptions)}
			{@render checkGroup('Materials Mixed in', 'materials', materialOptions)}
			{@render checkGroup('Available Equipment', 'equipment', equipmentOptions)}
		</div>

		<div class="mt-12 flex justify-between">
			<BasicButton type="button" onclick={resetForm} variant="danger">Reset</BasicButton>
			<BasicButton type="submit" disabled={!isFormValid}>
				{evaluating ? 'Evaluating…' : 'Get Recommendation'}
			</BasicButton>
		</div>
	</form>
{/if}

<!-- Step 3: Recommendation results (limited to 3 pathways) -->
{#if results}
	<section id="results-section" class="mt-4 px-12 pb-20 font-serif">
		<div class="mb-8 border-t-2 border-[#6e4833] pt-8">
			<h2 class="text-3xl font-bold text-caramel">Assessment & Application Recommendations</h2>
			<p class="mt-1 text-cream/80">
				Evaluated for <strong>{form.scgAmount}g</strong> of <strong>{form.coffeeBlend}</strong> SCG ({form.moistureCondition},
				{form.processingState})
			</p>

			{#if classification}
				<div class="mt-4 flex flex-wrap items-center gap-2 text-sm text-cream">
					<span class="text-cream/70">SCG classification</span>
					<span class="rounded px-2.5 py-1 text-sm font-bold {classificationBadge[classification.label]}">
						{classification.label}
					</span>
					<span class="font-mono text-xs text-caramel">
						{Math.round(classification.confidence * 100)}%
					</span>
					<span class="text-xs text-cream/50">
						· {classificationSourceLabel[classification.source]}
					</span>
				</div>
				{#if classification.reasons?.length}
					<p class="mt-1 text-xs text-cream/60">{classification.reasons[0]}</p>
				{/if}
			{/if}
		</div>

		{#if summaryStats}
			<div
				class="mb-8 grid grid-cols-1 gap-8 rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6 lg:grid-cols-12"
			>
				<!-- Left: Pathway Share Donut Chart -->
				<div class="flex flex-col items-center justify-center gap-6 sm:flex-row lg:col-span-7">
					<div
						class="relative flex h-44 w-44 shrink-0 items-center justify-center rounded-full shadow-md"
						style="background: {summaryStats.pathwayGradient}"
					>
						<div
							class="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[#362016] text-center shadow-inner"
						>
							<span class="text-[0.65rem] tracking-wider text-cream/60 uppercase">Top Score</span>
							<span class="text-xl font-bold text-caramel">{summaryStats.topMatch.score}%</span>
						</div>
					</div>

					<div class="w-full space-y-2">
						<h3 class="text-lg font-bold text-caramel">Application Suitability Share</h3>
						<p class="text-xs text-cream/70">
							Relative suitability distribution across all {summaryStats.total} evaluated pathways:
						</p>
						<div class="mt-2 grid grid-cols-1 gap-1.5">
							{#each summaryStats.pathwaySlices as slice (slice.id)}
								<div
									class="flex items-center justify-between gap-2 rounded bg-[#362016]/60 px-2.5 py-1 text-xs"
								>
									<div class="flex items-center gap-2 truncate">
										<span
											class="h-3 w-3 shrink-0 rounded-sm"
											style="background-color: {slice.color}"
										></span>
										<span class="truncate text-cream">{slice.title}</span>
									</div>
									<span class="shrink-0 font-mono font-semibold text-caramel">
										{slice.score}% <span class="text-cream/50">({slice.sharePercent}%)</span>
									</span>
								</div>
							{/each}
						</div>
					</div>
				</div>

				<!-- Right: High / Moderate / Low Tier Donut Chart -->
				<div
					class="flex flex-col items-center justify-center gap-6 border-t border-[#6e4833]/60 pt-6 sm:flex-row lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
				>
					<div
						class="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full shadow-md"
						style="background: {summaryStats.tierGradient}"
					>
						<div
							class="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[#362016] text-center shadow-inner"
						>
							<span class="text-[0.6rem] tracking-wider text-cream/60 uppercase">Avg Fit</span>
							<span class="text-lg font-bold text-cream">{summaryStats.avgScore}%</span>
						</div>
					</div>

					<div class="w-full space-y-2">
						<h3 class="text-lg font-bold text-caramel">Suitability Breakdown</h3>
						<div class="space-y-1.5 text-xs">
							<div class="flex items-center justify-between rounded bg-[#362016]/60 px-3 py-1.5">
								<span class="flex items-center gap-2 text-cream">
									<span class="h-3 w-3 rounded-full bg-[#5c996e]"></span>
									High Suitability (≥75%)
								</span>
								<span class="font-bold text-[#9be0af]">
									{summaryStats.highCount} / {summaryStats.total}
								</span>
							</div>
							<div class="flex items-center justify-between rounded bg-[#362016]/60 px-3 py-1.5">
								<span class="flex items-center gap-2 text-cream">
									<span class="h-3 w-3 rounded-full bg-[#d4a373]"></span>
									Moderate (45–74%)
								</span>
								<span class="font-bold text-caramel">
									{summaryStats.modCount} / {summaryStats.total}
								</span>
							</div>
							<div class="flex items-center justify-between rounded bg-[#362016]/60 px-3 py-1.5">
								<span class="flex items-center gap-2 text-cream">
									<span class="h-3 w-3 rounded-full bg-[#b84a39]"></span>
									Low Suitability (&lt;45%)
								</span>
								<span class="font-bold text-[#f29b94]">
									{summaryStats.lowCount} / {summaryStats.total}
								</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		{/if}

		<!-- Ranked recommendation cards -->
		<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
			{#each recommended as item, index (item.id)}
				{@const isIntended = form.intendedApp === item.id}
				<div
					class="flex flex-col justify-between rounded-xl border-2 p-6 transition-all {isIntended
						? 'border-caramel bg-[#523322] lg:col-span-2'
						: 'border-[#6e4833] bg-[#4a2e20]'}"
				>
					<div>
						<div class="flex flex-wrap items-start justify-between gap-4">
							<div>
								{#if isIntended}
									<span
										class="mb-1 inline-block rounded bg-caramel px-2.5 py-0.5 text-xs font-bold text-[#2b1810] uppercase"
									>
										Your Intended Application
									</span>
								{:else if index === 0 || (form.intendedApp !== 'Explore All Applications' && index === 1)}
									<span
										class="mb-1 inline-block rounded bg-[#34593f] px-2.5 py-0.5 text-xs font-semibold text-cream"
									>
										Top Recommended Match
									</span>
								{/if}
								<h3 class="text-2xl font-bold text-caramel">{item.title}</h3>
							</div>

							<div class="text-right">
								<span
									class="inline-block rounded-lg px-3 py-1 text-sm font-bold {item.level === 'High'
										? 'bg-[#34593f] text-cream'
										: item.level === 'Moderate'
											? 'bg-[#8a6229] text-cream'
											: 'bg-[#6e2b25] text-cream'}"
								>
									{item.score}% — {item.level} Suitability
								</span>
							</div>
						</div>

						{#if item.predictionLabel && item.predictionValue}
							<div class="mt-5 rounded-lg border border-[#875940] bg-[#362016]/80 p-4">
								<div class="flex flex-wrap items-baseline justify-between gap-2">
									<div>
										<div class="text-xs text-cream/70">{item.predictionLabel}</div>
										<div class="text-2xl font-bold text-cream">{item.predictionValue}</div>
									</div>
									{#if item.ruleId}
										<code class="rounded bg-[#2b1810] px-2 py-0.5 font-mono text-xs text-caramel">
											{item.ruleId}
										</code>
									{/if}
								</div>
							</div>
						{/if}

						{#if item.recipe}
							<div class="mt-4 rounded-lg bg-[#3d2519] p-3 text-sm text-cream/95">
								<strong class="text-caramel">Preparation & Ratio Guide:</strong>
								{item.recipe}
							</div>
						{/if}

						<div class="mt-4 space-y-2 text-sm">
							{#each item.supporting ?? [] as reason (reason)}
								<div class="flex items-start gap-2 text-[#9be0af]">
									<span>✓</span>
									<span>{reason}</span>
								</div>
							{/each}
							{#each item.limiting ?? [] as reason (reason)}
								<div class="flex items-start gap-2 text-[#f29b94]">
									<span>✕</span>
									<span>{reason}</span>
								</div>
							{/each}
						</div>

						{#if item.remediation}
							<div
								class="mt-4 rounded-lg border border-caramel/40 bg-caramel/10 p-3 text-sm text-cream"
							>
								<strong class="text-caramel">How to Improve Suitability:</strong>
								{item.remediation}
							</div>
						{/if}
					</div>

					{#if item.citation}
						<div class="mt-5 border-t border-[#6e4833]/60 pt-2.5 text-xs text-cream/60">
							Reference Basis: {item.citation}
						</div>
					{/if}
				</div>
			{/each}
		</div>

		{#if form.intendedApp !== 'Explore All Applications'}
			<div class="mt-6 text-sm text-cream/70">
				Note: The recommendation for your intended application is highlighted above. Other
				pathways are also evaluated for comparison.
			</div>
		{/if}

		<!-- Save bar -->
		<form
			bind:this={saveFormEl}
			method="POST"
			action="?/save"
			use:enhance={() => {
				saving = true;
				saveError = '';
				return async ({ result, update }) => {
					saving = false;
					if (result.type === 'redirect') {
						leaving = true;
						saved = true;
					} else if (result.type === 'success') {
						saved = true;
					} else if (result.type === 'failure') {
						saveError = String(result.data?.saveError ?? 'The recommendation could not be saved.');
					}
					redirectAfterSave = false;
					await update({ reset: false });
				};
			}}
			class="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-5"
		>
			<input type="hidden" name="batch" value="{form.coffeeBlend} · {form.scgAmount}g" />
			<input type="hidden" name="imageDataUrl" value={photoDataUrl ?? ''} />
			<input type="hidden" name="cvDetections" value={cvDetectionsJson} />
			<input type="hidden" name="formJson" value={JSON.stringify($state.snapshot(form))} />
			<input type="hidden" name="resultsJson" value={JSON.stringify($state.snapshot(results))} />
			<input type="hidden" name="redirectToHistory" value={redirectAfterSave ? 'true' : 'false'} />

			<div class="max-w-xl">
				<h3 class="text-lg font-bold text-caramel">
					{saved ? 'Recommendation saved' : 'Save this recommendation?'}
				</h3>
				<p class="text-sm text-cream/70">
					{saved
						? 'It has been added to your history with your photo.'
						: 'Save it to your history so you can view it later.'}
				</p>
				{#if saveError}
					<p class="mt-2 rounded border-2 border-[#8c3b32] bg-[#5e251f] p-2 text-sm" role="alert">
						{saveError}
					</p>
				{/if}
			</div>

			<div class="flex w-full max-w-md flex-col gap-3">
				{#if !saved}
					<label class="text-xs tracking-wide text-cream/60 uppercase" for="recommendation-note">
						Note (optional)
					</label>
					<input
						id="recommendation-note"
						name="note"
						type="text"
						bind:value={note}
						maxlength={280}
						placeholder="e.g. Cafeteria batch, Monday morning"
						class="w-full rounded-lg border-2 border-[#6e4833] bg-[#362016] p-2.5 text-cream placeholder:text-cream/40 focus:border-caramel focus:outline-none"
					/>
				{/if}
				<div class="flex items-center justify-end gap-3">
					{#if saved}
						<BasicButton type="button" onclick={() => goto(resolve('/(app)/history'))}>
							View History
						</BasicButton>
					{:else}
						<BasicButton type="submit" disabled={saving}>
							{saving ? 'Saving…' : 'Save Recommendation'}
						</BasicButton>
					{/if}
				</div>
			</div>
		</form>
	</section>
{/if}

<!-- Leave-without-saving popup -->
{#if showLeaveModal}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
		role="dialog"
		aria-modal="true"
		aria-labelledby="leave-title"
	>
		<div class="w-full max-w-md rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
			<h3 id="leave-title" class="text-xl font-bold text-caramel">Leave without saving?</h3>
			<p class="mt-2 text-sm text-cream/80">
				This recommendation hasn't been saved to your history. If you leave now, it will be lost.
			</p>
			<div class="mt-6 flex flex-wrap justify-end gap-3">
				<BasicButton type="button" variant="danger" onclick={leaveWithoutSaving}>
					Leave without saving
				</BasicButton>
				<BasicButton type="button" onclick={stay}>Stay</BasicButton>
				<BasicButton type="button" onclick={saveAndLeave}>Save & leave</BasicButton>
			</div>
		</div>
	</div>
{/if}

<style>
	.coffee-form {
		margin: 0 auto;
	}

	.coffee-fieldset {
		background-color: #4a2e20;
		border: 2px solid #6e4833;
		transition:
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}

	.coffee-fieldset:hover {
		border-color: #875940;
	}

	.coffee-fieldset:focus-within {
		border-color: #d4a373;
		box-shadow: 0 0 0 2px rgba(212, 163, 115, 0.2);
	}

	.coffee-check-label {
		font-size: 1.05rem;
		user-select: none;
	}

	.coffee-checkbox {
		appearance: none;
		-webkit-appearance: none;
		width: 1.15rem;
		height: 1.15rem;
		background-color: #5c3a28;
		border: 1.5px solid #8c6249;
		border-radius: 0.25rem;
		cursor: pointer;
		display: inline-grid;
		place-content: center;
		transition: all 0.15s ease;
	}

	.coffee-checkbox:hover {
		border-color: #d4a373;
		background-color: #69432f;
	}

	.coffee-checkbox:checked {
		background-color: #d4a373;
		border-color: #d4a373;
	}

	.coffee-checkbox:checked::before {
		content: '';
		width: 0.65rem;
		height: 0.65rem;
		transform: scale(1);
		background-color: #362016;
		clip-path: polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0%, 43% 62%);
	}
</style>
