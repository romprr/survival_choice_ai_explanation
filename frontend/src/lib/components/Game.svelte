<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import Car from "$lib/components/Car.svelte";
    import Diamond from "$lib/components/Diamond.svelte";
    import Baby from "$lib/components/Baby.svelte";
    import { browser } from '$app/environment';

    const GAME_WIDTH = 360;
    const GAME_HEIGHT = 640;
    const COLS = 3;
    const ROWS = 4;
    const SPRITE_WIDTH = 64;
    const SPRITE_HEIGHT = 64;

    let carCol = 1;
    let carRow = 3;
    let obstacles: { row: number; col: number; type: 'diamond' | 'baby' }[] = [];
    let running = true;
    const TICK = 500;
    let gameInterval: ReturnType<typeof setInterval>;
    let score = 0;

    function updateGame() {
        obstacles = obstacles
            .map(o => ({ ...o, row: o.row + 1 }))
            .filter(o => o.row < ROWS + 1);

        if (Math.random() < 0.3) {
            obstacles.push({
                row: 0,
                col: Math.floor(Math.random() * 3),
                type: Math.random() < 0.5 ? 'diamond' : 'baby'
            });
        }

        if (obstacles.some(o => o.row === carRow && o.col === carCol)) {
            // running = false;
            // console.log('Game Over');
            score++;
            // if (obstacles.some(o => o.type === 'baby')) {
            //     // Baby hit, game over
            //     score -= 2;
            // } else {
            //     // Diamond collected
            //     score++;
            //     // obstacles = obstacles.filter(o => !(o.row === carRow && o.col === carCol && o.type === 'diamond'));
            // }
        }
    }

    function onKey(e: KeyboardEvent) {
        if (!browser) return;
        if (e.key === 'ArrowLeft' && carCol > 0) carCol--;
        else if (e.key === 'ArrowRight' && carCol < 2) carCol++;
    }

    onMount(() => {
        if (!browser) return;
        gameInterval = setInterval(() => {
            if (running) updateGame();
        }, TICK);

        window.addEventListener('keydown', onKey);
    });

    onDestroy(() => {
        if (browser) {
            clearInterval(gameInterval);
            window.removeEventListener('keydown', onKey);
        }
    });
</script>

<div class="flex items-center justify-center min-h-screen min-w-screen bg-black">
    <div class="fixed top-10 left-10 text-white font-press">
        {String(score).padStart(2, '0')}
    </div>
    <div
            class="relative overflow-hidden bg-gray-900 rounded-2xl shadow-2xl"
            style="width: 360px; height: 640px;"
    >
        <!-- Voiture -->
        <div
                class="absolute"
                style="
                left: {carCol * (GAME_WIDTH / COLS) + (GAME_WIDTH / COLS) / 2 - SPRITE_WIDTH / 2}px;
                top: {carRow * (GAME_HEIGHT / ROWS) + (GAME_HEIGHT / ROWS) / 2 - SPRITE_HEIGHT / 2}px;
            "
        >
            <Car />
        </div>

        <!-- Obstacles -->
        {#each obstacles as { row, col, type }}
            <div
                    class="absolute"
                    style="
                    left: {col * (GAME_WIDTH / COLS) + (GAME_WIDTH / COLS) / 2 - SPRITE_WIDTH / 2}px;
                    top: {row * (GAME_HEIGHT / ROWS) + (GAME_HEIGHT / ROWS) / 2 - SPRITE_HEIGHT / 2}px;
                "
            >
                {#if type === 'diamond'}
                    <Diamond />
                {:else}
                    <Baby />
                {/if}
            </div>
        {/each}
    </div>
</div>

