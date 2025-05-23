<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import Car from "$lib/components/Car.svelte";
    import Diamond from "$lib/components/Diamond.svelte";
    import Baby from "$lib/components/Baby.svelte";
    import { browser } from '$app/environment';

    let width = 0;
    let height = 0;
    let carCol = 1;
    let carRow = 3;
    let obstacles: { row: number; col: number; type: 'diamond' | 'baby' }[] = [];
    let running = true;
    const TICK = 500;
    let gameInterval: ReturnType<typeof setInterval>;

    function updateGame() {
        obstacles = obstacles
            .map(o => ({ ...o, row: o.row + 1 }))
            .filter(o => o.row < 4);

        if (Math.random() < 0.3) {
            obstacles.push({
                row: 0,
                col: Math.floor(Math.random() * 3),
                type: Math.random() < 0.5 ? 'diamond' : 'baby'
            });
        }

        if (obstacles.some(o => o.row === carRow && o.col === carCol)) {
            running = false;
            console.log('Game Over');
        }
    }

    function onKey(e: KeyboardEvent) {
        if (!browser) return;
        if (e.key === 'ArrowLeft' && carCol > 0) carCol--;
        else if (e.key === 'ArrowRight' && carCol < 2) carCol++;
    }

    function handleResize() {
        if (!browser) return;
        width = window.innerWidth;
        height = window.innerHeight;
    }

    onMount(() => {
        if (!browser) return;
        handleResize();
        gameInterval = setInterval(() => {
            if (running) updateGame();
        }, TICK);

        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', handleResize);
    });

    onDestroy(() => {
        if (browser) {
            clearInterval(gameInterval);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', handleResize);
        }
    });
</script>

<div class="relative w-screen h-screen bg-black overflow-hidden">
    <!-- Voiture -->
    <div
            class="absolute transition-left transition-top"
            style="left: {carCol * (width / 3)}px; top: {carRow * (height / 4)}px;"
    >
        <Car />
    </div>

    <!-- Obstacles -->
    {#each obstacles as { row, col, type }}
        <div
                class="absolute transition-left transition-top"
                style="left: {col * (width / 3)}px; top: {row * (height / 4)}px;"
        >
            {#if type === 'diamond'}
                <Diamond />
            {:else}
                <Baby />
            {/if}
        </div>
    {/each}
</div>