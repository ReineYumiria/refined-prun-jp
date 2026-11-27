<script setup lang="ts">
import PrunLink from '@src/components/PrunLink.vue';
import { isFactionContract } from '@src/features/XIT/CONTS/utils';
import fa from '@src/utils/font-awesome.module.css';
import coloredValue from '@src/infrastructure/prun-ui/css/colored-value.module.css';
import { t } from '@src/infrastructure/i18n';

defineProps<{ contract: PrunApi.Contract }>();
</script>

<template>
  <PrunLink v-if="isFactionContract(contract)" :command="`FA ${contract.partner.countryCode}`">
    <span :class="[fa.regular, coloredValue.warning]">{{ '\uf005' }}</span>
    {{ contract.partner.name }}
  </PrunLink>
  <PrunLink v-else-if="contract.partner.name" :command="`CO ${contract.partner.code}`">
    {{ contract.partner.name }}
  </PrunLink>
  <PrunLink v-else-if="contract.partner.code" :command="`CO ${contract.partner.code}`" />
  <div
    v-else-if="contract.partner.currency"
    :data-tooltip="
      t(
        'contracts.governmentHelp',
        'Refined PrUn is unable to fetch government information. Check the contract info for more details.',
      )
    "
    data-tooltip-position="down"
    :class="$style.overrideTooltipStyle">
    {{ t('contracts.government', 'Planetary Government') }}
  </div>
  <div v-else>{{ t('contracts.unknown', 'Unknown') }}</div>
</template>

<style module>
.overrideTooltipStyle {
  display: block;
  padding: 0;
}
</style>
