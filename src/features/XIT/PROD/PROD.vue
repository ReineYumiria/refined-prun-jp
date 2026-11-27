<script setup lang="ts">
import FilterRow from '@src/components/FilterRow.vue';
import RadioItem from '@src/components/forms/RadioItem.vue';
import { getPlanetProduction, PlanetProduction } from '@src/core/production';
import ProdSection from './ProdSection.vue';
import { useTileState } from './tile-state';
import { useXitParameters } from '@src/hooks/use-xit-parameters';
import { sitesStore } from '@src/infrastructure/prun-api/data/sites';
import { findWithQuery } from '@src/utils/find-with-query';
import { convertToPlanetNaturalId } from '@src/core/planet-natural-id';
import { matchesProductionFilter } from './utils';
import FakeRow from './FakeRow.vue';
import { t } from '@src/infrastructure/i18n';
import { productionHeaderText } from '@src/infrastructure/i18n/production-headers';

const parameters = useXitParameters();

function findSites(term: string, parts: string[]) {
  if (term === 'all') {
    return sitesStore.all.value;
  }

  const naturalId = convertToPlanetNaturalId(term, parts);
  return sitesStore.getByPlanetNaturalId(naturalId);
}

function byTotalCapacityDesc(a: PlanetProduction, b: PlanetProduction) {
  return sumBy(b.production, x => x.capacity) - sumBy(a.production, x => x.capacity);
}

const displayProduction = useTileState('production');
const queue = useTileState('queue');
const inactive = useTileState('inactive');
const notQueued = useTileState('notQueued');
const headers = useTileState('headers');
const expand = useTileState('expandPlanets');

const planetProduction = computed(() => {
  let sites = findWithQuery(parameters, findSites).include;
  if (sites.length === 0) {
    sites = sitesStore.all.value ?? [];
  }

  return sites
    .map(getPlanetProduction)
    .filter(x => x !== undefined)
    .sort(byTotalCapacityDesc)
    .filter(x =>
      matchesProductionFilter(x.production, {
        production: displayProduction.value,
        inactive: inactive.value,
        queue: queue.value,
        notQueued: notQueued.value,
      }),
    );
});

const anyExpanded = computed(() => expand.value.length > 0);

function onExpandAllClick() {
  if (expand.value.length > 0) {
    expand.value = [];
  } else {
    expand.value = planetProduction.value?.map(x => x.naturalId) ?? [];
  }
}
</script>

<template>
  <FilterRow>
    <RadioItem v-model="headers" horizontal>{{ t('production.headers', 'Headers') }}</RadioItem>
    <RadioItem v-model="displayProduction" horizontal>{{
      t('production.production', 'Production')
    }}</RadioItem>
    <RadioItem v-model="inactive" horizontal>{{ t('production.inactive', 'Inactive') }}</RadioItem>
    <RadioItem v-model="queue" horizontal>{{ t('production.queue', 'Queue') }}</RadioItem>
    <RadioItem v-model="notQueued" horizontal>{{
      t('production.notQueued', 'Not Queued')
    }}</RadioItem>
  </FilterRow>
  <table>
    <thead>
      <tr v-if="headers">
        <th v-if="planetProduction.length > 1" :class="$style.expand" @click="onExpandAllClick">
          {{ anyExpanded ? '-' : '+' }}
        </th>
        <th v-else />
        <th>{{ productionHeaderText('planet') }}</th>
        <th>{{ productionHeaderText('efficiency') }}</th>
        <th>{{ productionHeaderText('slots') }}</th>
        <th>{{ t('production.commands', 'CMD') }}</th>
      </tr>
    </thead>
    <FakeRow />
    <ProdSection
      v-for="production in planetProduction"
      :key="production.site.siteId"
      :can-minimize="planetProduction.length > 1"
      :production="production"
      :headers="headers" />
  </table>
</template>

<style module>
.expand {
  text-align: center;
  cursor: pointer;
  user-select: none;
  font-size: 12px;
  padding-left: 18px;
  font-weight: bold;
}
</style>
