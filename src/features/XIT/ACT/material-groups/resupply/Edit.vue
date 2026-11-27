<script setup lang="ts">
import { actionText, actionOptions } from '@src/features/XIT/ACT/action-text';
import Active from '@src/components/forms/Active.vue';
import { sitesStore } from '@src/infrastructure/prun-api/data/sites';
import { getEntityNameFromAddress } from '@src/infrastructure/prun-api/data/addresses';
import SelectInput from '@src/components/forms/SelectInput.vue';
import NumberInput from '@src/components/forms/NumberInput.vue';
import { comparePlanets } from '@src/util';
import TextInput from '@src/components/forms/TextInput.vue';
import RadioItem from '@src/components/forms/RadioItem.vue';
import { materialsStore } from '@src/infrastructure/prun-api/data/materials';
import { configurableValue } from '@src/features/XIT/ACT/shared-types';

const { group } = defineProps<{ group: UserData.MaterialGroupData }>();

const planets = computed(() => {
  const planets = (sitesStore.all.value ?? [])
    .map(x => getEntityNameFromAddress(x.address))
    .filter(x => x !== undefined)
    .sort(comparePlanets);
  planets.unshift(configurableValue);
  return planets;
});

const planet = ref(group.planet ?? planets.value[0]);
const planetError = ref(false);

const configureDaysOnExecution = ref(group.days === configurableValue);
const days = ref(
  typeof group.days === 'string' && group.days !== configurableValue
    ? parseInt(group.days || '10')
    : typeof group.days === 'number'
      ? group.days
      : 10,
);
const daysError = ref(false);

const exclusions = ref(group.exclusions?.join(', ') ?? '');

const useBaseInventory = ref(group.useBaseInv ?? true);

const workforceOnly = ref(group.consumablesOnly ?? false);

function validate() {
  let isValid = true;
  planetError.value = !planet.value;
  isValid &&= !planetError.value;
  daysError.value = !configureDaysOnExecution.value && days.value <= 0;
  isValid &&= !daysError.value;
  return isValid;
}

function save() {
  group.planet = planet.value;
  group.days = configureDaysOnExecution.value ? configurableValue : days.value;
  group.exclusions = exclusions.value
    .split(',')
    .map(x => materialsStore.getByTicker(x.trim())?.ticker)
    .filter(x => x !== undefined);
  group.useBaseInv = useBaseInventory.value;
  group.consumablesOnly = workforceOnly.value;
}

defineExpose({ validate, save });
</script>

<template>
  <Active :label="actionText('Planet')" :error="planetError">
    <SelectInput v-model="planet" :options="actionOptions(planets)" />
  </Active>
  <Active
    :label="actionText('Days')"
    :tooltip="actionText('The number of days of supplies to refill the planet with.')"
    :error="daysError">
    <NumberInput v-if="!configureDaysOnExecution" v-model="days" float />
    <RadioItem v-model="configureDaysOnExecution">{{
      actionText('configure on execution')
    }}</RadioItem>
  </Active>
  <Active
    :label="actionText('Material Exclusions')"
    :tooltip="
      actionText(
        'Materials to be excluded from the group. List material tickers separated by commas.',
      )
    ">
    <TextInput v-model="exclusions" />
  </Active>
  <Active
    :label="actionText('Use Base Inv')"
    :tooltip="
      actionText('Whether to count the materials currently in the base towards the totals.')
    ">
    <RadioItem v-model="useBaseInventory">{{ actionText('use base inv') }}</RadioItem>
  </Active>
  <Active
    :label="actionText('Workforce Only')"
    :tooltip="
      actionText('Whether to limit the materials in the group to workforce consumables only.')
    ">
    <RadioItem v-model="workforceOnly">{{ actionText('workforce only') }}</RadioItem>
  </Active>
</template>
