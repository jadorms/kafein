<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';

	import FormInput from '$lib/components/interactables/FormInput.svelte';
	import BaseButton from '$lib/components/interactables/BaseButton.svelte';

	let { form } = $props();
</script>

<div class="bg-espresso font-sans text-ground">
	<div class="flex min-h-dvh items-center justify-center p-6">
		<div class="bg-milk rounded-xl">
			<div class="text-6xl bg-caramel p-4 rounded-t-xl text-center text-milk font-medium">KafeIn</div>

			<div class="flex flex-col items-center gap-2 p-6">
				<div class="text-4xl">Create Account</div>
				<p class="text-sm text-mocha">Your recommendations are stored with your account.</p>

				{#if form?.error}
					<p
						class="mt-3 w-full rounded-lg border-2 border-berry/40 bg-berry/10 p-3 text-center text-sm font-medium text-berry"
						role="alert"
					>
						{form.error}
					</p>
				{/if}

				<form method="POST" class="mt-4 flex w-full flex-col gap-4" use:enhance>
					<div class="flex flex-col gap-6">
						<FormInput
							id="username"
							type="text"
							label="Username"
							value={form?.username ?? ''}
							bgClass="bg-[#e7eae5]"
							autocomplete="username"
							required
						/>

						<FormInput
							id="password"
							type="password"
							label="Password"
							bgClass="bg-[#e7eae5]"
							autocomplete="new-password"
							required
						/>

						<FormInput
							id="confirmPassword"
							type="password"
							label="Confirm Password"
							bgClass="bg-[#e7eae5]"
							autocomplete="new-password"
							required
						/>
					</div>

					<BaseButton type="submit" palette="matcha" class="mt-2 w-full">
						<span class="w-full text-xl">Create Account</span>
					</BaseButton>

					<p class="text-center text-sm text-mocha">
						Already registered?
						<a class="font-semibold underline hover:text-espresso" href={resolve('/(security)/login')}>
							Log in
						</a>
					</p>
				</form>
			</div>
		</div>
	</div>
</div>
