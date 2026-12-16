<script lang="ts">
	import PrinterIcon from '@iconify-svelte/mdi/printer';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import {
		AMOUNT_DEFAULTS,
		DETECTION_THRESHOLDS,
		SUITABILITY_BANDS,
		SUITABILITY_BAND_LABELS
	} from '$lib/recommend/thresholds';

	function printGuide() {
		window.print();
	}

	const fields = [
		{
			name: 'What do you want to do?',
			required: 'No',
			source: 'You',
			note: 'Pick the use you have in mind, or choose “Compare all options”. A specific choice stays at the top of the results.'
		},
		{
			name: 'Coffee type',
			required: 'Yes',
			source: 'You',
			note: 'Arabica, Robusta, Mixed or Unknown. Used to label and save the batch.'
		},
		{
			name: 'Times brewed / brewing method',
			required: 'Yes',
			source: 'You',
			note: 'How many times the grounds were brewed and how. More brewing washes out caffeine and colour.'
		},
		{
			name: 'Ground size',
			required: 'Yes',
			source: 'You',
			note: 'Fine, Medium, Coarse or Unsure. “Unsure” is treated as Medium.'
		},
		{
			name: 'How wet are they?',
			required: 'Yes',
			source: 'You',
			note: 'Wet, Damp, Slightly Moist or Dry. This has the largest effect on most scores.'
		},
		{
			name: 'Amount in grams',
			required: 'No',
			source: 'You',
			note: `Optional. When blank, recipes and usage steps use a typical ${AMOUNT_DEFAULTS.fallbackGrams} g batch.`
		},
		{
			name: 'How long stored / what was already done',
			required: 'Yes',
			source: 'You',
			note: 'How long the grounds were kept and what has already been done to them.'
		},
		{
			name: 'Drying / composting',
			required: 'Yes',
			source: 'You',
			note: 'Whether the grounds were dried or composted. Drying matters for pouches; composting matters for soil.'
		},
		{
			name: 'Visible mold or debris',
			required: 'Yes (at least one)',
			source: 'You, or suggested by photo',
			note: 'Mold, Foreign Materials, Unsure, or No Contamination. “No Contamination” cannot be combined with the others.'
		},
		{
			name: 'Materials mixed in / equipment you have',
			required: 'No',
			source: 'You, or suggested by photo',
			note: 'Soil, peat moss, manure, paper pulp, sawdust, oven, grinder, blender. These unlock specific advice.'
		}
	];

	const pathways = [
		{
			name: 'Compost & Soil Improvement',
			purpose: 'Turns the grounds into compost or a soil improver for gardens and pots.',
			use: 'Mix with 3–4 parts dry leaves or sawdust, keep the pile damp, and turn it weekly for 4–6 weeks. Finished compost can be mixed into soil at about 1 part grounds to 4 parts soil.',
			avoid: 'Fresh grounds straight onto seedlings, or grounds with plastic and other debris.'
		},
		{
			name: 'Moisture & Smell Absorber',
			purpose: 'Uses dry grounds as a natural moisture and smell absorber in small spaces.',
			use: 'Dry the grounds completely, fill breathable pouches with about 25 g each, and place them in shoes, cupboards, drawers or the fridge. Replace every 3–4 weeks.',
			avoid: 'Grounds with mold, damp grounds, or sealed pouches that cannot breathe.'
		},
		{
			name: 'Gardening (Mulch & Potting Mix)',
			purpose: 'Uses the grounds as mulch or as part of a potting mix around plants.',
			use: 'For composted grounds, mix 1 part grounds with 4 parts potting soil. For fresh grounds, spread a layer under 1 cm around established plants and keep it away from stems and seedlings.',
			avoid: 'Thick layers of wet, fine grounds, or fresh grounds in seed trays.'
		}
	];

	const safety = [
		'Do not reuse grounds with visible mold. Throw them away or hot-compost them away from food crops.',
		'Remove plastic, paper filters and other debris before composting or applying grounds to soil.',
		'Wear a dust mask when grinding or handling very dry grounds, and never leave an oven unattended while drying.',
		'Keep fresh grounds away from seedlings, germinating seeds and young roots.',
		'These scores are estimates from your answers, not laboratory test results.'
	];

	const tiers = [
		{ name: 'High', range: SUITABILITY_BAND_LABELS.High, meaning: 'A good fit. Follow the usage steps and safety note.' },
		{ name: 'Moderate', range: SUITABILITY_BAND_LABELS.Moderate, meaning: 'Usable with preparation or a smaller amount.' },
		{ name: 'Low', range: SUITABILITY_BAND_LABELS.Low, meaning: 'Not a good fit yet. Read the “To get a better result” tip first.' }
	];
</script>

<div class="mx-auto w-full max-w-5xl p-6 text-milk print:p-0 print:text-neutral-900">
	<!-- On-screen controls -->
	<div class="mb-6 flex flex-wrap items-start justify-between gap-4 print:hidden">
		<div>
			<h1 class="text-3xl font-semibold">User Guide and System Instructions</h1>
			<p class="mt-1 text-sm text-cream/80">
				A printable guide to using KafeIn, understanding the scores, and reusing spent coffee grounds
				safely.
			</p>
		</div>
		<BaseButton palette="mocha" onclick={printGuide}>
			<span class="flex items-center gap-1.5">
				<PrinterIcon class="h-4 w-4" />
				Print / Save PDF
			</span>
		</BaseButton>
	</div>

	<!-- Print-only title -->
	<div class="mb-5 hidden border-b-2 border-neutral-800 pb-3 print:block">
		<div class="flex items-baseline justify-between">
			<span class="text-xl font-bold">KafeIn — User Guide and System Instructions</span>
			<span class="font-mono text-xs text-neutral-600">Version 1.0</span>
		</div>
		<p class="mt-1 text-xs text-neutral-600">
			Printed: {new Date().toLocaleDateString()} · Prototype for learning and planning
		</p>
	</div>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">1. What KafeIn does</h2>
		<p class="text-sm text-cream/85 print:text-neutral-800">
			KafeIn helps cafés and households decide what to do with spent coffee grounds (SCG). You describe
			the batch, optionally add a photo, and the app scores three uses: compost and soil, moisture and
			smell absorption, and gardening. Each result includes a plain-language explanation, preparation
			steps, practical usage steps and a safety note.
		</p>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">2. Roles and access</h2>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			<div class="rounded border border-line/70 bg-surface-sunken/60 p-4 print:border-neutral-300 print:bg-white">
				<h3 class="font-semibold text-cream print:text-neutral-900">User</h3>
				<p class="mt-1 text-sm text-cream/80 print:text-neutral-700">
					Can create recommendations, view and delete their own history, manage photos, change their
					settings, and print or export their own reports.
				</p>
			</div>
			<div class="rounded border border-line/70 bg-surface-sunken/60 p-4 print:border-neutral-300 print:bg-white">
				<h3 class="font-semibold text-cream print:text-neutral-900">Admin</h3>
				<p class="mt-1 text-sm text-cream/80 print:text-neutral-700">
					Everything a user can do, plus Database Management (table counts, accounts, checks and
					spreadsheet downloads) and Dataset Management (Wet SCG / Dry SCG / Mold photo labels,
					training splits and file lists). The first registered account becomes the admin.
				</p>
			</div>
		</div>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">3. Step by step</h2>
		<ol class="list-decimal space-y-2 pl-5 text-sm text-cream/85 print:text-neutral-800">
			<li><strong>Add a photo (optional).</strong> Spread the grounds on a plain tray in even light and photograph them from above. You can also skip the photo.</li>
			<li><strong>Fill in the details.</strong> Every field can be edited. Options marked <span class="rounded bg-wet/60 px-1.5 py-0.5 text-xs uppercase">From photo</span> were suggested by the photo check.</li>
			<li><strong>Get the recommendation.</strong> The app scores each use and shows the best match first.</li>
			<li><strong>Read the card.</strong> Each card explains what the score means, how to prepare the grounds, how to use them, what helped, what held the score back and how to improve it.</li>
			<li><strong>Save it.</strong> Saved recommendations appear in History, where you can print them, download them as a spreadsheet (CSV) or data file (JSON), or delete them.</li>
		</ol>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">4. Field reference</h2>
		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-left text-sm">
				<thead>
					<tr class="border-b border-line print:border-neutral-300">
						<th class="py-2 pr-3 font-semibold">Field</th>
						<th class="py-2 pr-3 font-semibold">Required</th>
						<th class="py-2 pr-3 font-semibold">Who fills it in</th>
						<th class="py-2 font-semibold">Notes</th>
					</tr>
				</thead>
				<tbody>
					{#each fields as field (field.name)}
						<tr class="border-b border-line/50 align-top print:border-neutral-200">
							<td class="py-2 pr-3 font-medium">{field.name}</td>
							<td class="py-2 pr-3 whitespace-nowrap">{field.required}</td>
							<td class="py-2 pr-3 whitespace-nowrap">{field.source}</td>
							<td class="py-2 text-cream/80 print:text-neutral-700">{field.note}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="mt-3 text-xs text-cream/65 print:text-neutral-600">
			Fields marked “You” are typed or chosen by you. “Suggested by photo” fields are only suggestions
			and can always be changed.
		</p>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">5. How scores work</h2>
		<p class="text-sm text-cream/85 print:text-neutral-800">
			Each use starts with a set of scoring rules. Your answers then add points or limits. The final
			score is shown from 0 to 100 and placed in a band:
		</p>
		<div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
			{#each tiers as tier (tier.name)}
				<div class="rounded border border-line/70 bg-surface-sunken/60 p-3 print:border-neutral-300 print:bg-white">
					<div class="flex items-center justify-between gap-2">
						<span class="font-semibold">{tier.name}</span>
						<span class="font-mono text-sm">{tier.range}</span>
					</div>
					<p class="mt-1 text-sm text-cream/75 print:text-neutral-700">{tier.meaning}</p>
				</div>
			{/each}
		</div>
		<h3 class="mt-5 mb-2 font-semibold">Fixed cut-offs</h3>
		<ul class="list-disc space-y-1 pl-5 text-sm text-cream/85 print:text-neutral-800">
			<li>High match: score {SUITABILITY_BANDS.highMin}% and above.</li>
			<li>Moderate match: {SUITABILITY_BANDS.moderateMin}% to {SUITABILITY_BANDS.highMin - 1}%.</li>
			<li>Low match: below {SUITABILITY_BANDS.moderateMin}%.</li>
			<li>The photo check uses a result when it is at least {Math.round(DETECTION_THRESHOLDS.minClassConfidence * 100)}% sure, and lets it change the score when it is at least {Math.round(DETECTION_THRESHOLDS.signalConfidence * 100)}% sure.</li>
			<li>If the amount is blank, recipes use a {AMOUNT_DEFAULTS.fallbackGrams} g reference batch.</li>
		</ul>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">6. What each use means</h2>
		<div class="space-y-3">
			{#each pathways as pathway (pathway.name)}
				<div class="break-inside-avoid rounded border border-line/70 bg-surface-sunken/60 p-4 print:border-neutral-300 print:bg-white">
					<h3 class="font-semibold text-cream print:text-neutral-900">{pathway.name}</h3>
					<p class="mt-1 text-sm text-cream/85 print:text-neutral-800">{pathway.purpose}</p>
					<p class="mt-2 text-sm text-cream/85 print:text-neutral-800"><strong>Practical use:</strong> {pathway.use}</p>
					<p class="mt-1 text-sm text-danger-soft print:text-red-700"><strong>Avoid:</strong> {pathway.avoid}</p>
				</div>
			{/each}
		</div>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">7. Safety rules</h2>
		<ul class="list-disc space-y-1.5 pl-5 text-sm text-cream/85 print:text-neutral-800">
			{#each safety as item (item)}
				<li>{item}</li>
			{/each}
		</ul>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">8. Saving, downloads and printing</h2>
		<ul class="list-disc space-y-1.5 pl-5 text-sm text-cream/85 print:text-neutral-800">
			<li>Save a recommendation from the bar below the results. Unsaved results are lost when you leave.</li>
			<li>Open History to search, filter and sort saved batches. Deleting a record also removes its photo when nothing else uses it.</li>
			<li>Open a saved record and choose <strong>Download CSV (spreadsheet)</strong>, <strong>Download JSON (data file)</strong> or <strong>Print / Save PDF</strong>. Reports switch to a clean white print layout.</li>
			<li>Admins can download database tables as spreadsheets from Database Management. Downloads never include passwords, secret keys or image data.</li>
		</ul>
	</section>

	<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">9. If something is not working</h2>
		<ul class="list-disc space-y-1.5 pl-5 text-sm text-cream/85 print:text-neutral-800">
			<li><strong>The button is disabled:</strong> tick at least one option under Visible mold or debris. The amount is optional, but if you type one it must be above 0.</li>
			<li><strong>Scores are lower than expected:</strong> check for mold, debris, very wet grounds or fresh grounds that have not been composted. Each card lists what held it back.</li>
			<li><strong>The score did not change:</strong> press “Get Recommendation” again after editing the form.</li>
			<li><strong>The photo check is unavailable:</strong> leave the photo section and continue with the form. Everything still works.</li>
			<li><strong>A saved record is missing:</strong> make sure the save bar says “Recommendation saved”, then check History with the same account.</li>
		</ul>
	</section>

	<section class="rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
		<h2 class="mb-2 text-2xl font-semibold text-caramel print:text-neutral-900">10. Data and privacy</h2>
		<ul class="list-disc space-y-1.5 pl-5 text-sm text-cream/85 print:text-neutral-800">
			<li>Passwords are scrambled before they are stored, and sign-in details are protected.</li>
			<li>Photos and recommendations are stored in the local app database and are only visible to their owner.</li>
			<li>Deleting an account permanently removes its recommendations and photos.</li>
			<li>This is a student prototype. The scores are guidance for learning and planning, not certified laboratory results.</li>
		</ul>
	</section>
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
	}
</style>
