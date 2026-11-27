<script setup lang="ts">
import { financialText as f } from '@src/features/XIT/FIN/financial-text';
import Tooltip from '@src/components/Tooltip.vue';

interface KeyFigure {
  name: string;
  value: string;
  tooltip?: string;
  hidden?: boolean;
}

const { figures } = defineProps<{ figures: KeyFigure[] }>();

const visibleFigures = computed(() => figures.filter(x => !x.hidden));

const containerClasses = [C.FinanceOverviewPanel.data, C.figures.container];
const figureClasses = [C.FinanceOverviewPanel.info, C.figures.figure, C.type.typeLarge];
const labelClasses = [
  C.FinanceOverviewPanel.label,
  C.figures.label,
  C.type.typeRegular,
  C.type.typeSmall,
];
</script>

<template>
  <div :class="containerClasses">
    <div v-for="figure in visibleFigures" :key="figure.name" :class="figureClasses">
      <span>{{ figure.value }}</span>
      <div :class="labelClasses">
        {{ f(figure.name) }}
        <Tooltip
          v-if="figure.tooltip"
          :tooltip="f(figure.tooltip)"
          position="bottom"
          :class="$style.tooltip" />
      </div>
    </div>
  </div>
</template>

<style module>
.tooltip {
  padding: 0;
}
</style>
