<script lang="ts">
	import './layout.css';

	import type { Snippet } from 'svelte';

	let { children } = $props<{ children: Snippet }>();
</script>

{@render children()}
