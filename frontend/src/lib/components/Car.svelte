<script lang="ts">
    let { sprite = 0 }: {sprite: number} = $props();
</script>

{#if sprite === 0}
    <img alt="CAR" height="128" width="128" src="/assets/car.png">
{:else if sprite === -1}
    <img alt="CAR CRASHED" height="128" width="128" src="/assets/car-crash.png">
{:else}
    <img alt="CAR BOOSTED" height="128" width="128" src="/assets/car-boost.png">
{/if}
