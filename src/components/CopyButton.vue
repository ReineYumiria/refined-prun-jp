<script setup lang="ts">
import PrunButton from '@src/components/PrunButton.vue';
import { useClipboard } from '@src/hooks/use-clipboard';

const { copyFn, copiedTooltip = 'Copied!' } = defineProps<{
  copyFn: () => string;
  copiedTooltip?: string;
}>();

const { copied, copy } = useClipboard();

async function onClick() {
  await copy(copyFn());
}
</script>

<template>
  <PrunButton
    primary
    data-tooltip-position="top"
    :data-tooltip="copied ? copiedTooltip : undefined"
    @click="onClick">
    <slot>COPY</slot>
  </PrunButton>
</template>
