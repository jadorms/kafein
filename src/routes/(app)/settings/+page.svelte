<script lang="ts">
	import { enhance } from '$app/forms';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import FormInput from '$lib/components/inputs/FormInput.svelte';
	import BasicButton from '$lib/components/inputs/BasicButton.svelte';

	let { data, form } = $props();

	type ActionData = { intent?: string; error?: string; success?: string } | null;
	const actionData = $derived(form as ActionData);
</script>

<PageHeader pageTitle="Settings" description="Manage your account and security" />

<div class="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
	<!-- Account overview -->
	<section class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
		<h2 class="text-2xl font-semibold text-caramel">Account</h2>
		<dl class="mt-4 space-y-3 text-cream">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<dt class="text-sm tracking-wide text-cream/60 uppercase">Username</dt>
				<dd class="font-mono text-lg">{data.profile.username}</dd>
			</div>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<dt class="text-sm tracking-wide text-cream/60 uppercase">Member since</dt>
				<dd class="text-lg">{data.profile.memberSince}</dd>
			</div>
		</dl>

		<form method="POST" action="?/logout" class="mt-6">
			<BasicButton type="submit" variant="secondary">Log out</BasicButton>
		</form>
	</section>

	<!-- Username -->
	<section class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
		<h2 class="text-2xl font-semibold text-caramel">Change Username</h2>
		<p class="mt-1 text-sm text-cream/70">Pick a new name for your account. Confirm it with your password.</p>

		{#if actionData?.intent === 'username' && actionData?.error}
			<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm" role="alert">
				{actionData?.error}
			</p>
		{/if}
		{#if actionData?.intent === 'username' && actionData?.success}
			<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm" role="status">
				{actionData?.success}
			</p>
		{/if}

		<form method="POST" action="?/changeUsername" class="mt-4 flex flex-col gap-4" use:enhance>
			<FormInput
				id="username"
				label="New Username"
				value={data.profile.username}
				autocomplete="username"
				minlength={3}
				maxlength={32}
				required
			/>
			<FormInput
				id="usernameCurrentPassword"
				name="currentPassword"
				type="password"
				label="Current Password"
				autocomplete="current-password"
				required
			/>
			<div>
				<BasicButton type="submit">Update Username</BasicButton>
			</div>
		</form>
	</section>

	<!-- Password -->
	<section class="rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
		<h2 class="text-2xl font-semibold text-caramel">Change Password</h2>
		<p class="mt-1 text-sm text-cream/70">Changing your password signs out other browsers.</p>

		{#if actionData?.intent === 'password' && actionData?.error}
			<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm" role="alert">
				{actionData?.error}
			</p>
		{/if}
		{#if actionData?.intent === 'password' && actionData?.success}
			<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm" role="status">
				{actionData?.success}
			</p>
		{/if}

		<form method="POST" action="?/changePassword" class="mt-4 flex flex-col gap-4" use:enhance>
			<FormInput
				id="passwordCurrentPassword"
				name="currentPassword"
				type="password"
				label="Current Password"
				autocomplete="current-password"
				required
			/>
			<FormInput
				id="newPassword"
				type="password"
				label="New Password"
				autocomplete="new-password"
				minlength={8}
				required
			/>
			<FormInput
				id="confirmPassword"
				type="password"
				label="Confirm New Password"
				autocomplete="new-password"
				minlength={8}
				required
			/>
			<div>
				<BasicButton type="submit">Change Password</BasicButton>
			</div>
		</form>
	</section>

	<!-- Danger zone -->
	<section class="rounded-xl border-2 border-[#8c3b32] bg-[#4a2e20] p-6 xl:col-span-2">
		<h2 class="text-2xl font-semibold text-[#f29b94]">Delete Account</h2>
		<p class="mt-1 text-sm text-cream/70">
			This permanently deletes your account, your saved recommendations and your uploaded photos. This cannot
			be undone.
		</p>

		{#if actionData?.intent === 'delete' && actionData?.error}
			<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm" role="alert">
				{actionData?.error}
			</p>
		{/if}

		<form
			method="POST"
			action="?/deleteAccount"
			class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end"
			use:enhance
		>
			<FormInput
				id="deletePassword"
				name="password"
				type="password"
				label="Password"
				autocomplete="current-password"
				required
			/>
			<FormInput
				id="confirmation"
				label="Type DELETE to confirm"
				placeholder="DELETE"
				autocomplete="off"
				required
			/>
			<div>
				<BasicButton type="submit" variant="danger" class="w-full">Delete My Account</BasicButton>
			</div>
		</form>
	</section>
</div>
