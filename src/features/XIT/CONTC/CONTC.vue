<script setup lang="ts">
import {
  partnerCurrentConditions,
  selfCurrentConditions,
  selfNonCurrentConditions,
} from '@src/core/balance/contract-conditions';
import { contractsStore } from '@src/infrastructure/prun-api/data/contracts';
import LoadingSpinner from '@src/components/LoadingSpinner.vue';
import ConditionRow from '@src/features/XIT/CONTC/ConditionRow.vue';
import { isEmpty } from 'ts-extras';
import { compareConditions } from './compare-conditions';
import { isFulfillable } from '@src/core/contract-conditions';
import { t } from '@src/infrastructure/i18n';
import { contractText } from '@src/features/XIT/CONTS/localization';

const partnerViolated = computed(() =>
  partnerCurrentConditions.value!.filter(
    x => x.condition.status === 'VIOLATED' && x.dependencies.every(x => x.status === 'FULFILLED'),
  ),
);

const current = computed(() =>
  selfCurrentConditions.value!.filter(x => x.dependencies.every(x => x.status === 'FULFILLED')),
);

const currentViolated = computed(() => {
  return current.value!.filter(x => x.condition.status === 'VIOLATED');
});

const currentNonViolated = computed(() => {
  return current.value!.filter(x => x.condition.status !== 'VIOLATED');
});

const nonCurrent = computed(() =>
  selfNonCurrentConditions
    .value!.filter(x => x.dependencies.every(x => x.status === 'FULFILLED'))
    .toSorted((a, b) => compareConditions(a.condition, b.condition)),
);

const showFulfill = computed(() =>
  [...current.value, ...nonCurrent.value].some(x => isFulfillable(x.contract, x.condition)),
);
const columnCount = computed(() => (showFulfill.value ? 4 : 3));
</script>

<template>
  <LoadingSpinner v-if="!contractsStore.fetched" :title="t('common.loading', 'Loading…')" />
  <table v-else>
    <thead>
      <tr>
        <th>{{ t('contracts.contract', 'Contract') }}</th>
        <th>{{
          contractText('contracts.deadline', 'Deadline', () => L.Contract.table.deadline())
        }}</th>
        <th>{{
          contractText('contracts.condition', 'Condition', () => L.Contract.table.condition())
        }}</th>
        <th v-if="showFulfill"></th>
      </tr>
    </thead>
    <template v-if="partnerViolated.length > 0">
      <thead>
        <tr>
          <th :colspan="columnCount">{{
            t('contracts.partnerViolated', 'Violated Conditions (Partner)')
          }}</th>
        </tr>
      </thead>
      <tbody>
        <ConditionRow
          v-for="x in partnerViolated"
          :key="x.condition.id"
          :contract="x.contract"
          :condition="x.condition"
          :deadline="x.deadline"
          :show-fulfill="showFulfill" />
      </tbody>
    </template>
    <template v-if="currentViolated.length > 0">
      <thead>
        <tr>
          <th :colspan="columnCount">{{
            t('contracts.selfViolated', 'Violated Conditions (Self)')
          }}</th>
        </tr>
      </thead>
      <tbody>
        <ConditionRow
          v-for="x in currentViolated"
          :key="x.condition.id"
          :contract="x.contract"
          :condition="x.condition"
          :deadline="x.deadline"
          :show-fulfill="showFulfill" />
      </tbody>
    </template>
    <thead>
      <tr>
        <th :colspan="columnCount">{{ t('contracts.current', 'Current Conditions') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-if="isEmpty(currentNonViolated)">
        <td :colspan="columnCount">{{ t('contracts.noConditions', 'No pending conditions') }}</td>
      </tr>
      <template v-else>
        <ConditionRow
          v-for="x in currentNonViolated"
          :key="x.condition.id"
          :contract="x.contract"
          :condition="x.condition"
          :deadline="x.deadline"
          :show-fulfill="showFulfill" />
      </template>
    </tbody>
    <thead>
      <tr>
        <th :colspan="columnCount">{{ t('contracts.nonCurrent', 'Non-Current Conditions') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-if="isEmpty(nonCurrent)">
        <td :colspan="columnCount">{{ t('contracts.noConditions', 'No pending conditions') }}</td>
      </tr>
      <template v-else>
        <ConditionRow
          v-for="x in nonCurrent"
          :key="x.condition.id"
          :contract="x.contract"
          :condition="x.condition"
          :deadline="x.deadline"
          :show-fulfill="showFulfill" />
      </template>
    </tbody>
  </table>
</template>

<style scoped></style>
