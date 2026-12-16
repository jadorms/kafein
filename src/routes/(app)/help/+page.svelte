<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';

	let search = $state('');

	// Jump-to links
	const sections = [
		{ id: 'quick-start', label: 'Quick start' },
		{ id: 'how-it-works', label: 'How it works' },
		{ id: 'reading-results', label: 'Reading your results' },
		{ id: 'pathways', label: 'Uses' },
		{ id: 'input-guide', label: 'What each field means' },
		{ id: 'safety-tips', label: 'Safety and tips' },
		{ id: 'faq', label: 'Questions' },
		{ id: 'glossary', label: 'Word list' },
		{ id: 'troubleshooting', label: 'If something is not working' },
		{ id: 'references', label: 'Sources' }
	];

	// Quick start: how the app flows
	const steps = [
		{
			title: 'Get a recommendation',
			body: 'Sign in, open Recommend, then take or upload a clear photo of the grounds (or skip the photo). Next, fill in the fields — what you want to do, coffee type, times brewed, brewing method, ground size, how wet the grounds are, amount in grams (optional), how long they were stored, what was already done, drying, and composting. Then tick at least one option under Visible mold or debris, and optionally the materials mixed in and the equipment you have. Click "Get Recommendation".'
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
		{ name: 'High', range: '75% and above', cls: 'bg-success text-cream' },
		{ name: 'Moderate', range: '45% to 74%', cls: 'bg-warning text-cream' },
		{ name: 'Low', range: 'Below 45%', cls: 'bg-danger text-cream' }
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
			def: 'A one-line summary of what the score means for that use, such as “Ready to mix into soil” or “Dry the grounds first”.'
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

	// Application pathways
	const pathways = [
		{
			name: 'Compost & Soil Improvement',
			predicts: 'How ready the grounds are for soil',
			best: 'Fully composted grounds mixed with soil, manure or peat moss, with nothing foreign mixed in.',
			avoid: 'Raw grounds applied directly to plants. Caffeine and tannins can slow growth.'
		},
		{
			name: 'Moisture & Smell Absorber',
			predicts: 'How well the grounds can soak up moisture and smells',
			best: 'Clean, fully dry grounds packed into breathable pouches.',
			avoid: 'Wet or damp grounds, and grounds with mold.'
		},
		{
			name: 'Gardening (Mulch & Potting Mix)',
			predicts: 'How safe the grounds are around garden plants',
			best: 'Composted grounds mixed into potting soil, or a thin layer of washed grounds around established plants.',
			avoid: 'Thick layers of wet, fine grounds, and fresh grounds in seed trays.'
		}
	];

	// Input guide
	const inputGuide = [
		{
			field: 'What do you want to do?',
			help: 'Pick the use you have in mind, or "Compare all options" to score every use side by side.'
		},
		{
			field: 'Coffee type',
			help: 'Arabica, Robusta, Mixed or Unknown. Choose Unknown if you are not sure. This mainly labels and saves the batch.'
		},
		{
			field: 'Times brewed and brewing method',
			help: 'How the coffee was made and how many times these grounds were used. More brewing washes out colour and flavour compounds.'
		},
		{
			field: 'How wet are they?',
			help: 'Pick the closest feel: Wet, Damp, Slightly Moist or Dry. Wet grounds feel heavy and damp; dry grounds are loose and crumbly. Moisture affects almost every use.'
		},
		{
			field: 'Ground size',
			help: 'Fine, Medium, Coarse or Unsure. "Unsure" is treated as Medium. This mainly matters when mixing grounds into paper-type materials.'
		},
		{
			field: 'Amount in grams (optional)',
			help: 'Leave it blank if you do not know the weight. When blank, recipes and usage steps are shown for a typical 250 g batch.'
		},
		{
			field: 'How long stored?',
			help: 'How long the grounds were kept before use. Fresher grounds score better for growing mushrooms.'
		},
		{
			field: 'What was already done, drying and composting',
			help: 'Describe what has already happened to the grounds. Composting matters most for compost use, and drying matters most for the moisture-absorber use.'
		},
		{
			field: 'Visible mold or debris (required)',
			help: 'Tick at least one option. "No Contamination" cannot be combined with the others. Choosing it clears the rest, and choosing another option clears it.'
		},
		{
			field: 'Materials mixed in',
			help: 'Optional. Soil, peat moss, manure, paper pulp and sawdust change the score and the advice for several uses.'
		},
		{
			field: 'Equipment you have',
			help: 'Optional. Ticking an oven or grinder unlocks extra tips, such as oven-drying or grinding finer.'
		}
	];

	// Safety & tips
	const safety = [
		{ title: 'Do not use grounds with mold', body: 'Mold lowers or zeroes several scores and can be a health risk. Throw away grounds with visible mold.' },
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
		{ term: 'C:N ratio', def: 'The balance of carbon-rich “browns” (leaves, sawdust) to nitrogen-rich “greens” (coffee grounds).' },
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
			a: 'When the photo check is available, it can suggest the Visible mold or debris and Materials mixed in options. Those are marked “From photo”. You can still change everything, and the mark disappears once you change that option.'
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
			a: 'When the photo check is available, it looks at the photo for mold, debris and useful materials, then pre-fills those options. You can always review and change them. If it is not available, the button explains that and you can still fill in the form yourself.'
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

	const filteredFaqs = $derived(faqs.filter((f) => match(f.q, f.a)));
	const filteredGlossary = $derived(glossary.filter((g) => match(g.term, g.def)));
	const filteredPathways = $derived(
		pathways.filter((p) => match(p.name, p.predicts, p.best, p.avoid))
	);
	const filteredInputs = $derived(inputGuide.filter((i) => match(i.field, i.help)));
	const filteredSafety = $derived(safety.filter((s) => match(s.title, s.body)));
	const filteredTroubleshooting = $derived(
		troubleshooting.filter((t) => match(t.issue, t.fix))
	);

	const noResults = $derived(
		!!q &&
			filteredFaqs.length === 0 &&
			filteredGlossary.length === 0 &&
			filteredPathways.length === 0 &&
			filteredInputs.length === 0 &&
			filteredSafety.length === 0 &&
			filteredTroubleshooting.length === 0
	);
</script>

<div class="mx-auto w-full max-w-5xl p-8 text-milk">
	<div class="mb-6 flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="mb-1 text-3xl font-semibold">Help</h1>
			<p class="text-cream">
				How to use KafeIn, what each field means, and what to do when something is not working.
			</p>
		</div>
		<BaseButton palette="navy" onclick={() => goto(resolve('/(app)/guide'))}>
			Printable user guide
		</BaseButton>
	</div>

	<!-- Disclaimer -->
	<div class="mb-6 rounded-md border border-caramel/40 bg-caramel/10 p-3 text-sm text-cream">
		<strong class="text-caramel">Note:</strong> The scores are prototype estimates for learning and planning.
		They have not been checked in a laboratory. Always follow proper safety practices.
	</div>

	<input
		type="text"
		bind:value={search}
		placeholder="Search this page..."
		class="mb-4 block w-full rounded-md border border-espresso bg-cream px-3 py-2 text-ground placeholder-mocha focus:border-caramel focus:ring-1 focus:ring-caramel focus:outline-none"
	/>

	<!-- Jump to -->
	{#if !q}
		<nav class="mb-6 flex flex-wrap gap-2" aria-label="Jump to section">
			{#each sections as s (s.id)}
				<a
					href="#{s.id}"
					class="rounded-full border border-milk/20 bg-espresso/50 px-3 py-1 text-sm text-cream hover:border-caramel hover:text-caramel"
				>
					{s.label}
				</a>
			{/each}
		</nav>
	{/if}

	{#if noResults}
		<p class="mb-6 text-sm text-milk/60 italic">No help topics match your search.</p>
	{/if}

	{#if !q}
		<!-- Quick start -->
		<section id="quick-start" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Quick start</h2>
			<ol class="grid grid-cols-1 gap-4 md:grid-cols-2">
				{#each steps as step, i (step.title)}
					<li class="rounded-md bg-ground/50 p-4">
						<p class="mb-1 font-semibold">
							<span class="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-caramel text-sm text-espresso">{i + 1}</span>{step.title}
						</p>
						<p class="text-sm text-milk/75">{step.body}</p>
					</li>
				{/each}
			</ol>
			<div class="mt-4 flex flex-wrap gap-3">
				<BaseButton palette="matcha" onclick={() => goto(resolve('/(app)/recommend'))}>Get a recommendation</BaseButton>
				<BaseButton palette="navy" onclick={() => goto(resolve('/(app)/history'))}>Open history</BaseButton>
			</div>
		</section>

		<!-- How recommendations work -->
		<section id="how-it-works" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">How it works</h2>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-3">
				{#each howItWorks as h (h.title)}
					<div class="rounded-md bg-ground/50 p-4">
						<p class="mb-1 font-semibold text-caramel">{h.title}</p>
						<p class="text-sm text-milk/75">{h.body}</p>
					</div>
				{/each}
			</div>
			<h3 class="mt-5 mb-2 font-semibold">What the scores mean</h3>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
				{#each tiers as t (t.name)}
					<div class="rounded-md bg-ground/50 p-3">
						<span class="mb-1 inline-block rounded-lg px-3 py-1 text-sm font-bold {t.cls}">{t.name}</span>
						<p class="text-sm text-milk/75">{t.range}</p>
					</div>
				{/each}
			</div>
		</section>

		<!-- Reading results -->
		<section id="reading-results" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Reading your results</h2>
			<dl class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each resultParts as r (r.term)}
					<div class="rounded-md bg-ground/50 p-3">
						<dt class="font-semibold text-caramel">{r.term}</dt>
						<dd class="text-sm text-milk/75">{r.def}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<!-- Pathways -->
	{#if filteredPathways.length > 0}
		<section id="pathways" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Uses</h2>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredPathways as p (p.name)}
					<div class="rounded-md bg-ground/50 p-4">
						<p class="font-semibold text-caramel">{p.name}</p>
						<p class="mt-1 text-xs text-milk/60">What it tells you: {p.predicts}</p>
						<p class="mt-2 text-sm text-success-soft">✓ {p.best}</p>
						<p class="mt-1 text-sm text-danger-soft">✕ {p.avoid}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Input guide -->
	{#if filteredInputs.length > 0}
		<section id="input-guide" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">What each field means</h2>
			<dl class="space-y-3">
				{#each filteredInputs as i (i.field)}
					<div class="rounded-md border-l-4 border-caramel bg-ground/50 p-3">
						<dt class="font-semibold">{i.field}</dt>
						<dd class="text-sm text-milk/75">{i.help}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<!-- Safety & tips -->
	{#if filteredSafety.length > 0}
		<section id="safety-tips" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Safety and tips</h2>
			<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredSafety as s (s.title)}
					<div class="rounded-md bg-ground/50 p-3">
						<p class="font-semibold">{s.title}</p>
						<p class="text-sm text-milk/75">{s.body}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- FAQ -->
	{#if !q || filteredFaqs.length > 0}
		<section id="faq" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Questions people ask</h2>
			<div class="space-y-2">
				{#each filteredFaqs as faq (faq.q)}
					<details class="group rounded-md bg-ground/50 p-3">
						<summary class="cursor-pointer font-semibold marker:text-caramel">{faq.q}</summary>
						<p class="mt-2 text-sm text-milk/75">{faq.a}</p>
					</details>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Glossary -->
	{#if !q || filteredGlossary.length > 0}
		<section id="glossary" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Word list</h2>
			<dl class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredGlossary as g (g.term)}
					<div class="rounded-md bg-ground/50 p-3">
						<dt class="font-semibold text-caramel">{g.term}</dt>
						<dd class="text-sm text-milk/75">{g.def}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<!-- Troubleshooting -->
	{#if filteredTroubleshooting.length > 0}
		<section id="troubleshooting" class="mb-6 scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">If something is not working</h2>
			<div class="space-y-3">
				{#each filteredTroubleshooting as t (t.issue)}
					<div class="rounded-md border-l-4 border-caramel bg-ground/50 p-3">
						<p class="font-semibold">{t.issue}</p>
						<p class="text-sm text-milk/75">{t.fix}</p>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- References -->
	{#if !q}
		<section id="references" class="scroll-mt-6 rounded-lg border border-milk/20 bg-espresso/50 p-5">
			<h2 class="mb-4 text-2xl font-semibold text-caramel">Sources</h2>
			<p class="mb-3 text-sm text-milk/75">
				The scoring rules and preparation steps are based on these published studies:
			</p>
			<ul class="list-disc space-y-1 pl-5 text-sm text-milk/75 marker:text-caramel">
				{#each references as r (r)}
					<li>{r}</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>