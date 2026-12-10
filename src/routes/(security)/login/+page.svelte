<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';

	import FormInput from '$lib/components/interactables/FormInput.svelte';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';
	import EyeIcon from '@iconify-svelte/mdi/eye';
	import EyeOffIcon from '@iconify-svelte/mdi/eye-off';
	import scgLogin from '$lib/assets/scg-login.jpg';

	let { form } = $props();

	let showPassword = $state(false);
</script>

<div class="flex min-h-dvh items-center justify-center bg-espresso p-6 font-sans text-ground">
	<div class="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-milk shadow-xl md:grid-cols-2">

		<!-- Image panel -->
		<div class="relative hidden min-h-[520px] bg-caramel md:block">
			<img
				src={scgLogin}
				alt="Spent coffee grounds batch for KafeIn evaluation"
				class="h-full w-full object-cover"
			/>
			<div class="absolute inset-0 bg-espresso/25"></div>
		</div>

		<!--Login Panel-->
		<div class="flex flex-col justify-center p-8 sm:p-10">
			<div class="mb-6 flex items-center justify-between">
				<span class="rounded-lg bg-caramel px-3.5 py-1.5 text-2xl font-semibold text-milk">
					KafeIn
				</span>
				<span class="text-xs font-medium uppercase tracking-wider text-mocha">
					Account Portal
				</span>
			</div>

			<h1 class="text-3xl font-semibold text-ground">Login</h1>
			<p class="mt-1 text-sm text-mocha">
				Sign in to save and revisit your SCG recommendations.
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

					<div class="flex flex-col gap-1.5">
						<div class="relative">
							<FormInput
								id="password"
								type={showPassword ? 'text' : 'password'}
								label="Password"
								bgClass="bg-[#e7eae5]"
								autocomplete="current-password"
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

						<div class="text-right">
							<a
								href={resolve('/(security)/forgot-password')}
								class="text-xs font-semibold text-mocha underline hover:text-espresso"
							>
								Forgot password?
							</a>
						</div>
					</div>

				<BaseButton type="submit" palette="mocha" class="mt-2 w-full">
					<span class="w-full text-lg font-medium">Sign In</span>
				</BaseButton>

				<p class="mt-1 text-center text-sm text-mocha">
					Don't have an account?
					<a class="font-semibold underline hover:text-espresso" href={resolve('/(security)/register')}>
						Create one
					</a>
				</p>
			</form>
		</div>
	</div>
</div>