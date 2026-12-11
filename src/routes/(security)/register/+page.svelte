<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';

	import FormInput from '$lib/components/interactables/FormInput.svelte';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import scgRegister from '$lib/assets/scg-register.jpg';
	import EyeIcon from '@iconify-svelte/mdi/eye';
	import EyeOffIcon from '@iconify-svelte/mdi/eye-off';

	const SECURITY_QUESTIONS = [
		'What was the name of your first pet?',
		'What city were you born in?',
		'What was your childhood nickname?',
		'What is the name of your elementary school?',
		'What is your favorite coffee drink?'
	];

	let { form } = $props();

	let showPassword = $state(false);
	let showConfirmPassword = $state(false);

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

<div class="flex min-h-dvh items-center justify-center bg-espresso p-6 font-sans text-ground">
	<div class="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-milk shadow-xl md:grid-cols-2">
		<!-- Registration Panel -->
		<div class="flex flex-col justify-center p-8 sm:p-10">
			<div class="mb-6 flex items-center justify-between">
				<span class="rounded-lg bg-caramel px-3.5 py-1.5 text-2xl font-semibold text-milk">
					KafeIn
				</span>
				<span class="text-xs font-medium uppercase tracking-wider text-mocha">
					New Account
				</span>
			</div>

			<h1 class="text-3xl font-semibold text-ground">Create Account</h1>
			<p class="mt-1 text-sm text-mocha">
				Your recommendations are stored with your account.
			</p>

			{#if form?.error}
				<p
					class="mt-4 w-full rounded-lg border-2 border-berry/40 bg-berry/10 p-3 text-center text-sm font-medium text-berry"
					role="alert"
				>
					{form.error}
				</p>
			{/if}

			<form method="POST" class="mt-6 flex w-full flex-col gap-4" use:enhance>
				<div class="flex flex-col gap-5">
					<FormInput
						id="username"
						type="text"
						label="Username"
						value={form?.username ?? ''}
						bgClass="bg-[#e7eae5]"
						autocomplete="username"
						required
					/>

					<div class="relative">
						<FormInput
							id="password"
							type={showPassword ? 'text' : 'password'}
							label="Password"
							bgClass="bg-[#e7eae5]"
							autocomplete="new-password"
							required
						/>
						<button
							type="button"
							onclick={() => (showPassword = !showPassword)}
							aria-label={showPassword ? 'Hide password' : 'Show password'}
							aria-pressed={showPassword}
							class="cursor-pointer rounded p-1.5 text-mocha transition-colors hover:bg-espresso/10 hover:text-espresso focus:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
							style="position: absolute; right: 0.5rem; bottom: 0.45rem;"
						>
							{#if showPassword}
								<EyeOffIcon class="h-5 w-5" />
							{:else}
								<EyeIcon class="h-5 w-5" />
							{/if}
						</button>
					</div>

					<div class="relative">
						<FormInput
							id="confirmPassword"
							type={showConfirmPassword ? 'text' : 'password'}
							label="Confirm Password"
							bgClass="bg-[#e7eae5]"
							autocomplete="new-password"
							required
						/>
						<button
							type="button"
							onclick={() => (showConfirmPassword = !showConfirmPassword)}
							aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
							aria-pressed={showConfirmPassword}
							class="cursor-pointer rounded p-1.5 text-mocha transition-colors hover:bg-espresso/10 hover:text-espresso focus:outline-none focus-visible:ring-2 focus-visible:ring-caramel"
							style="position: absolute; right: 0.5rem; bottom: 0.45rem;"
						>
							{#if showConfirmPassword}
								<EyeOffIcon class="h-5 w-5" />
							{:else}
								<EyeIcon class="h-5 w-5" />
							{/if}
						</button>
					</div>

					<!-- Security Question -->
					<div class="flex flex-col gap-1.5">
						<label for="securityQuestionSelect" class="text-sm font-medium text-ground">
							Security Question
						</label>
						<select
							id="securityQuestionSelect"
							bind:value={selectedQuestion}
							class="w-full rounded-lg border border-mocha/30 bg-[#e7eae5] px-3.5 py-2.5 text-sm text-ground focus:border-espresso focus:outline-none"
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
									bgClass="bg-[#e7eae5]"
									required
								/>
							</div>
						{/if}
					</div>

					<FormInput
						id="securityAnswer"
						type="text"
						label="Security Answer"
						bgClass="bg-[#e7eae5]"
						autocomplete="off"
						required
					/>
				</div>

				<BaseButton type="submit" palette="matcha" class="mt-2 w-full">
					<span class="w-full text-lg font-medium">Create Account</span>
				</BaseButton>

				<p class="mt-1 text-center text-sm text-mocha">
					Already registered?
					<a class="font-semibold underline hover:text-espresso" href={resolve('/(security)/login')}>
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