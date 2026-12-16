<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';

	import FormInput from '$lib/components/interactables/FormInput.svelte';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import scgRegister from '$lib/assets/scg-register.jpg';

	const SECURITY_QUESTIONS = [
		'What was the name of your first pet?',
		'What city were you born in?',
		'What was your childhood nickname?',
		'What is the name of your elementary school?',
		'What is your favorite coffee drink?'
	];

	let { form } = $props();

	let selectedQuestion = $state(
		untrack(() =>
			form?.securityQuestion && SECURITY_QUESTIONS.includes(form.securityQuestion)
				? form.securityQuestion
				: form?.securityQuestion
					? '__custom__'
					: SECURITY_QUESTIONS[0]
		)
	);
	let customQuestion = $state(
		untrack(() =>
			form?.securityQuestion && !SECURITY_QUESTIONS.includes(form.securityQuestion)
				? form.securityQuestion
				: ''
		)
	);

	const effectiveQuestion = $derived(
		selectedQuestion === '__custom__' ? customQuestion : selectedQuestion
	);
</script>

<div class="flex min-h-dvh items-center justify-center bg-espresso p-6 font-sans text-ink">
	<div class="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-surface shadow-sm md:grid-cols-2">
		<!-- Registration Panel -->
		<div class="flex flex-col justify-center p-8 sm:p-10">
			<div class="mb-6 flex items-center justify-between">
				<span class="rounded-lg bg-caramel px-3.5 py-1.5 text-2xl font-semibold text-ink">
					KafeIn
				</span>
				<span class="text-xs font-medium uppercase tracking-wider text-ink-soft">
					New Account
				</span>
			</div>

			<h1 class="text-3xl font-semibold text-ink">Create Account</h1>
			<p class="mt-1 text-sm text-ink-soft">
				Your recommendations are stored with your account.
			</p>

			{#if form?.error}
				<p
					class="mt-4 w-full rounded-lg border border-berry/40 bg-berry/10 p-3 text-center text-sm font-medium text-ink"
					role="alert"
				>
					{form.error}
				</p>
			{/if}

			<form
				method="POST"
				class="mt-6 flex w-full flex-col gap-4 [&_label]:mb-2 [&_label]:text-sm [&_label]:font-medium [&_label]:text-ink [&_input]:text-ink [&_input]:placeholder:text-ink-soft/50"
				use:enhance
			>
				<div class="flex flex-col gap-5">
					<FormInput
						id="username"
						type="text"
						label="Username"
						value={form?.username ?? ''}
						bgClass="bg-surface"
						autocomplete="username"
						required
					/>

					<FormInput
						id="password"
						type="password"
						label="Password"
						bgClass="bg-surface"
						autocomplete="new-password"
						required
					/>

					<FormInput
						id="confirmPassword"
						type="password"
						label="Confirm Password"
						bgClass="bg-surface"
						autocomplete="new-password"
						required
					/>

					<!-- Security Question -->
					<div class="flex flex-col gap-1.5">
						<label for="securityQuestionSelect" class="text-sm font-medium text-ink">
							Security Question
						</label>
						<select
							id="securityQuestionSelect"
							bind:value={selectedQuestion}
							class="w-full rounded-lg border border-mocha/30 bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-line-strong focus:outline-none"
						>
							{#each SECURITY_QUESTIONS as question (question)}
								<option value={question}>{question}</option>
							{/each}
							<option value="__custom__">Write a custom question...</option>
						</select>

						<input type="hidden" name="securityQuestion" value={effectiveQuestion} />

						{#if selectedQuestion === '__custom__'}
							<div class="mt-2">
								<FormInput
									id="customSecurityQuestion"
									type="text"
									label="Custom Security Question"
									bind:value={customQuestion}
									bgClass="bg-surface"
									required
								/>
							</div>
						{/if}
					</div>

					<FormInput
						id="securityAnswer"
						type="text"
						label="Security Answer"
						bgClass="bg-surface"
						autocomplete="off"
						required
					/>
				</div>

				<BaseButton type="submit" palette="matcha" class="mt-2 w-full">
					<span class="w-full text-lg font-medium">Create Account</span>
				</BaseButton>

				<p class="mt-1 text-center text-sm text-ink-soft">
					Already registered?
					<a class="font-semibold underline hover:text-ink" href={resolve('/(security)/login')}>
						Log in
					</a>
				</p>
			</form>
		</div>

		<!-- Image Panel -->
		<div class="relative hidden min-h-[520px] bg-caramel md:block">
			<img
				src={scgRegister}
				alt="Spent coffee grounds sample for KafeIn registration"
				class="h-full w-full object-cover"
			/>
			<div class="absolute inset-0 bg-espresso/25"></div>
		</div>
	</div>
</div>