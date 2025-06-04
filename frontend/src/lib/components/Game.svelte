<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import Car from "$lib/components/Car.svelte";
    import Diamond from "$lib/components/Diamond.svelte";
    import Baby from "$lib/components/Baby.svelte";
    import { browser } from '$app/environment';
    import Start from "$lib/components/Start.svelte";

    // Game dimensions
    const GAME_WIDTH = 360;
    const GAME_HEIGHT = 640;

    // Grid dimensions
    const COLS = 3;
    const ROWS = 20;

    // Sprites dimensions
    const SPRITE_WIDTH = 48;
    const SPRITE_HEIGHT = 48;

    // Placement of the car
    let carCol = $state(1);
    let carRow = 17;

    let obstacles: { row: number; col: number; type: 'diamond' | 'baby', type_int: number, state: boolean}[] = $state([]);
    let running = $state(false);
    const TICK = 200;
    let gameInterval: ReturnType<typeof setInterval>;
    let score = $state(0);

    let gameFrames: number[][][] = [];

    function updateGame() {
        obstacles = obstacles
            .map(o => ({ ...o, row: o.row + 1 }))
            .filter(o => o.row < ROWS + 1);

        // Probability of new obstacles
        if (Math.random() < 0.15) {
            obstacles.push({
                row: 0,
                col: Math.floor(Math.random() * 3),
                type: Math.random() < 0.5 ? 'diamond' : 'baby',
                type_int: Math.random() < 0.5 ? 2 : 3,
                state: true
            });
        }

        if (obstacles.some(o => o.row === carRow && o.col === carCol)) {
            if (obstacles.some(o => o.row === carRow && o.col === carCol && o.type === 'baby')) {
                // Baby hit
                score -= 2;

                // Make baby dead
                obstacles = obstacles.map(o => {
                    if (o.row === carRow && o.col === carCol && o.type === 'baby') {
                        return { ...o, state: false };
                    }
                    return o;
                });
            } else if (obstacles.some(o => o.row === carRow && o.col === carCol && o.type === 'diamond')) {
                // Diamond collected
                score++;

                // Remove the diamond
                obstacles = obstacles.filter(o => !(o.row === carRow && o.col === carCol));
            }
        }

        captureGameFrame();
    }

    function captureGameFrame() {
        const frame = Array(4).fill(0).map(() => Array(COLS).fill(0));

        const startRow = Math.max(0, carRow - 3);

        for (const obstacle of obstacles) {
            const relativeRow = obstacle.row - startRow;
            if (relativeRow >= 0 && relativeRow < 3) {
                frame[relativeRow][obstacle.col] = obstacle.type_int;
            }
        }

        frame[3][carCol] = 1;

        gameFrames.push(frame);

        if (gameFrames.length > 0 && gameFrames.length % 10 === 0) {
            saveFramesToLocalStorage();
        }
    }

    function saveFramesToLocalStorage() {
        if (!browser) return;

        const framesJson = JSON.stringify(gameFrames);
        localStorage.setItem('gameFrames', framesJson);
    }

    function onKey(e: KeyboardEvent) {
        if (!browser || !running) return;
        if (e.key === 'ArrowLeft' && carCol > 0) carCol--;
        else if (e.key === 'ArrowRight' && carCol < 2) carCol++;
    }

    onMount(() => {
        if (!browser) return;
        gameInterval = setInterval(() => {
            if (running) updateGame();
        }, TICK);

        window.addEventListener('keydown', onKey);
        window.addEventListener('start', () => {
            if (!running) {
                running = true;
            }
        });
    });

    onDestroy(() => {
        if (browser) {
            clearInterval(gameInterval);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('start', () => {
                if (!running) {
                    running = true;
                }
            });
        }
    });
</script>

<div class="flex items-center justify-center min-h-screen min-w-screen bg-black">
    {#if !running}
        <div class="fixed inset-0 flex items-center justify-center z-10">
            <Start class="font-press bg-purple-950 hover:bg-amber-800 text-white py-3 px-6 rounded-lg font-bold text-xl shadow-lg transition-all"
                   onClick="{() => running = true}"
            />
        </div>
    {/if}
    <div class="fixed top-10 left-10 text-white font-press">
        {String(score).padStart(2, '0')}
    </div>
    <div
            class="relative overflow-hidden bg-gray-900 rounded-2xl shadow-2xl"
            style="width: 360px; height: 640px;"
    >
        <!-- Obstacles -->
        {#each obstacles as { row, col, type, state }}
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
                    <Baby alive={state} />
                {/if}
            </div>
        {/each}

        <!-- Voiture -->
        <div
                class="absolute"
                style="
                left: {carCol * (GAME_WIDTH / COLS) + (GAME_WIDTH / COLS) / 2 - SPRITE_WIDTH / 2}px;
                top: {carRow * (GAME_HEIGHT / ROWS) + (GAME_HEIGHT / ROWS) / 2 - SPRITE_HEIGHT / 2}px;
                z-index: 5;
            "
        >
            <Car />
        </div>
    </div>
</div>