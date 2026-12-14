<script lang="ts">
	import { enhance } from '$app/forms';
	import { slide } from 'svelte/transition';

	import FormInput from '$lib/components/inputs/FormInput.svelte';
	import BasicButton from '$lib/components/inputs/BasicButton.svelte';

	type ForgotPasswordForm = {
		error?: string;
		success?: string;
		username?: string;
		security_question?: string;
	};

	let { form }: { form?: ForgotPasswordForm | null } = $props();
	let currentForm = $derived<ForgotPasswordForm | undefined>(form ?? undefined);
	$effect(() => {
		currentForm = form ?? undefined;
	});
</script>

<div class="flex min-h-dvh items-center justify-center bg-surface-deep px-4 py-8 text-cream">
	<div class="w-full max-w-lg overflow-hidden rounded-xl border-2 border-line bg-surface shadow-2xl">
		<div class="border-b-2 border-line bg-surface-sunken px-6 py-4 text-center">
			<div class="font-serif text-3xl font-bold text-caramel">KafeIn</div>
		</div>

		<div class="flex flex-col items-center gap-4 px-6 pt-5 pb-6">
			<h1 class="font-serif text-3xl text-cream">Password Reset</h1>
			<p class="max-w-md text-center text-sm leading-6 text-cream/75">
				Enter your username, answer your security question, and set a new password.
			</p>

			<form method="POST" action="?/get_question" class="flex w-full flex-wrap gap-3 sm:flex-nowrap" use:enhance>
				<FormInput
					id="username"
					name="username"
					label="Username"
					required
					disabled={currentForm?.security_question !== undefined}
					value={currentForm?.username || ''}
					autocomplete="username"
					class="flex-1"
				/>

				{#if currentForm?.security_question === undefined}
					<div class="self-end">
						<BasicButton type="submit">Fetch Question</BasicButton>
					</div>
				{:else}
					<div class="self-end">
						<BasicButton
							type="button"
							variant="danger"
							onclick={() => {
								currentForm = undefined;
							}}
						>
							Wrong Account?
						</BasicButton>
					</div>
				{/if}
			</form>

			{#if currentForm?.security_question}
				<div transition:slide class="flex w-full flex-col gap-4">
					<div class="w-full rounded-lg border border-line bg-surface-sunken/80 p-4">
						<div class="text-xs font-semibold tracking-wider text-caramel uppercase">
							Security Question
						</div>
						<div class="mt-1 text-base leading-relaxed text-cream">
							{currentForm.security_question}
						</div>
					</div>

					<form
						method="POST"
						action="?/verify_request"
						class="flex w-full flex-col gap-4"
						use:enhance
					>
						<input type="hidden" name="username" value={currentForm?.username || ''} />

						<FormInput
							id="answer"
							name="answer"
							label="Answer"
							required
							value=""
							autocomplete="off"
						/>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<FormInput
								id="new_password"
								name="new_password"
								label="New password"
								type="password"
								minlength={8}
								required
								autocomplete="new-password"
							/>

							<FormInput
								id="confirm_password"
								name="confirm_password"
								label="Confirm password"
								type="password"
								minlength={8}
								required
								autocomplete="new-password"
							/>
						</div>

						<BasicButton type="submit">Reset Password</BasicButton>
					</form>
				</div>
			{/if}

			{#if currentForm?.error}
				<div
					class="w-full rounded-lg border-2 border-danger-line bg-danger-deep px-4 py-3 text-center text-sm text-cream"
					role="alert"
				>
					{currentForm.error}
				</div>
			{/if}

			{#if currentForm?.success}
				<div
					class="w-full rounded-lg border-2 border-success-line bg-success px-4 py-3 text-center text-sm text-cream"
					role="status"
				>
					{currentForm.success}
				</div>
			{/if}

			<div class="pt-1 text-center">
				<a href="/login" class="text-sm text-caramel underline-offset-4 hover:underline">
					Already know your password?
				</a>
			</div>
		</div>
	</div>
</div>