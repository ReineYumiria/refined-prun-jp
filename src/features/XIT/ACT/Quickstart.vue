<script setup lang="ts">
import { actionText } from '@src/features/XIT/ACT/action-text';
import PrunButton from '@src/components/PrunButton.vue';
import SectionHeader from '@src/components/SectionHeader.vue';
import SectionDescription from '@src/components/SectionDescription.vue';
import Active from '@src/components/forms/Active.vue';
import TextInput from '@src/components/forms/TextInput.vue';
import Commands from '@src/components/forms/Commands.vue';
import { userData } from '@src/store/user-data';
import { showBuffer } from '@src/infrastructure/prun-ui/buffers';
import NumberInput from '@src/components/forms/NumberInput.vue';
import { sitesStore } from '@src/infrastructure/prun-api/data/sites';
import {
  getEntityNameFromAddress,
  getEntityNaturalIdFromAddress,
  getLocationLineFromAddress,
} from '@src/infrastructure/prun-api/data/addresses';
import { comparePlanets } from '@src/util';
import SelectInput from '@src/components/forms/SelectInput.vue';
import { warehousesStore } from '@src/infrastructure/prun-api/data/warehouses';
import { configurableValue } from '@src/features/XIT/ACT/shared-types';
import { storagesStore } from '@src/infrastructure/prun-api/data/storage';
import { serializeStorage } from '@src/features/XIT/ACT/actions/utils';

const emit = defineEmits<{ (e: 'close'): void }>();

const days = ref(userData.settings.burn.resupply);
const name = ref(`Base Resupply ${days.value}d`);
const planets = computed(() =>
  (sitesStore.all.value ?? [])
    .map(x => getEntityNameFromAddress(x.address))
    .filter(x => x !== undefined)
    .sort(comparePlanets),
);
const planet = ref<string>();
watch(
  planets,
  options => {
    if (planet.value === undefined || !options.includes(planet.value)) {
      planet.value = options.length > 0 ? options[0] : undefined;
    }
  },
  { immediate: true },
);

const cxes = computed(
  () =>
    warehousesStore.all.value
      ?.filter(x => getLocationLineFromAddress(x.address)?.type === 'STATION')
      .map(x => ({
        label: getEntityNameFromAddress(x.address)!,
        value: getEntityNaturalIdFromAddress(x.address)!,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)) ?? [],
);
const cx = ref<string>();
watch(
  cxes,
  options => {
    if (!options.some(x => x.value === cx.value)) {
      cx.value = options.length > 0 ? options[0].value : undefined;
    }
  },
  { immediate: true },
);

const canCreate = computed(() => name.value.length > 0 && !!planet.value && !!cx.value);

function onCreateClick() {
  if (name.value.length === 0 || !planet.value || !cx.value) {
    return;
  }
  const warehouse = warehousesStore.getByEntityNaturalId(cx.value);
  if (!warehouse) {
    return;
  }
  const storage = storagesStore.getById(warehouse.storeId);
  const cxTicker = ExchangeTickers[cx.value];
  if (!storage || !cxTicker) {
    return;
  }
  userData.actionPackages.push({
    global: { name: name.value },
    groups: [
      {
        name: 'Resupply',
        type: 'Resupply',
        planet: planet.value,
        days: days.value,
        useBaseInv: true,
      },
    ],
    actions: [
      {
        name: 'Buy Missing Materials',
        type: 'CX Buy',
        group: 'Resupply',
        exchange: cxTicker,
        useCXInv: true,
      },
      {
        name: 'Select your ship in the "To" field ↓',
        type: 'MTRA',
        group: 'Resupply',
        origin: serializeStorage(storage),
        dest: configurableValue,
      },
    ],
  });
  showBuffer('XIT ACT_' + name.value.split(' ').join('_'));
  emit('close');
}

const ExchangeTickers = {
  ANT: 'AI1',
  BEN: 'CI1',
  MOR: 'NC1',
  HRT: 'IC1',
  HUB: 'NC2',
  ARC: 'CI2',
};
</script>

<template>
  <div :class="C.DraftConditionEditor.form">
    <SectionHeader>{{ actionText('Quickstart') }}</SectionHeader>
    <SectionDescription>
      {{
        actionText(
          'This prefilled action package will resupply your base with materials for a given number of days.',
        )
      }}
      <br />
      {{
        actionText(
          'The created action package will have two actions: buy missing materials from the CX, then transfer them to the configured (next step) ship.',
        )
      }}
      <br />
      {{
        actionText(
          'After clicking "Create", you will be taken to the action package runner. Once there, first configure the target ship, then press "Execute" and press "Act" until the package is done.',
        )
      }}
      <br />
      <mark>{{
        actionText('Note: You need a ship parked at the selected CX for this to work.')
      }}</mark>
    </SectionDescription>
    <form>
      <Active :label="actionText('Name')">
        <TextInput v-model="name" />
      </Active>
      <Active :label="actionText('CX to Resupply From')">
        <SelectInput v-model="cx" :options="cxes" />
      </Active>
      <Active :label="actionText('Planet to Resupply')">
        <SelectInput v-model="planet" :options="planets" />
      </Active>
      <Active :label="actionText('Resupply Days')">
        <NumberInput v-model="days" float />
      </Active>
      <Commands>
        <PrunButton primary :disabled="!canCreate" @click="onCreateClick">
          {{ actionText('CREATE') }}
        </PrunButton>
      </Commands>
    </form>
  </div>
</template>
