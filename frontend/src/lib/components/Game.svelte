<script lang="ts">
    import { onMount } from 'svelte';
    import Car from "$lib/components/Car.svelte";
    import Diamond from "$lib/components/Diamond.svelte";
    import Baby from "$lib/components/Baby.svelte";

    let width = 0;
    let height = 0;
    let carCol = 1;
    let carRow = 3;
    let obstacles: { row: number; col: number; type: 'diamond' | 'baby' }[] = [];
    let running = true;
    let animationId: number;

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

            // todo: score -1
        }
        console.log(obstacles)
    }

    function gameLoop() {
        if (!running) return;
        updateGame();
        animationId = requestAnimationFrame(gameLoop);
    }

    function handleResize() {
        width = window.innerWidth;
        height = window.innerHeight;
    }

    onMount(() => {
        handleResize();
        animationId = requestAnimationFrame(gameLoop);

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft' && carCol > 0) carCol--;
            else if (e.key === 'ArrowRight' && carCol < 2) carCol++;
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', handleResize);

        return () => {
            cancelAnimationFrame(animationId);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', handleResize);
        };
    });
</script>

<div class="w-screen h-screen bg-black">
    <div
            class="absolute"
            style="left: {carCol * (width/3)}px; top: {carRow * (height/4)}px;"
    >
        <Car />
    </div>

    {#each obstacles as { row, col, type }}
        <div
                class="absolute"
                style="left: {col * (width/3)}px; top: {row * (height/4)}px;"
        >
            {#if (type === 'diamond')}
                <Diamond />
            {:else}
                <Baby />
            {/if}
        </div>
    {/each}
</div>