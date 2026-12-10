<script lang="ts">
	import { enhance } from '$app/forms';

	import PageHeader from '$lib/components/text/PageHeader.svelte';
	import FormInput from '$lib/components/inputs/FormInput.svelte';
	import BasicButton from '$lib/components/inputs/BasicButton.svelte';

	const SECURITY_QUESTIONS = [
		'What was the name of your first pet?',
		'What city were you born in?',
		'What was your childhood nickname?',
		'What is the name of your elementary school?',
		'What is your favorite coffee drink?'
	];

	let { data, form } = $props();

	type ActionData = {
		intent?: string;
		error?: string;
		success?: string;
		filename?: string;
		mimeType?: string;
		content?: string;
	} | null;

	const actionData = $derived(form as ActionData);

	const initialSavedQuestion = $derived(data.profile.securityQuestion || '');

	let selectedQuestion = $derived(
		initialSavedQuestion && SECURITY_QUESTIONS.includes(initialSavedQuestion)
			? initialSavedQuestion
			: initialSavedQuestion
				? '__custom__'
				: SECURITY_QUESTIONS[0]
	);

	let customQuestion = $derived(
		initialSavedQuestion && !SECURITY_QUESTIONS.includes(initialSavedQuestion)
			? initialSavedQuestion
			: ''
	);

	const effectiveQuestion = $derived(
		selectedQuestion === '__custom__' ? customQuestion : selectedQuestion
	);

	// Export filter & sort state
	let exportDateFrom = $state('');
	let exportDateTo = $state('');
	let exportSortBy = $state('newest');

	let clearConfirmation = $state('');
	let deleteConfirmation = $state('');

	function triggerDownload(content: string, filename: string, mimeType: string) {
		const blob = new Blob([content], { type: mimeType });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = filename;
		document.body.appendChild(link);
		link.click();
		link.remove();
		URL.revokeObjectURL(url);
	}
</script>

<PageHeader pageTitle="Settings" description="Manage your account, security, and saved batch data" />

<div class="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
	<!-- Unified Account Management Card -->
	<section class="flex flex-col justify-between rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
		<div class="space-y-8">
			<!-- Header & Overview -->
			<div>
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div>
						<h2 class="text-2xl font-semibold text-caramel">Account Management</h2>
						<p class="mt-1 text-sm text-cream/70">
							View your profile details, update your username, password, or recovery question.
						</p>
					</div>
					<form
						method="POST"
						action="?/logout"
						use:enhance={({ cancel }) => {
							if (!confirm('Sign out of KafeIn? You will need to sign back in to access your saved history.')) {
								cancel();
							}
						}}
					>
						<BasicButton type="submit" variant="secondary">Log out</BasicButton>
					</form>
				</div>

				<dl class="mt-5 grid grid-cols-1 gap-3 rounded-lg border border-[#6e4833] bg-[#362016]/70 p-4 sm:grid-cols-2">
					<div>
						<dt class="text-xs tracking-wide text-cream/60 uppercase">Username</dt>
						<dd class="mt-0.5 font-mono text-lg text-cream">{data.profile.username}</dd>
					</div>
					<div>
						<dt class="text-xs tracking-wide text-cream/60 uppercase">Member Since</dt>
						<dd class="mt-0.5 text-lg text-cream">{data.profile.memberSince}</dd>
					</div>
				</dl>
			</div>

			<!-- Change Username -->
			<div class="border-t border-[#6e4833]/70 pt-6">
				<h3 class="text-xl font-semibold text-caramel">Change Username</h3>
				<p class="mt-1 text-sm text-cream/70">
					Pick a new name for your account. Confirm it with your current password.
				</p>

				{#if actionData?.intent === 'username' && actionData?.error}
					<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream" role="alert">
						{actionData.error}
					</p>
				{/if}
				{#if actionData?.intent === 'username' && actionData?.success}
					<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream" role="status">
						{actionData.success}
					</p>
				{/if}

				<form method="POST" action="?/changeUsername" class="mt-4 flex flex-col gap-4" use:enhance>
					<FormInput
						id="username"
						name="username"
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
			</div>

			<!-- Change Password -->
			<div class="border-t border-[#6e4833]/70 pt-6">
				<h3 class="text-xl font-semibold text-caramel">Change Password</h3>
				<p class="mt-1 text-sm text-cream/70">
					Changing your password signs out active sessions on other browsers.
				</p>

				{#if actionData?.intent === 'password' && actionData?.error}
					<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream" role="alert">
						{actionData.error}
					</p>
				{/if}
				{#if actionData?.intent === 'password' && actionData?.success}
					<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream" role="status">
						{actionData.success}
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
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<FormInput
							id="newPassword"
							name="newPassword"
							type="password"
							label="New Password"
							autocomplete="new-password"
							minlength={8}
							required
						/>
						<FormInput
							id="confirmPassword"
							name="confirmPassword"
							type="password"
							label="Confirm New Password"
							autocomplete="new-password"
							minlength={8}
							required
						/>
					</div>
					<div>
						<BasicButton type="submit">Change Password</BasicButton>
					</div>
				</form>
			</div>

			<!-- Change Security Question -->
			<div class="border-t border-[#6e4833]/70 pt-6">
				<h3 class="text-xl font-semibold text-caramel">Change Security Question</h3>
				<p class="mt-1 text-sm text-cream/70">
					Used to recover your account if you forget your password. Confirm with your current password first.
				</p>

				{#if actionData?.intent === 'securityQuestion' && actionData?.error}
					<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream" role="alert">
						{actionData.error}
					</p>
				{/if}
				{#if actionData?.intent === 'securityQuestion' && actionData?.success}
					<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream" role="status">
						{actionData.success}
					</p>
				{/if}

				<form
					method="POST"
					action="?/changeSecurityQuestion"
					class="mt-4 flex flex-col gap-4"
					use:enhance
				>
					<FormInput
						id="securityCurrentPassword"
						name="currentPassword"
						type="password"
						label="Current Password"
						autocomplete="current-password"
						required
					/>

					<div class="flex flex-col gap-1.5">
						<label for="securityQuestionSelect" class="text-sm font-medium text-cream/90">
							Security Question
						</label>
						<select
							id="securityQuestionSelect"
							bind:value={selectedQuestion}
							class="w-full rounded-lg border-2 border-[#6e4833] bg-[#362016] px-3.5 py-2.5 text-sm text-cream focus:border-caramel focus:outline-none"
						>
							{#each SECURITY_QUESTIONS as question (question)}
								<option value={question}>{question}</option>
							{/each}
							<option value="__custom__">Write a custom question...</option>
						</select>

						<input type="hidden" name="securityQuestion" value={effectiveQuestion} />
					</div>

					{#if selectedQuestion === '__custom__'}
						<FormInput
							id="customSecurityQuestion"
							name="customSecurityQuestion"
							label="Custom Security Question"
							bind:value={customQuestion}
							minlength={5}
							maxlength={160}
							required
						/>
					{/if}

					<FormInput
						id="securityAnswer"
						name="securityAnswer"
						label="New Security Answer"
						placeholder="Enter your answer"
						autocomplete="off"
						required
					/>

					<div>
						<BasicButton type="submit">Update Security Question</BasicButton>
					</div>
				</form>
			</div>
		</div>
	</section>

	<!-- Data Export & History Management Card -->
	<section class="flex flex-col justify-between rounded-xl border-2 border-[#6e4833] bg-[#4a2e20] p-6">
		<div class="space-y-8">
			<div>
				<h2 class="text-2xl font-semibold text-caramel">Data Export & History Management</h2>
				<p class="mt-1 text-sm text-cream/70">
					Download your saved SCG evaluations for records or reset your stored history.
				</p>

				<div class="mt-5 rounded-lg border border-[#6e4833] bg-[#362016]/70 p-4">
					<div class="flex items-center justify-between">
						<span class="text-xs tracking-wide text-cream/60 uppercase">Saved Recommendations</span>
						<span class="font-mono text-xl font-bold text-caramel">
							{data.historyCount ?? 0}
						</span>
					</div>
				</div>
			</div>

			<!-- Export History -->
			<div class="border-t border-[#6e4833]/70 pt-6">
				<h3 class="text-xl font-semibold text-caramel">Export Recommendation History</h3>
				<p class="mt-1 text-sm text-cream/70">
					Filter by date range or choose how records are ordered before downloading.
				</p>

				{#if (actionData?.intent === 'exportCsv' || actionData?.intent === 'exportJson') && actionData?.error}
					<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream" role="alert">
						{actionData.error}
					</p>
				{/if}
				{#if (actionData?.intent === 'exportCsv' || actionData?.intent === 'exportJson') && actionData?.success}
					<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream" role="status">
						{actionData.success}
					</p>
				{/if}

				<!-- Filter & Sort Controls -->
				<div class="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-[#6e4833] bg-[#362016]/70 p-4 sm:grid-cols-3">
					<div class="flex flex-col gap-1.5">
						<label for="exportDateFrom" class="text-xs tracking-wide text-cream/75 uppercase">
							From Date
						</label>
						<input
							id="exportDateFrom"
							type="date"
							bind:value={exportDateFrom}
							max={exportDateTo || undefined}
							class="w-full rounded-lg border-2 border-[#6e4833] bg-[#2b1810] px-3 py-2 text-sm text-cream focus:border-caramel focus:outline-none"
						/>
					</div>

					<div class="flex flex-col gap-1.5">
						<label for="exportDateTo" class="text-xs tracking-wide text-cream/75 uppercase">
							To Date
						</label>
						<input
							id="exportDateTo"
							type="date"
							bind:value={exportDateTo}
							min={exportDateFrom || undefined}
							class="w-full rounded-lg border-2 border-[#6e4833] bg-[#2b1810] px-3 py-2 text-sm text-cream focus:border-caramel focus:outline-none"
						/>
					</div>

					<div class="flex flex-col gap-1.5">
						<label for="exportSortBy" class="text-xs tracking-wide text-cream/75 uppercase">
							Sort By
						</label>
						<select
							id="exportSortBy"
							bind:value={exportSortBy}
							class="w-full rounded-lg border-2 border-[#6e4833] bg-[#2b1810] px-3 py-2 text-sm text-cream focus:border-caramel focus:outline-none"
						>
							<option value="newest">Date: Newest First</option>
							<option value="oldest">Date: Oldest First</option>
							<option value="score_desc">Suitability Score: High to Low</option>
							<option value="score_asc">Suitability Score: Low to High</option>
							<option value="batch_asc">Batch Name: A–Z</option>
						</select>
					</div>

					{#if exportDateFrom || exportDateTo || exportSortBy !== 'newest'}
						<div class="sm:col-span-3 flex justify-end">
							<button
								type="button"
								onclick={() => {
									exportDateFrom = '';
									exportDateTo = '';
									exportSortBy = 'newest';
								}}
								class="cursor-pointer text-xs font-medium text-caramel underline-offset-4 hover:underline"
							>
								Reset filter & sort
							</button>
						</div>
					{/if}
				</div>

				<div class="mt-4 flex flex-wrap gap-3">
					<form
						method="POST"
						action="?/exportCsv"
						use:enhance={() => {
							return async ({ result, update }) => {
								await update();
								const payload =
									result.type === 'success' ? (result.data as ActionData) : null;
								if (payload?.content && payload?.filename) {
									triggerDownload(
										payload.content,
										payload.filename,
										payload.mimeType ?? 'text/csv;charset=utf-8'
									);
								}
							};
						}}
					>
						<input type="hidden" name="dateFrom" value={exportDateFrom} />
						<input type="hidden" name="dateTo" value={exportDateTo} />
						<input type="hidden" name="sortBy" value={exportSortBy} />
						<BasicButton type="submit">Export as CSV</BasicButton>
					</form>

					<form
						method="POST"
						action="?/exportJson"
						use:enhance={() => {
							return async ({ result, update }) => {
								await update();
								const payload =
									result.type === 'success' ? (result.data as ActionData) : null;
								if (payload?.content && payload?.filename) {
									triggerDownload(
										payload.content,
										payload.filename,
										payload.mimeType ?? 'application/json;charset=utf-8'
									);
								}
							};
						}}
					>
						<input type="hidden" name="dateFrom" value={exportDateFrom} />
						<input type="hidden" name="dateTo" value={exportDateTo} />
						<input type="hidden" name="sortBy" value={exportSortBy} />
						<BasicButton type="submit" variant="secondary">Export as JSON</BasicButton>
					</form>
				</div>
			</div>

			<!-- Clear All History -->
			<div class="border-t border-[#6e4833]/70 pt-6">
				<h3 class="text-xl font-semibold text-[#f29b94]">Clear Saved History</h3>
				<p class="mt-1 text-sm text-cream/70">
					Permanently delete all saved recommendations and uploaded batch thumbnails while keeping your account.
				</p>

				{#if actionData?.intent === 'clearHistory' && actionData?.error}
					<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream" role="alert">
						{actionData.error}
					</p>
				{/if}
				{#if actionData?.intent === 'clearHistory' && actionData?.success}
					<p class="mt-3 rounded-lg border-2 border-[#4a7c59] bg-[#34593f] p-3 text-sm text-cream" role="status">
						{actionData.success}
					</p>
				{/if}

				<form
					method="POST"
					action="?/clearHistory"
					class="mt-4 flex flex-col gap-4"
					use:enhance={() => {
						return async ({ update }) => {
							clearConfirmation = '';
							await update();
						};
					}}
				>
					<FormInput
						id="clearConfirmation"
						name="confirmation"
						label="Type CLEAR to confirm"
						placeholder="CLEAR"
						autocomplete="off"
						bind:value={clearConfirmation}
						required
					/>
					<div>
						<BasicButton
							type="submit"
							variant="danger"
							disabled={clearConfirmation.trim() !== 'CLEAR' || (data.historyCount ?? 0) === 0}
						>
							Clear All History
						</BasicButton>
					</div>
				</form>
			</div>
		</div>
	</section>

	<!-- Danger Zone: Delete Account -->
	<section class="rounded-xl border-2 border-[#8c3b32] bg-[#4a2e20] p-6 xl:col-span-2">
		<h2 class="text-2xl font-semibold text-[#f29b94]">Delete Account</h2>
		<p class="mt-1 text-sm text-cream/70">
			This permanently deletes your account, your saved recommendations, and your uploaded photos. This cannot
			be undone.
		</p>

		{#if actionData?.intent === 'delete' && actionData?.error}
			<p class="mt-3 rounded-lg border-2 border-[#8c3b32] bg-[#5e251f] p-3 text-sm text-cream" role="alert">
				{actionData.error}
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
				name="confirmation"
				label="Type DELETE to confirm"
				placeholder="DELETE"
				autocomplete="off"
				bind:value={deleteConfirmation}
				required
			/>
			<div>
				<BasicButton
					type="submit"
					variant="danger"
					class="w-full"
					disabled={deleteConfirmation.trim() !== 'DELETE'}
				>
					Delete My Account
				</BasicButton>
			</div>
		</form>
	</section>
</div>