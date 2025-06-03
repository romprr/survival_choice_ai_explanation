<script lang="ts">
    const {
        class: className = "",
        onClick: onClick = () => {}
    } = $props();
</script>

<button class="{className}"
        on:click="{onClick}">
    Start Game
</button>