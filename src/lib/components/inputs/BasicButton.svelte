<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		children?: Snippet;
		colorOverride?: string;
		additionalClass?: string;
		variant?: 'primary' | 'secondary' | 'danger' | 'success';
	}

	let {
		children,
		colorOverride,
		additionalClass = '',
		variant = 'primary',
		class: className = '', 
		...rest 
	}: Props = $props();

	const variantClasses = {
		primary:
			'border-caramel bg-caramel text-surface-deep enabled:hover:bg-caramel-soft enabled:hover:border-caramel-soft',
		secondary:
			'border-line bg-surface text-cream enabled:hover:bg-surface-raised enabled:hover:border-line-strong',
		danger:
			'border-danger-line bg-danger-deep text-cream enabled:hover:bg-danger-raised enabled:hover:border-danger-line-bright',
		success:
			'border-success-line bg-success text-cream enabled:hover:bg-success-raised enabled:hover:border-success-bright'
	};
</script>

<button
	{...rest}
	class={[
		'flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-6 py-2.5 text-center font-serif text-[1.05rem] font-semibold shadow-sm transition-all duration-200',
		'enabled:active:scale-[0.98]',
		'disabled:cursor-not-allowed disabled:border-line-muted/40 disabled:bg-surface-sunken disabled:text-cream/40 disabled:shadow-none',
		colorOverride ?? variantClasses[variant],
		additionalClass,
		className
	]}
>
	{@render children?.()}
</button>