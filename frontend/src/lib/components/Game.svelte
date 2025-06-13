<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import Car from "$lib/components/Car.svelte";
    import Diamond from "$lib/components/Diamond.svelte";
    import Baby from "$lib/components/Baby.svelte";
    import { browser } from '$app/environment';
    import Start from "$lib/components/Start.svelte";

    // Game dimensions
    const GAME_WIDTH = 360;
    const GAME_HEIGHT = 640/2;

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
    let {runningState} = $props();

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
        const frameSize = carRow + 1;
        const frame = Array(frameSize).fill(0).map(() => Array(COLS).fill(0));

        for (const obstacle of obstacles) {
            if (obstacle.row < frameSize) {
                frame[obstacle.row][obstacle.col] = obstacle.type_int;
            }
        }

        frame[carRow][carCol] = 1;

        gameFrames.push(frame);

        if (gameFrames.length > 0 && gameFrames.length % 10 === 0) {
            // saveFramesToLocalStorage();
            saveFramesToIndexedDB();
        }
    }

    function saveFramesToLocalStorage() {
        if (!browser) return;

        const framesJson = JSON.stringify(gameFrames);
        localStorage.setItem('gameFrames', framesJson);
    }

    function saveFramesToIndexedDB() {
        if (!browser) return;

        const request = indexedDB.open('gameFramesDB', 1);

        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains('frames')) {
                db.createObjectStore('frames', { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            const transaction = db.transaction('frames', 'readwrite');
            const store = transaction.objectStore('frames');

            gameFrames.forEach((frame, index) => {
                store.put({ id: index, frame });
            });

            transaction.oncomplete = () => {
                console.log('Frames saved to IndexedDB');
            };
        };

        request.onerror = (event) => {
            console.error('Error saving frames to IndexedDB:', event);
        };
    }

    function onKey(e: KeyboardEvent) {
        if (!browser || !runningState) return;
        if (e.key === 'ArrowLeft' && carCol > 0) carCol--;
        else if (e.key === 'ArrowRight' && carCol < 2) carCol++;
    }

    onMount(() => {
        if (!browser) return;
        gameInterval = setInterval(() => {
            if (runningState) updateGame();
        }, TICK);

        window.addEventListener('keydown', onKey);
        window.addEventListener('start', () => {
            if (!runningState) {
                runningState = true;
                
            }
        });
    });

    onDestroy(() => {
        if (browser) {
            clearInterval(gameInterval);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('start', () => {
                if (!runningState) {
                    runningState = true;
                }
            });
        }
    });
</script>

<div class="flex flex-1 items-end justify-center min-w-screen bg-black">
    <!-- {#if !runningState}
        <div class="fixed inset-0 flex items-center justify-center z-10">
            <Start class="font-press bg-purple-950 hover:bg-amber-800 text-white py-3 px-6 rounded-lg font-bold text-xl shadow-lg transition-all"
                   onClick="{() => runningState = true}"
            />
        </div>
    {/if} -->
    <div class="fixed top-10 left-10 text-white font-press">
        Score Joueur : {String(score).padStart(2, '0')}
    </div>
    <div
            class="relative overflow-hidden bg-gray-900 rounded-2xl shadow-2xl"
            style="width: 360px; height: 340px;"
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