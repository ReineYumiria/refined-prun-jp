<script setup lang="ts">
import { actionText } from '@src/features/XIT/ACT/action-text';
import Active from '@src/components/forms/Active.vue';
import SelectInput from '@src/components/forms/SelectInput.vue';
import RadioItem from '@src/components/forms/RadioItem.vue';
import { Config } from '@src/features/XIT/ACT/actions/cx-buy/config';

const { data, config } = defineProps<{ data: UserData.ActionData; config: Config }>();

const exchanges = ['AI1', 'CI1', 'IC1', 'NC1', 'CI2', 'NC2'];

config.skip ??= false;
config.exchange ??= exchanges[0];
</script>

<template>
  <form>
    <Active
      v-if="data.skippable"
      :label="actionText('Skip CX Buy')"
      :tooltip="actionText('Whether to skip purchasing materials and only perform the transfer.')">
      <RadioItem v-model="config.skip">{{ actionText('skip cx buy') }}</RadioItem>
    </Active>
    <Active v-if="!config.skip" :label="actionText('Exchange')">
      <SelectInput v-model="config.exchange" :options="exchanges" />
    </Active>
  </form>
</template>
