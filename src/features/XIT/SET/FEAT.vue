<script lang="ts">
const changed = reactive({});
</script>

<script setup lang="ts">
import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import SectionHeader from '@src/components/SectionHeader.vue';
import Active from '@src/components/forms/Active.vue';
import TextInput from '@src/components/forms/TextInput.vue';
import { computed, ref } from 'vue';
import { t } from '@src/infrastructure/i18n';
import { featureName, featureDescription, filterFeatures } from './feature-text';
import { isEmpty } from 'ts-extras';
import PrunButton from '@src/components/PrunButton.vue';
import { userData } from '@src/store/user-data';
import removeArrayElement from '@src/utils/remove-array-element';
import { saveUserData } from '@src/infrastructure/storage/user-data-serializer';
import Commands from '@src/components/forms/Commands.vue';
import { useXitParameters } from '@src/hooks/use-xit-parameters';

userData.settings.mode ??= 'BASIC';

const isFullMode = userData.settings.mode === 'FULL';

const disabledFeatures = computed(() => new Set(userData.settings.disabled));

const parameters = useXitParameters();
const prefix = parameters[0]?.toUpperCase() === 'FEAT' ? (parameters[1]?.toLowerCase() ?? '') : '';
const matching = features.registry.filter(x => x.id.startsWith(prefix));
const available = isFullMode ? matching : matching.filter(x => !x.advanced);

const advanced = matching.filter(x => x.advanced);
const disabledCount = computed(
  () => available.filter(x => disabledFeatures.value.has(x.id)).length,
);

const sorted = available.sort((a, b) => {
  const aDisabled = disabledFeatures.value.has(a.id);
  const bDisabled = disabledFeatures.value.has(b.id);
  if (aDisabled && !bDisabled) {
    return -1;
  }
  if (!aDisabled && bDisabled) {
    return 1;
  }
  return a.id.localeCompare(b.id);
});

const searchQuery = ref('');
const filtered = computed(() => filterFeatures(sorted, searchQuery.value));

function toggleFeature(id: string) {
  if (changed[id]) {
    delete changed[id];
  } else {
    changed[id] = true;
  }
  const disabled = userData.settings.disabled;
  if (disabledFeatures.value.has(id)) {
    removeArrayElement(disabled, id);
  } else {
    disabled.push(id);
  }
  void saveUserData();
}

function toggleClass(id: string) {
  return disabledFeatures.value.has(id) ? undefined : [C.RadioItem.active, C.effects.shadowPrimary];
}

async function onReloadClick() {
  await saveUserData();
  window.location.reload();
}

async function onChangeModeClick() {
  if (isFullMode) {
    userData.settings.mode = 'BASIC';
  } else {
    userData.settings.mode = 'FULL';
  }
  await saveUserData();
  window.location.reload();
}
</script>

<template>
  <div>
    <form :class="$style.form">
      <Commands :label="s('Change feature set')">
        <PrunButton primary @click="onChangeModeClick">
          {{
            t('settings.switchMode', 'SWITCH TO {mode}', { mode: isFullMode ? 'BASIC' : 'FULL' })
          }}
        </PrunButton>
      </Commands>
      <Active :class="$style.warningRoot" :label="s('Search')">
        <TextInput v-model="searchQuery" />
        <PrunButton
          v-if="!isEmpty(Object.keys(changed))"
          primary
          :class="$style.warning"
          @click="onReloadClick">
          {{ s('RESTART THE GAME TO APPLY CHANGES') }}
        </PrunButton>
      </Active>
    </form>
    <SectionHeader>
      {{ s('Features:') }} {{ sorted.length }}
      <span v-if="disabledCount > 0"
        >{{ t('settings.disabledCount', '({count} off)', { count: String(disabledCount) }) }}
      </span>
      <span v-if="!isFullMode">{{
        t('settings.moreFull', '(+{count} more available in full mode)', {
          count: String(advanced.length),
        })
      }}</span>
    </SectionHeader>
    <table>
      <tbody>
        <tr v-for="feature in filtered" :key="feature.id">
          <td :class="$style.row" @click="toggleFeature(feature.id)">
            <div :class="[C.RadioItem.indicator, $style.indicator, toggleClass(feature.id)]" />
            <div>
              <div :class="$style.id">
                {{ featureName(feature) }}
                <span v-if="featureName(feature) !== feature.id">({{ feature.id }})</span>
              </div>
              <div :class="$style.description">{{ featureDescription(feature) }}</div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    <template v-if="!isFullMode && advanced.length > 0">
      <SectionHeader>{{ s('Full Mode Features') }}</SectionHeader>
      <table>
        <tbody>
          <tr v-for="feature in advanced" :key="feature.id">
            <td :class="[$style.row, $style.rowFull]">
              <div :class="[C.RadioItem.indicator, C.RadioItem.disabled, $style.indicator]" />
              <div>
                <div :class="$style.id">
                  {{ featureName(feature) }}
                  <span v-if="featureName(feature) !== feature.id">({{ feature.id }})</span>
                </div>
                <div :class="$style.description">{{ featureDescription(feature) }}</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </template>
  </div>
</template>

<style module>
.form {
  position: sticky;
  top: 0;
  background-color: #222222;
  z-index: 1;
  margin-bottom: 18px;
}

.warningRoot {
  position: relative;
}

.row {
  display: flex;
  flex-direction: row;
  cursor: pointer;
}

.rowFull {
  cursor: not-allowed;
}

.indicator {
  height: 12px;
}

.id {
  font-weight: bold;
  margin-bottom: 4px;
}

.description {
  font-size: 10px;
  color: #888;
}

.warning {
  width: 100%;
  position: absolute;
  bottom: -100%;
}
</style>
