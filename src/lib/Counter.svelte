<script lang="ts">
  let count = $state<number>(0)
</script>

<button type="button" class="counter" onclick={() => count++}>Count is {count}</button>
