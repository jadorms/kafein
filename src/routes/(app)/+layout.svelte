<script lang="ts">
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';	

	// Logo Icons
	import CoffeeIcon from '@iconify-svelte/mdi/coffee';

	// Tab Icons
	import HomeIcon from '@iconify-svelte/mdi/home';
	import SparklesIcon from '@iconify-svelte/mdi/sparkles';
	import HistoryIcon from '@iconify-svelte/mdi/history';
	import ImageIcon from '@iconify-svelte/mdi/image-multiple';
	import HelpIcon from '@iconify-svelte/mdi/help';
	import GuideIcon from '@iconify-svelte/mdi/book-open-page-variant';
	import InformationIcon from '@iconify-svelte/mdi/information';
	import CogIcon from '@iconify-svelte/mdi/cog';
	import DatabaseIcon from '@iconify-svelte/mdi/database';
	import DatasetIcon from '@iconify-svelte/mdi/folder-multiple-image';
	import ShieldAccountIcon from '@iconify-svelte/mdi/shield-account';

	// Minimize Bar Icons
	import ArrowCollapseLeftIcon from '@iconify-svelte/mdi/arrow-collapse-left';
	import ArrowExpandRightIcon from '@iconify-svelte/mdi/arrow-expand-right';
	import UserCircleIcon from '@iconify-svelte/mdi/user-circle';
	// import LogoutIcon from '@iconify-svelte/mdi/logout';
	import NavigationTab from '$lib/components/layout/NavigationTab.svelte';

	let { data, children } = $props();

	let navCollapsed = $state(false);

	function toggleNav() {
		navCollapsed = !navCollapsed;
	}
</script>

<!-- <svelte:head><link rel="icon" href={favicon} /></svelte:head> -->

<div
	class="flex min-h-screen flex-row overflow-x-hidden bg-hazelnut text-ink not-only:font-sans"
>
	<!-- Navigation Bar -->
	<nav
		class={[
			`flex
		w-64 flex-col gap-4 rounded-r-lg h-[calc(100vh-2rem)] fixed top-4 bottom-4 left-0 flex-none
		bg-espresso
		overflow-hidden
		p-4 text-ink transition-all`,
			(navCollapsed && 'max-w-16 items-center') || 'min-w-64'
		]}
	>
		<!-- Title -->
		<h1 class="flex items-center gap-2 align-top text-4xl font-bold">
			<CoffeeIcon class="h-8" />
			{#if !navCollapsed}
				<span transition:fade> KafeIn </span>
			{/if}
		</h1>

		<!-- Tabs -->
		<div class="flex min-h-0 flex-col justify-start gap-4 overflow-y-auto text-2xl text-ink">
			<NavigationTab href={resolve("/(app)")} label="Home" {navCollapsed}
				><HomeIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/recommend")} label="Recommend" {navCollapsed}
				><SparklesIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/history")} label="History" {navCollapsed}
				><HistoryIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/images")} label="Images" {navCollapsed}
				><ImageIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/help")} label="Help" {navCollapsed}
				><HelpIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/guide")} label="Guide" {navCollapsed}
				><GuideIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/about")} label="About" {navCollapsed}
				><InformationIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/settings")} label="Settings" {navCollapsed}
				><CogIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
			>

			{#if data.user.role === 'admin'}
				<div
					class="mt-2 flex items-center gap-2 border-t border-mocha/60 pt-3 text-[0.65rem] font-semibold tracking-[0.18em] text-ink/50 uppercase"
				>
					{#if !navCollapsed}
						<ShieldAccountIcon class="h-3.5" />
						<span transition:fade>Administration</span>
					{/if}
				</div>
				<NavigationTab href={resolve("/(app)/database")} label="Database" {navCollapsed}
					><DatabaseIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
				>
				<NavigationTab href={resolve("/(app)/dataset")} label="Dataset" {navCollapsed}
					><DatasetIcon class="h-5 w-5 text-ink-soft" /></NavigationTab
				>
			{/if}
			<!-- <NavigationTab href={resolve("/(app)/users")} label="Users" {navCollapsed}
				><UsersIcon class="h-8 text-ink-soft" /></NavigationTab
			>
			<NavigationTab href={resolve("/(app)/tools")} label="Tools" {navCollapsed}
				><ToolsIcon class="h-8 text-ink-soft" /></NavigationTab
			> -->
			<!-- <NavigationTab href={resolve("/(app)/experiments")} label="Experiments" {navCollapsed}
				><FileReportIcon class="h-8 text-ink-soft" /></NavigationTab
			> -->
		</div>

		<!-- Minimize Bar -->
		<div class={['mt-auto flex justify-between gap-4', navCollapsed && 'flex-col items-center']}>
			<!-- Log Out Button -->
			<div class="flex items-center gap-1 rounded-full" title={`${data.user.username} (${data.user.role})`}>
				<UserCircleIcon class="h-4" />
			{#if !navCollapsed}
				<span transition:fade class="truncate">{data.user.username}</span>
				<span
					class="shrink-0 rounded-full px-2 py-0.5 text-[0.6rem] font-bold tracking-wide uppercase {data.user
						.role === 'admin'
						? 'bg-matcha text-ink'
						: 'bg-mocha text-ink/70'}"
				>
					{data.user.role === 'admin' ? 'Admin' : 'User'}
				</span>
			{/if}
		</div>

			<button class="w-fit rounded-md p-2 hover:bg-mocha" onclick={toggleNav}>
				{#if navCollapsed}
					<ArrowExpandRightIcon class="h-6" />
				{:else}
					<ArrowCollapseLeftIcon class="h-6" />
				{/if}
			</button>
		</div>
	</nav>

	<!-- Main Content -->
	<main class={['m-4 ml-20 min-w-0 flex-1 rounded-lg bg-espresso text-ink p-4', !navCollapsed && 'ml-68']}>
		{@render children()}
	</main>
</div>
