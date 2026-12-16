<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PrinterIcon from '@iconify-svelte/mdi/printer';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import {
		AMOUNT_DEFAULTS,
		DETECTION_THRESHOLDS,
		SUITABILITY_BANDS,
		SUITABILITY_BAND_LABELS
	} from '$lib/recommend/thresholds';

	let search = $state('');

	let previousOpenStates = new Map<HTMLDetailsElement, boolean>();

	function expandAllForPrint() {
		previousOpenStates.clear();
		document.querySelectorAll<HTMLDetailsElement>('.help-print-root details').forEach((el) => {
			previousOpenStates.set(el, el.open);
			el.open = true;
		});
	}

	function restoreAfterPrint() {
		previousOpenStates.forEach((wasOpen, el) => {
			el.open = wasOpen;
		});
		previousOpenStates.clear();
	}

	onMount(() => {
		const mediaQuery = window.matchMedia('print');
		const handleChange = (e: MediaQueryListEvent) => {
			if (e.matches) {
				expandAllForPrint();
			} else {
				restoreAfterPrint();
			}
		};

		window.addEventListener('beforeprint', expandAllForPrint);
		window.addEventListener('afterprint', restoreAfterPrint);
		mediaQuery.addEventListener('change', handleChange);

		return () => {
			window.removeEventListener('beforeprint', expandAllForPrint);
			window.removeEventListener('afterprint', restoreAfterPrint);
			mediaQuery.removeEventListener('change', handleChange);
		};
	});

	function handlePrint() {
		expandAllForPrint();
		window.print();
		// Fallback cleanup in case afterprint is not fired in an embedded viewer.
		setTimeout(restoreAfterPrint, 500);
	}

	// Jump-to links
	const sections = [
		{ id: 'quick-start', label: 'Quick start' },
		{ id: 'how-it-works', label: 'How it works' },
		{ id: 'reading-results', label: 'Reading your results' },
		{ id: 'pathways', label: 'Uses' },
		{ id: 'input-guide', label: 'Field reference' },
		{ id: 'roles', label: 'Roles and access' },
		{ id: 'saving', label: 'Saving and downloads' },
		{ id: 'safety-tips', label: 'Safety and tips' },
		{ id: 'faq', label: 'Questions' },
		{ id: 'glossary', label: 'Word list' },
		{ id: 'troubleshooting', label: 'If something is not working' },
		{ id: 'privacy', label: 'Data and privacy' },
		{ id: 'references', label: 'Sources' }
	];

	// Quick start: how the app flows
	const steps = [
		{
			title: 'Get a recommendation',
			body: 'Sign in, open Recommend, then take or upload a clear photo of the grounds (or skip the photo). Check the photo, fill in the fields, then tick at least one option under Visible mold or debris. Click "Get Recommendation".'
		},
		{
			title: 'Look at the results',
			body: 'Scroll down to see two charts and one card per use. Each card shows a match score, what the score means, how to prepare the grounds, how to use them, what helped, what limited the score, and how to improve it.'
		},
		{
			title: 'Save it',
			body: 'Click "Save Recommendation" at the bottom of the results to store it in your history. If you leave without saving, a popup asks whether to save, stay or leave.'
		},
		{
			title: 'Find it again in History',
			body: 'Open History to see every saved recommendation. Select one to view it in full, print it or download it. You can also delete it there.'
		}
	];

	// How recommendations work
	const howItWorks = [
		{
			title: 'Step 1: Your answers set a starting score',
			body: 'Each choice has its own scoring rule. For example, fully composted grounds start with a high compost score, while wet grounds start with a low score for absorbing moisture.'
		},
		{
			title: 'Step 2: Helpful and limiting factors adjust it',
			body: 'Things that help raise the score. Things that limit it lower the score. Mold, debris, moisture, composting and the materials you have all change the result.'
		},
		{
			title: 'Step 3: The uses are ranked',
			body: 'Uses are sorted from best to worst match. If you chose a specific use, it stays at the top so you can always see how it did, with the others below it for comparison.'
		}
	];

	const tiers = [
		{ name: 'High', range: SUITABILITY_BAND_LABELS.High, meaning: 'A good fit. Follow the usage steps and safety note.', cls: 'bg-success text-ink' },
		{ name: 'Moderate', range: SUITABILITY_BAND_LABELS.Moderate, meaning: 'Usable with preparation or a smaller amount.', cls: 'bg-warning text-ink' },
		{ name: 'Low', range: SUITABILITY_BAND_LABELS.Low, meaning: 'Not a good fit yet. Read the "To get a better result" tip first.', cls: 'bg-danger text-ink' }
	];

	const fixedCutoffs = [
		`High match: score ${SUITABILITY_BANDS.highMin}% and above.`,
		`Moderate match: ${SUITABILITY_BANDS.moderateMin}% to ${SUITABILITY_BANDS.highMin - 1}%.`,
		`Low match: below ${SUITABILITY_BANDS.moderateMin}%.`,
		`The photo check uses a result when it is at least ${Math.round(DETECTION_THRESHOLDS.minClassConfidence * 100)}% sure, and lets it change the score when it is at least ${Math.round(DETECTION_THRESHOLDS.signalConfidence * 100)}% sure.`,
		`If the amount is blank, recipes use a ${AMOUNT_DEFAULTS.fallbackGrams} g reference batch.`
	];

	// Reading results
	const resultParts = [
		{
			term: 'How the options compare',
			def: 'The left donut chart. Each slice is one use. A bigger slice means a higher score for this batch. "Best score" in the centre is the highest single score.'
		},
		{
			term: 'What the scores mean',
			def: 'The right donut chart. It counts how many uses fall into High, Moderate and Low. "Average" is the average score across all scored uses.'
		},
		{
			term: 'What this means',
			def: 'A one-line summary of what the score means for that use, such as "Ready to mix into soil" or "Dry the grounds first".'
		},
		{
			term: 'How to prepare it',
			def: 'A suggested mix or preparation, scaled to the grams of grounds you entered.'
		},
		{
			term: 'How to use it',
			def: 'What the use is for, numbered practical steps, and one safety or quality note.'
		},
		{
			term: '✓ and ✕ lists',
			def: 'Green ✓ lines are things that helped the score. Red ✕ lines are things that held it back.'
		},
		{
			term: 'To get a better result',
			def: 'Shown when a fix is available, such as composting first, drying in an oven or mixing in dry material.'
		},
		{
			term: 'The use you chose',
			def: 'Highlighted at the top when you pick a specific use instead of "Compare all options".'
		}
	];

	// Uses, with practical guidance from the printable guide
	const pathways = [
		{
			name: 'Compost & Soil Improvement',
			predicts: 'How ready the grounds are for soil',
			purpose: 'Turns the grounds into compost or a soil improver for gardens and pots.',
			use: 'Mix with 3–4 parts dry leaves or sawdust, keep the pile damp, and turn it weekly for 4–6 weeks. Finished compost can be mixed into soil at about 1 part grounds to 4 parts soil.',
			avoid: 'Fresh grounds straight onto seedlings, or grounds with plastic and other debris.'
		},
		{
			name: 'Moisture & Smell Absorber',
			predicts: 'How well the grounds can soak up moisture and smells',
			purpose: 'Uses dry grounds as a natural moisture and smell absorber in small spaces.',
			use: 'Dry the grounds completely, fill breathable pouches with about 25 g each, and place them in shoes, cupboards, drawers or the fridge. Replace every 3–4 weeks.',
			avoid: 'Grounds with mold, damp grounds, or sealed pouches that cannot breathe.'
		},
		{
			name: 'Gardening (Mulch & Potting Mix)',
			predicts: 'How safe the grounds are around garden plants',
			purpose: 'Uses the grounds as mulch or as part of a potting mix around plants.',
			use: 'For composted grounds, mix 1 part grounds with 4 parts potting soil. For fresh grounds, spread a layer under 1 cm around established plants and keep it away from stems and seedlings.',
			avoid: 'Thick layers of wet, fine grounds, or fresh grounds in seed trays.'
		}
	];

	// Field reference
	const inputGuide = [
		{
			field: 'What do you want to do?',
			required: 'No',
			source: 'You',
			help: 'Pick the use you have in mind, or "Compare all options" to score every use side by side.'
		},
		{
			field: 'Coffee type',
			required: 'Yes',
			source: 'You',
			help: 'Arabica, Robusta, Mixed or Unknown. Choose Unknown if you are not sure. This mainly labels and saves the batch.'
		},
		{
			field: 'Times brewed and brewing method',
			required: 'Yes',
			source: 'You',
			help: 'How the coffee was made and how many times these grounds were used. More brewing washes out colour and flavour compounds.'
		},
		{
			field: 'How wet are they?',
			required: 'Yes',
			source: 'You',
			help: 'Pick the closest feel: Wet, Damp, Slightly Moist or Dry. Wet grounds feel heavy and damp; dry grounds are loose and crumbly. Moisture affects almost every use.'
		},
		{
			field: 'Ground size',
			required: 'Yes',
			source: 'You',
			help: 'Fine, Medium, Coarse or Unsure. "Unsure" is treated as Medium. This mainly matters when mixing grounds into paper-type materials.'
		},
		{
			field: 'Amount in grams (optional)',
			required: 'No',
			source: 'You',
			help: `Leave it blank if you do not know the weight. Recipes use a typical ${AMOUNT_DEFAULTS.fallbackGrams} g batch when it is blank.`
		},
		{
			field: 'How long stored?',
			required: 'Yes',
			source: 'You',
			help: 'How long the grounds were kept before use. Fresher grounds score better for growing mushrooms.'
		},
		{
			field: 'What was already done, drying and composting',
			required: 'Yes',
			source: 'You',
			help: 'Describe what has already happened to the grounds. Composting matters most for compost use, and drying matters most for the moisture-absorber use.'
		},
		{
			field: 'Visible mold or debris (required)',
			required: 'Yes (at least one)',
			source: 'You, or suggested by photo',
			help: 'Tick at least one option. "No Contamination" cannot be combined with the others. Choosing it clears the rest, and choosing another option clears it.'
		},
		{
			field: 'Materials mixed in',
			required: 'No',
			source: 'You, or suggested by photo',
			help: 'Soil, peat moss, manure, paper pulp and sawdust change the score and the advice for several uses.'
		},
		{
			field: 'Equipment you have',
			required: 'No',
			source: 'You',
			help: 'Ticking an oven or grinder unlocks extra tips, such as oven-drying or grinding finer.'
		}
	];

	const roles = [
		{
			name: 'User',
			body: 'Can create recommendations, view and delete their own history, manage photos, change their settings, and print or export their own reports.'
		},
		{
			name: 'Admin',
			body: 'Everything a user can do, plus Database Management (table counts, accounts, checks and spreadsheet downloads) and Dataset Management (Wet SCG / Dry SCG / Mold photo labels, training splits and file lists). The first registered account becomes the admin.'
		}
	];

	const saving = [
		'Save a recommendation from the bar below the results. Unsaved results are lost when you leave.',
		'Open History to search, filter and sort saved batches. Deleting a record also removes its photo when nothing else uses it.',
		'Open a saved record and choose "Download CSV (spreadsheet)", "Download JSON (data file)" or "Print / Save PDF". Reports switch to a clean white print layout.',
		'Admins can download database tables as spreadsheets from Database Management. Downloads never include passwords, secret keys or image data.'
	];

	const privacy = [
		'Passwords are scrambled before they are stored, and sign-in details are protected.',
		'Photos and recommendations are stored in the local app database and are only visible to their owner.',
		'Deleting an account permanently removes its recommendations and photos.',
		'This is a student prototype. The scores are guidance for learning and planning, not certified laboratory results.'
	];

	// Safety & tips
	const safety = [
		{ title: 'Do not use grounds with mold', body: 'Mold lowers or zeroes several scores and can be a health risk. Throw away grounds with visible mold, or hot-compost them away from food crops.' },
		{ title: 'Remove anything foreign', body: 'Sieve out filters, paper, plastic or other debris before using grounds in soil or processing them.' },
		{ title: 'Protect yourself when drying or grinding', body: 'Wear a dust mask when grinding or handling dry grounds, and stay near the oven while drying.' },
		{ title: 'Dry grounds before storing', body: 'Damp grounds grow mold quickly. Dry them fully, or freeze them, if you cannot use them straight away.' },
		{ title: 'Keep fresh grounds away from seedlings', body: 'Use fresh grounds as a thin layer around established plants, never mixed into seed trays.' },
		{ title: 'Be accurate with your answers', body: 'The score is only as good as what you enter, so use your real brewing count, moisture and amount.' }
	];

	const glossary = [
		{ term: 'SCG (spent coffee grounds)', def: 'The leftover grounds after coffee has been brewed.' },
		{ term: 'Match score', def: 'A score from 0 to 100 that shows how well a use fits this batch. Higher is better.' },
		{ term: 'Match level', def: 'The word for a score: High (75% and above), Moderate (45% to 74%) or Low (below 45%).' },
		{ term: 'From photo', def: 'An option that was pre-filled by the photo check. It is only a suggestion and can be changed.' },
		{ term: 'Manual field', def: 'A field you type or choose yourself. The photo check does not fill it in.' },
		{ term: 'Composting', def: 'Letting organic matter break down into dark, earthy compost. This reduces caffeine and tannins in the grounds.' },
		{ term: 'Mulch', def: 'A thin layer spread on top of the soil to hold moisture and protect the surface.' },
		{ term: 'Moisture absorber (desiccant)', def: 'A material that takes moisture out of the air, such as a pouch of dry coffee grounds.' },
		{ term: 'C:N ratio', def: 'The balance of carbon-rich "browns" (leaves, sawdust) to nitrogen-rich "greens" (coffee grounds).' },
		{ term: 'Harmful to plants (phytotoxic)', def: 'Fresh grounds contain caffeine and tannins that can slow plant growth.' },
		{ term: 'Mold', def: 'Visible fungal growth. Grounds with mold should not be reused for soil, pouches or indoor use.' }
	];

	const faqs = [
		{
			q: 'Why is the Get Recommendation button disabled?',
			a: 'At least one option under Visible mold or debris must be ticked. The amount is optional, but if you type one it must be above 0.'
		},
		{
			q: 'What does "Compare all options" do?',
			a: 'It scores every use and ranks them by score. If you pick a specific use instead, that one stays at the top and is highlighted.'
		},
		{
			q: 'Why did the use I chose score low?',
			a: 'Check the red ✕ lines on its card to see what held it back, then read "To get a better result" for fixes such as composting, drying or grinding.'
		},
		{
			q: 'Why does the same batch score differently when I change one answer?',
			a: 'Each use looks at different answers. For example, moisture affects almost all of them, while composting mostly affects compost use. Changing one field can move several scores.'
		},
		{
			q: 'Is it safe to use grounds with mold?',
			a: 'No. Mold lowers or zeroes the score for mushroom growing, moisture absorption and compost, and is not recommended for any use.'
		},
		{
			q: 'Which fields are filled in automatically?',
			a: 'When the photo check is available, it first confirms that the photo shows spent coffee grounds, then it can suggest the Visible mold or debris and Materials mixed in options. Those are marked "From photo". You can still change everything, and the mark disappears once you change that option.'
		},
		{
			q: 'Are the scores real measurements?',
			a: 'No. They are prototype estimates from simple scoring rules based on published research. Treat them as guidance, not as laboratory results.'
		},
		{
			q: 'What happens if I leave without saving?',
			a: 'A popup asks whether to leave without saving, stay, or save and leave. If you refresh or close the tab, your browser shows its own warning. Unsaved recommendations are lost.'
		},
		{
			q: 'Where is my saved recommendation stored?',
			a: 'Saved recommendations are kept in the app database with your account, so they appear in History whenever you sign in. Photos are stored with your account too.'
		},
		{
			q: 'Can I edit or delete a saved recommendation?',
			a: 'You can delete it from History. To get an updated result, run a new recommendation with the changed answers and save it.'
		},
		{
			q: 'What does the photo check button do?',
			a: 'When the photo check is available, it first checks that the photo shows spent coffee grounds. If it does, it looks for mold, debris and useful materials, then pre-fills those options. You can always review and change them. If it cannot confirm the grounds or is not available, upload a clearer photo or skip the photo and enter the details yourself.'
		},
		{
			q: 'How do I change my password or delete my account?',
			a: 'Open Settings from the side menu. You can change your username, change your password, sign out, or permanently delete your account and all saved data.'
		}
	];

	const troubleshooting = [
		{
			issue: 'The Get Recommendation button stays disabled',
			fix: 'Tick at least one option under Visible mold or debris (choose "No Contamination" if the grounds look clean). The amount is optional; if you type one, it must be above 0.'
		},
		{
			issue: 'The results did not appear',
			fix: 'Scroll down below the form. The results appear under "What You Can Do With These Grounds".'
		},
		{
			issue: 'My saved recommendation is not in History',
			fix: 'Make sure you clicked "Save Recommendation" (it should say "Recommendation saved"), then open History. Saved records belong to your account, so sign in with the same username.'
		},
		{
			issue: 'The leave popup keeps appearing',
			fix: 'You have an unsaved recommendation. Save it, or choose "Leave without saving" to continue.'
		},
		{
			issue: 'The photo check is unavailable',
			fix: 'Skip the photo section and fill in the form yourself. Everything else still works.'
		},
		{
			issue: 'The photo check cannot spot spent coffee grounds',
			fix: 'Use a clear photo taken from above with the grounds spread on a plain surface, or skip the photo and fill in the form yourself.'
		},
		{
			issue: 'The scores seem low everywhere',
			fix: 'Check for mold or debris, very wet grounds, or raw grounds that have not been composted. These lower many scores. Follow the "To get a better result" tips.'
		},
		{
			issue: 'The score did not change after I fixed an answer',
			fix: 'Click "Get Recommendation" again. Results only update when you submit the form.'
		}
	];

	const references = [
		'Pérez-Burillo et al. (2022) and Angeloni et al. (2024): Compost & Soil Improvement',
		'Moussa et al. (2022): Moisture & Smell Absorber',
		'Hardgrove & Livesley (2016) and Cervera-Mata et al. (2021): Gardening (Mulch & Potting Mix)'
	];

	const q = $derived(search.trim().toLowerCase());
	const match = (...parts: string[]) => !q || parts.some((p) => p.toLowerCase().includes(q));

	const filteredCutoffs = $derived(fixedCutoffs.filter((c) => match(c)));
	const filteredFaqs = $derived(faqs.filter((f) => match(f.q, f.a)));
	const filteredGlossary = $derived(glossary.filter((g) => match(g.term, g.def)));
	const filteredPathways = $derived(
		pathways.filter((p) => match(p.name, p.predicts, p.purpose, p.use, p.avoid))
	);
	const filteredInputs = $derived(inputGuide.filter((i) => match(i.field, i.help, i.required, i.source)));
	const filteredRoles = $derived(roles.filter((r) => match(r.name, r.body)));
	const filteredSafety = $derived(safety.filter((s) => match(s.title, s.body)));
	const filteredSaving = $derived(saving.filter((s) => match(s)));
	const filteredPrivacy = $derived(privacy.filter((p) => match(p)));
	const filteredTroubleshooting = $derived(
		troubleshooting.filter((t) => match(t.issue, t.fix))
	);

	const noResults = $derived(
		!!q &&
			filteredCutoffs.length === 0 &&
			filteredFaqs.length === 0 &&
			filteredGlossary.length === 0 &&
			filteredPathways.length === 0 &&
			filteredInputs.length === 0 &&
			filteredRoles.length === 0 &&
			filteredSafety.length === 0 &&
			filteredSaving.length === 0 &&
			filteredPrivacy.length === 0 &&
			filteredTroubleshooting.length === 0
	);
</script>

<div class="help-print-root mx-auto w-full max-w-5xl p-6 text-ink print:p-0 print:text-neutral-900">
	<!-- On-screen controls -->
	<div class="mb-6 flex flex-wrap items-start justify-between gap-4 print:hidden">
		<div>
			<h1 class="mb-1 text-3xl font-semibold">Help and user guide</h1>
			<p class="text-sm text-ink/80">
				How to use KafeIn, what each field means, and how to print these instructions.
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<BaseButton palette="matcha" onclick={() => goto(resolve('/(app)/recommend'))}>Get a recommendation</BaseButton>
			<BaseButton palette="navy" onclick={() => goto(resolve('/(app)/history'))}>Open history</BaseButton>
			<BaseButton palette="mocha" onclick={handlePrint}>
				<span class="flex items-center gap-1.5">
					<PrinterIcon class="h-4 w-4" />
					Print / Save PDF
				</span>
			</BaseButton>
		</div>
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

	<!-- Disclaimer -->
	<div class="mb-6 rounded-md border border-caramel/40 bg-caramel/10 p-3 text-sm text-ink print:border-neutral-300 print:bg-white">
		<strong>Note:</strong> The scores are estimates for learning and planning. They have not been checked
		in a laboratory. Always follow proper safety practices.
	</div>

	<input
		type="text"
		bind:value={search}
		placeholder="Search this page..."
		class="mb-4 block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-ink placeholder-ink-faint focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none print:hidden"
	/>

	<!-- Jump to -->
	{#if !q}
		<nav class="mb-6 flex flex-wrap gap-2 print:hidden" aria-label="Jump to section">
			{#each sections as s (s.id)}
				<a
					href="#{s.id}"
					class="rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink hover:border-caramel hover:text-ink"
				>
					{s.label}
				</a>
			{/each}
		</nav>
	{/if}

	{#if noResults}
		<p class="mb-6 text-sm text-ink/60 italic">No help topics match your search.</p>
	{/if}

	{#if !q}
		<!-- Quick start -->
		<section id="quick-start" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Quick start</h2>
			<ol class="grid grid-cols-1 gap-4 md:grid-cols-2">
				{#each steps as step, i (step.title)}
					<li class="rounded-md bg-surface-sunken/60 p-4 print:bg-white">
						<p class="mb-1 font-semibold">
							<span class="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-caramel text-sm text-ink">{i + 1}</span>{step.title}
						</p>
						<p class="text-sm text-ink/75 print:text-neutral-700">{step.body}</p>
					</li>
				{/each}
			</ol>
		</section>

		<!-- How recommendations work -->
		<section id="how-it-works" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">How it works</h2>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-3">
				{#each howItWorks as h (h.title)}
					<div class="rounded-md bg-surface-sunken/60 p-4 print:bg-white">
						<p class="mb-1 font-semibold">{h.title}</p>
						<p class="text-sm text-ink/75 print:text-neutral-700">{h.body}</p>
					</div>
				{/each}
			</div>
			<h3 class="mt-5 mb-2 font-semibold">What the scores mean</h3>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
				{#each tiers as t (t.name)}
					<div class="rounded-md bg-surface-sunken/60 p-3 print:bg-white">
						<span class="mb-1 inline-block rounded-lg px-3 py-1 text-sm font-bold {t.cls} print:bg-white print:text-black">{t.name}</span>
						<p class="mt-1 font-mono text-xs">{t.range}</p>
						<p class="mt-1 text-sm text-ink/75 print:text-neutral-700">{t.meaning}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Fixed cut-offs -->
	{#if !q || filteredCutoffs.length > 0}
		<section class="mb-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-3 text-xl font-semibold">Fixed cut-offs</h2>
			<ul class="list-disc space-y-1 pl-5 text-sm text-ink/85 print:text-neutral-800">
				{#each filteredCutoffs as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if !q}
		<!-- Reading results -->
		<section id="reading-results" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Reading your results</h2>
			<dl class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each resultParts as r (r.term)}
					<div class="rounded-md bg-surface-sunken/60 p-3 print:bg-white">
						<dt class="font-semibold">{r.term}</dt>
						<dd class="text-sm text-ink/75 print:text-neutral-700">{r.def}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<!-- Uses -->
	{#if filteredPathways.length > 0}
		<section id="pathways" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Uses</h2>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredPathways as p (p.name)}
					<div class="break-inside-avoid rounded-md bg-surface-sunken/60 p-4 print:bg-white">
						<p class="font-semibold">{p.name}</p>
						<p class="mt-1 text-xs text-ink/60 print:text-neutral-600">What it tells you: {p.predicts}</p>
						<p class="mt-2 text-sm text-ink/85 print:text-neutral-800">{p.purpose}</p>
						<p class="mt-2 text-sm text-ink/85 print:text-neutral-800"><strong>Practical use:</strong> {p.use}</p>
						<p class="mt-1 text-sm text-red-700"><strong>Avoid:</strong> {p.avoid}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Field reference -->
	{#if filteredInputs.length > 0}
		<section id="input-guide" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Field reference</h2>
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
						{#each filteredInputs as i (i.field)}
							<tr class="border-b border-line/50 align-top print:border-neutral-200">
								<td class="py-2 pr-3 font-medium">{i.field}</td>
								<td class="py-2 pr-3 whitespace-nowrap">{i.required}</td>
								<td class="py-2 pr-3 whitespace-nowrap">{i.source}</td>
								<td class="py-2 text-ink/80 print:text-neutral-700">{i.help}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="mt-3 text-xs text-ink/65 print:text-neutral-600">
				Fields marked "You" are typed or chosen by you. "Suggested by photo" fields are only suggestions
				and can always be changed.
			</p>
		</section>
	{/if}

	<!-- Roles and access -->
	{#if filteredRoles.length > 0}
		<section id="roles" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Roles and access</h2>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{#each filteredRoles as r (r.name)}
					<div class="rounded-md bg-surface-sunken/60 p-4 print:bg-white">
						<h3 class="font-semibold">{r.name}</h3>
						<p class="mt-1 text-sm text-ink/80 print:text-neutral-700">{r.body}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Safety & tips -->
	{#if filteredSafety.length > 0}
		<section id="safety-tips" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Safety and tips</h2>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredSafety as s (s.title)}
					<div class="rounded-md bg-surface-sunken/60 p-3 print:bg-white">
						<p class="font-semibold">{s.title}</p>
						<p class="text-sm text-ink/75 print:text-neutral-700">{s.body}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Saving and downloads -->
	{#if filteredSaving.length > 0}
		<section id="saving" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-3 text-2xl font-semibold">Saving and downloads</h2>
			<ul class="list-disc space-y-1.5 pl-5 text-sm text-ink/85 print:text-neutral-800">
				{#each filteredSaving as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- FAQ -->
	{#if !q || filteredFaqs.length > 0}
		<section id="faq" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Questions people ask</h2>
			<div class="space-y-2">
				{#each filteredFaqs as faq (faq.q)}
					<details class="group rounded-md bg-surface-sunken/60 p-3 print:bg-white">
						<summary class="cursor-pointer font-semibold marker:text-ink">{faq.q}</summary>
						<p class="mt-2 text-sm text-ink/75 print:text-neutral-700">{faq.a}</p>
					</details>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Glossary -->
	{#if !q || filteredGlossary.length > 0}
		<section id="glossary" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Word list</h2>
			<dl class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredGlossary as g (g.term)}
					<div class="rounded-md bg-surface-sunken/60 p-3 print:bg-white">
						<dt class="font-semibold">{g.term}</dt>
						<dd class="text-sm text-ink/75 print:text-neutral-700">{g.def}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<!-- Troubleshooting -->
	{#if filteredTroubleshooting.length > 0}
		<section id="troubleshooting" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">If something is not working</h2>
			<div class="space-y-3">
				{#each filteredTroubleshooting as t (t.issue)}
					<div class="rounded-md border-l-4 border-caramel bg-surface-sunken/60 p-3 print:bg-white">
						<p class="font-semibold">{t.issue}</p>
						<p class="text-sm text-ink/75 print:text-neutral-700">{t.fix}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Data and privacy -->
	{#if filteredPrivacy.length > 0}
		<section id="privacy" class="mb-6 scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-3 text-2xl font-semibold">Data and privacy</h2>
			<ul class="list-disc space-y-1.5 pl-5 text-sm text-ink/85 print:text-neutral-800">
				{#each filteredPrivacy as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- References -->
	{#if !q}
		<section id="references" class="scroll-mt-6 rounded-lg border border-line bg-surface p-5 print:border-neutral-300 print:bg-white">
			<h2 class="mb-4 text-2xl font-semibold">Sources</h2>
			<p class="mb-3 text-sm text-ink/75 print:text-neutral-700">
				The scoring rules and preparation steps are based on these published studies:
			</p>
			<ul class="list-disc space-y-1 pl-5 text-sm text-ink/75 marker:text-ink print:text-neutral-700">
				{#each references as r (r)}
					<li>{r}</li>
				{/each}
			</ul>
		</section>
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

		.help-print-root {
			max-width: 100% !important;
			padding: 0.25in !important;
			color: #18181b !important;
			font-size: 10.5pt;
			line-height: 1.45;
		}

		.help-print-root section {
			background: #ffffff !important;
			border: 1px solid #d4d4d8 !important;
			padding: 1rem !important;
			margin-bottom: 1rem !important;
			border-radius: 6px !important;
		}

		.help-print-root h1,
		.help-print-root h2,
		.help-print-root h3,
		.help-print-root dt,
		.help-print-root summary {
			color: #18181b !important;
			break-after: avoid;
			page-break-after: avoid;
		}

		.help-print-root p,
		.help-print-root dd,
		.help-print-root li {
			color: #27272a !important;
		}

		.help-print-root .text-cream,
		.help-print-root .text-milk,
		.help-print-root .text-milk\/75,
		.help-print-root .text-milk\/60,
		.help-print-root .text-caramel {
			color: #18181b !important;
		}

		.help-print-root [class*='bg-ground'],
		.help-print-root [class*='bg-espresso'],
		.help-print-root [class*='bg-caramel'] {
			background: #f8fafc !important;
			border-color: #cbd5e1 !important;
		}

		.help-print-root li,
		.help-print-root dl > div,
		.help-print-root details,
		.help-print-root .grid > div {
			break-inside: avoid;
			page-break-inside: avoid;
		}

		.help-print-root .grid {
			grid-template-columns: 1fr !important;
			gap: 0.6rem !important;
		}

		.help-print-root details > p {
			display: block !important;
			padding-left: 0.5rem;
			border-left: 2px solid #cbd5e1;
		}
	}
</style>
