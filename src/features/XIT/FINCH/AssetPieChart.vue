<script setup lang="ts">
import { financialText as f } from '@src/features/XIT/FIN/financial-text';
import PieChart from '@src/features/XIT/FINCH/PieChart.vue';
import { liveBalanceSummary } from '@src/core/balance/balance-sheet-live';
</script>

<template>
  <PieChart
    :label-data="[f('Current'), f('Non-Current')]"
    :numerical-data="[
      liveBalanceSummary.currentAssets ?? 0,
      liveBalanceSummary.nonCurrentAssets ?? 0,
    ]" />
</template>
