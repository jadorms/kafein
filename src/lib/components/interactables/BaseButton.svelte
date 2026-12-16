<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { HTMLButtonAttributes } from 'svelte/elements';

    type Variant =
        | 'ground'
        | 'espresso'
        | 'hazelnut'
        | 'mocha'
        | 'milk'
        | 'cream'
        | 'oat'
        | 'almond'
        | 'slate'
        | 'berry'
        | 'spice'
        | 'caramel'
        | 'matcha'
        | 'navy'
        | 'lavender';

    const palettes: Record<Variant, string> = {
        ground: 'bg-ground text-ink hover:border-line-strong',
        espresso: 'bg-espresso text-ink hover:border-line-strong',
        hazelnut: 'bg-hazelnut text-ink hover:border-line-strong',
        mocha: 'bg-mocha text-ink hover:border-line-strong',
        milk: 'bg-surface text-ink hover:border-mocha',
        cream: 'bg-surface-sunken text-ink hover:border-mocha',
        oat: 'bg-surface-deep text-ink hover:border-mocha',
        almond: 'bg-ground text-ink hover:border-mocha',
        slate: 'bg-slate text-ink hover:border-mocha',
        berry: 'bg-berry text-ink hover:border-line-strong',
        spice: 'bg-spice text-ink hover:border-line-strong',
        caramel: 'bg-caramel text-ink hover:border-mocha',
        matcha: 'bg-matcha text-ink hover:border-line-strong',
        navy: 'bg-navy text-ink hover:border-line-strong',
        lavender: 'bg-lavender text-ink hover:border-mocha'
    };

    interface Props extends HTMLButtonAttributes {
        children?: Snippet;
        palette?: Variant;
    }

    let {
        children,
        palette = 'ground',
        class: className = '',
        ...restProps
    }: Props = $props();
</script>

<button
    class={[
        palettes[palette],
        'flex items-center gap-1 rounded-md border border-transparent px-4 py-2 transition',
        className
    ]}
    {...restProps}
>
    {@render children?.()}
</button>