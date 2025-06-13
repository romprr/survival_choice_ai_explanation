<script>
    import Game from "$lib/components/Game.svelte";
    import GameAi from "$lib/components/Game_AI.svelte";
    import Start from "$lib/components/Start.svelte";
    import { getContext, setContext } from "svelte";
    let runningState = $state(false)


</script>


<div class="flex flex-col min-h-screen">
    {#if !runningState}
        <div class="fixed inset-0 flex items-center justify-center z-10">
            <Start class="font-press bg-purple-950 hover:bg-amber-800 text-white py-3 px-6 rounded-lg font-bold text-xl shadow-lg transition-all"
                   onClick="{() => {runningState = true;}}"
            />
        </div>
    {/if}
    
    <Game runningState={runningState}/>
    <GameAi runningState={runningState}/>
</div>
