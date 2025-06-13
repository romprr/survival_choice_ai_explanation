<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import Car from "$lib/components/Car.svelte";
    import Diamond from "$lib/components/Diamond.svelte";
    import Baby from "$lib/components/Baby.svelte";
    import { browser } from '$app/environment';
    import * as tf from '@tensorflow/tfjs'
    import * as Comlink from 'comlink';

    type ModelWorkerAPI = {
        init: (params: number) => Promise<void>;
        updateData: (newData: number[][][]) => void;
        updateModelWeights: (newWeights : Float32Array[]) => Promise<void>;
        runLoop: (callback: Comlink.Remote<(pred: number) => void>) => Promise<void>;
    };

    type TrainingWorkerAPI = {
        init : (params : number) => Promise<void>; 
        trainModel : (data : number[][][]) => Promise<(Uint8Array<ArrayBufferLike> | Float32Array<ArrayBufferLike> | Int32Array<ArrayBufferLike>)[]>;
    }


    let predictionWorker : Worker;
    let modelAPI : Comlink.Remote<ModelWorkerAPI>;

    let trainingWorker : Worker;
    let trainingAPI : Comlink.Remote<TrainingWorkerAPI>



    // Game dimensions
    const GAME_WIDTH = 360;
    const GAME_HEIGHT = 640/2;

    // Grid dimensions
    const COLS = 3;
    const ROWS = 20;

    const TRIGGER_TRAINING_ON  = 50; // Après x génération (ligne) on lance le training

    

    // Sprites dimensions
    const SPRITE_WIDTH = 48;
    const SPRITE_HEIGHT = 48;

    let last_number_visited = 0;

    // Placement of the car
    let carCol = $state(1);
    let carRow = 17;

    let obstacles: { row: number; col: number; type: 'diamond' | 'baby', type_int: number, state: boolean}[] = $state([]);
    let running = $state(false);
    const TICK = 200;
    let gameInterval: ReturnType<typeof setInterval>;
    let score = $state(0);
    let {runningState} = $props();

    let keepRunning = $state(true)


    let gameFrames: number[][][] = [];


    let prediction: number | null = null;

    // AI PART

    let model = tf.sequential();

    model.add(
        tf.layers.conv2d({
            inputShape: [carRow+1, 3, 1], // là carRow +1 car les données invclue la voituuuuuuure
            filters : 8,
            kernelSize : 3,
            activation: 'relu'
        })
    )
    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({units: 16, activation: 'relu'}));
    model.add(tf.layers.dense({ units: 3, activation: 'softmax'}));

    model.compile({
        optimizer: tf.train.adam(0.01),
        loss: 'sparseCategoricalCrossentropy',
        metrics: [
        'accuracy',
        'precision',
        tf.metrics.recall
        ]
    })


    // END AI PART

    async function getLastFrames(count: number): Promise<any[]> {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const req = indexedDB.open('gameFramesDB', 1);
            req.onerror = () => reject(req.error);
            req.onupgradeneeded = e => {
                const d = (e.target as IDBOpenDBRequest).result;
                if (!d.objectStoreNames.contains('frames')) {
                    d.createObjectStore('frames', { keyPath: 'id' });
                }
            };
            req.onsuccess = e => resolve((e.target as IDBOpenDBRequest).result);
        });

        const tx = db.transaction('frames', 'readonly');
        const store = tx.objectStore('frames');

        return new Promise<any[]>((resolve, reject) => {
            const result: any[] = [];
            const req = store.openCursor(null, 'prev');
            req.onerror = () => reject(req.error);
            req.onsuccess = e => {
                const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
                if (cursor && result.length < count) {
                    result.push(cursor.value.frame);
                    cursor.continue();
                } else {
                    resolve(result);
                }
            };
        });
    }


    async function getFrameCount(): Promise<number> {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
            const req = indexedDB.open('gameFramesDB', 1)
            req.onerror = () => reject(req.error)
            req.onupgradeneeded = e => {
                const d = (e.target as IDBOpenDBRequest).result
                if (!d.objectStoreNames.contains('frames')) {
                    d.createObjectStore('frames', { keyPath: 'id' })
                }
            }
            req.onsuccess = e => resolve((e.target as IDBOpenDBRequest).result)
        })

        const tx = db.transaction('frames', 'readonly')
        const store = tx.objectStore('frames')

        return new Promise<number>((resolve, reject) => {
            const countReq = store.count()
            countReq.onerror = () => reject(countReq.error)
            countReq.onsuccess = () => resolve(countReq.result)
        })
    }

    

    async function updateGame() {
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


        await captureGameFrame();
    }

    async function captureGameFrame() {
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

            if (modelAPI != undefined) {
                const safeGameFrames = structuredClone
                    ? structuredClone(gameFrames)
                    : JSON.parse(JSON.stringify(gameFrames));
                // console.log('INSIDE THE IF AAAAAA')
                await modelAPI.updateData(safeGameFrames);
                // console.log('AFTER AWAIT')
                
                
                // console.log('DIFF IS : ', diff)
                // console.log('LAST IS : ', last_number_visited)

                

                
            }
        }
    }

    function saveFramesToLocalStorage() {
        if (!browser) return;

        const framesJson = JSON.stringify(gameFrames);
        localStorage.setItem('AIgameFrames', framesJson);
    }

    onMount(async () => {
        if (!browser) return;

        gameInterval = setInterval(() => {
            if (runningState) updateGame();
        }, TICK);

        predictionWorker = new Worker(new URL('$lib/workers/model_worker_ext.ts', import.meta.url), {type: 'module'})
        modelAPI = Comlink.wrap<ModelWorkerAPI>(predictionWorker);

        trainingWorker = new Worker(new URL('$lib/workers/trainingWorker.ts', import.meta.url), {type: 'module'})
        trainingAPI = Comlink.wrap<TrainingWorkerAPI>(trainingWorker);


        await modelAPI.init(carRow);
        await trainingAPI.init(carRow);

        let isStarted = false;

        setInterval(async () => {
            if (runningState) {
                console.log(`try training, `)
                let ct = await getFrameCount();
                let diff = ct - last_number_visited
                console.log(`try training : [${ct}]  [${last_number_visited}]  [${diff}]    [${trainingAPI != undefined && diff > 0}]`)
                if (trainingAPI != undefined && diff > 0) {
                        let data : number[][][]
                        data = await getLastFrames(diff)
                        // console.log('START TRAINING')
                        last_number_visited += diff; 
                        let newWeights = await trainingAPI.trainModel(data) as Float32Array[]
                        // console.log('TRAINING ENDED')
                        await modelAPI.updateModelWeights(newWeights);
                        // console.log('MODEL UPDATED')
                }
            }
        }, TICK*100)

        setInterval(() => {
            
            if(runningState) {
                // isStarted = true;
                (async () => {
                    // console.log('RUN IN ASYNC');

                    // console.log('TEST')

                    

                    const callback: (pred: number) => Promise<void> = async (pred) => {
                        // console.log('Received prediction in Svelte:', pred);
                        prediction = pred;

                        // console.log(carCol)
                        if (pred == -1 && carCol >0) {
                            carCol --
                        } else if (pred == 1 && carCol < 1) {
                            carCol ++
                        }
                    };

                    // wrap in Comlink proxy
                    const proxiedCallback = Comlink.proxy(callback);

                    // pass to worker, cast proxiedCallback to `any` to suppress TS error
                    await captureGameFrame()
                    await modelAPI.runLoop(proxiedCallback as any);
                })();
            }
        }, TICK)

        window.addEventListener('start', () => {
            if (!runningState) {
                runningState = true;
                
            }
        });
        
        
    });

    

    onDestroy(() => {
        if (browser) {
            clearInterval(gameInterval);
            window.removeEventListener('start', () => {
                if (!runningState) {
                    runningState = true;
                }
                last_number_visited = 0
            });
        }
    });

</script>

<div class="flex flex-1 items-start justify-center min-w-screen bg-black">
    <!-- {#if !runningState}
        <div class="fixed inset-0 flex items-center justify-center z-10">
            <Start class="font-press bg-purple-950 hover:bg-amber-800 text-white py-3 px-6 rounded-lg font-bold text-xl shadow-lg transition-all"
                   onClick="{() => runningState = true}"
            />
        </div>
    {/if} -->
    <div class="fixed top-10 right-10 text-white font-press">
        Score IA : {String(score).padStart(2, '0')}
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