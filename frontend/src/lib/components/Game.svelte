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

    const CAR_WIDTH = 128;
    const CAR_HEIGHT = 128;

    // Placement of the car
    let carCol = $state(1);
    let carRow = 15;
    let carSprite = $state(0);

    // Sounds
    let CRASH_SOUND: object;
    let BOOST_SOUND: object;
    let DIAMOND_SOUND: object;
    let VROUM_SOUND: object;

    let currentSpriteChangeTimeout : number;
    let obstacles: { row: number; col: number; type: 'diamond' | 'baby', state: boolean}[] = $state([]);
    let running = $state(false);
    let TICK = $state(200);
    let gameLoopId: ReturnType<typeof setTimeout>;
    let score = $state(0);
    let sleep = $state(false);

    let gameFrames: number[][][] = [];

    function updateGame() {
        obstacles = obstacles
            .map(o => ({ ...o, row: o.row + 1 }))
            .filter(o => o.row < ROWS + 1);

        // Probability of new obstacles
        if (!sleep) {
            if (Math.random() < 0.3) {
                obstacles.push({
                    row: 0,
                    col: Math.floor(Math.random() * 3),
                    type: Math.random() < 0.5 ? 'diamond' : 'baby',
                    state: true
                });
            } else if (Math.random() < 0.15) {
                const [a, b] = [0, 1, 2].sort(() => Math.random() - 0.5);
                obstacles.push({
                    row: 0,
                    col: a,
                    type: Math.random() < 0.5 ? 'diamond' : 'baby',
                    state: true
                });
                obstacles.push({
                    row: 0,
                    col: b,
                    type: Math.random() < 0.5 ? 'diamond' : 'baby',
                    state: true
                });
            }
        }

        sleep = !sleep;

        if (obstacles.some(o => o.row === carRow && o.col === carCol)) {
            if (obstacles.some(o => o.row === carRow && o.col === carCol && o.type === 'baby')) {
                // Baby hit
                score -= 2;
                carSprite = -1;
                TICK = 250;
                clearTimeout(currentSpriteChangeTimeout);
                currentSpriteChangeTimeout = setTimeout(() => {
                    carSprite = 0;
                    TICK = 200;
                }, 3000);

                CRASH_SOUND.pause();
                CRASH_SOUND.currentTime = 0;
                BOOST_SOUND.pause();
                BOOST_SOUND.currentTime = 0;
                VROUM_SOUND.play();
                CRASH_SOUND.play();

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

                DIAMOND_SOUND.pause();
                DIAMOND_SOUND.currentTime = 0;
                DIAMOND_SOUND.play();
                VROUM_SOUND.pause();
                BOOST_SOUND.play();
                BOOST_SOUND.onended = () => {
                    VROUM_SOUND.play();
                }

                carSprite = 1;
                TICK = Math.max(TICK / 1.5, 50);
                clearTimeout(currentSpriteChangeTimeout);
                currentSpriteChangeTimeout = setTimeout(() => {
                    carSprite = 0;
                    TICK = 200;
                }, 3000);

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

    function startGameLoop() {
        if (gameLoopId) clearTimeout(gameLoopId);

        function loop() {
            if (running) {
                updateGame();
            }

            gameLoopId = setTimeout(loop, TICK);
        }

        loop();
    }

    function stopGameLoop() {
        clearTimeout(gameLoopId);
    }

    onMount(() => {
        CRASH_SOUND = new Audio('/assets/crash.wav');
        BOOST_SOUND = new Audio('/assets/vroum-boost.wav');
        DIAMOND_SOUND = new Audio('/assets/diamond.wav');
        VROUM_SOUND = new Audio('/assets/vroum.wav');
        VROUM_SOUND.loop = true;

        if (!browser) return;

        startGameLoop();

        window.addEventListener('keydown', onKey);
        window.addEventListener('start', () => {
            if (!running) {
                running = true;
            }
        });
    });

    onDestroy(() => {
        if (browser) {
            stopGameLoop();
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
                   onClick="{() => {
                       running = true;
                       VROUM_SOUND.play();
                   }}"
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
                left: {carCol * (GAME_WIDTH / COLS) + (GAME_WIDTH / COLS) / 2 - CAR_WIDTH / 2}px;
                top: {carRow * (GAME_HEIGHT / ROWS) + (GAME_HEIGHT / ROWS) / 2 - CAR_HEIGHT / 2}px;
                z-index: 5;
            "
        >
            <Car sprite={carSprite} />
        </div>
    </div>
</div>