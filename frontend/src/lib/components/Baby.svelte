<script lang="ts">
    let { alive = true }: {alive: boolean} = $props();
</script>

{#if alive}
    <img alt="BABY_ALIVE" height="64" width="64" src="/assets/baby_alive.png">
{:else}
    <img alt="BABY_DEAD" height="64" width="64" src="/assets/baby_dead.png">
{/if}

