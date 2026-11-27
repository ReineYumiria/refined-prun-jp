<script setup lang="ts">
import { settingsText as s, settingsOptions } from '@src/infrastructure/i18n/settings-text';
import PrunButton from '@src/components/PrunButton.vue';
import SectionHeader from '@src/components/SectionHeader.vue';
import Tooltip from '@src/components/Tooltip.vue';
import TextInput from '@src/components/forms/TextInput.vue';
import Active from '@src/components/forms/Active.vue';
import NumberInput from '@src/components/forms/NumberInput.vue';
import Commands from '@src/components/forms/Commands.vue';
import { showConfirmationOverlay } from '@src/infrastructure/prun-ui/tile-overlay';
import { initialUserData, userData } from '@src/store/user-data';
import {
  downloadBackup,
  exportUserData,
  importUserData,
  resetUserData,
  restoreBackup,
  saveUserData,
} from '@src/infrastructure/storage/user-data-serializer';
import SelectInput from '@src/components/forms/SelectInput.vue';
import { objectId } from '@src/utils/object-id';
import {
  deleteUserDataBackup,
  getUserDataBackups,
  UserDataBackup,
} from '@src/infrastructure/storage/user-data-backup';
import { ddmmyyyy, hhForXitSet, hhmm } from '@src/utils/format';
import dayjs from 'dayjs';
import { vDraggable } from 'vue-draggable-plus';
import { grip } from '@src/components/grip';
import GripChar from '@src/components/grip/GripChar.vue';
import { t } from '@src/infrastructure/i18n';

import { normalizeTimeZoneSetting } from '@src/utils/date-time';

const timeZone = computed({
  get: () => normalizeTimeZoneSetting(userData.settings.timeZone),
  set: value => (userData.settings.timeZone = normalizeTimeZoneSetting(value)),
});
const timeZones = computed(() => [
  { value: 'DEFAULT', label: t('timeZone.default', 'Upstream default (unchanged)') },
  { value: 'UTC', label: t('timeZone.utc', 'UTC') },
  { value: 'Asia/Tokyo', label: t('timeZone.tokyo', 'JST (Asia/Tokyo)') },
  { value: 'LOCAL', label: t('timeZone.local', 'Browser local') },
]);

const isDefault24 = computed(() => {
  return hhForXitSet.value(dayjs.duration(12, 'hours').asMilliseconds()) === '13';
});

const timeFormats = computed(() => {
  return [
    {
      label: '24h',
      value: '24H',
    },
    {
      label: '12h',
      value: '12H',
    },
  ] as { label: string; value: UserData.TimeFormat }[];
});

const timeFormat = computed({
  get: () => {
    const format = userData.settings.time;
    if (format === 'DEFAULT') {
      return isDefault24.value ? '24H' : '12H';
    }
    return format;
  },
  set: value => (userData.settings.time = value),
});

const exchangeChartTypes: { label: string; value: UserData.ExchangeChartType }[] = [
  {
    label: 'Smooth',
    value: 'SMOOTH',
  },
  {
    label: 'Aligned',
    value: 'ALIGNED',
  },
  {
    label: 'Raw',
    value: 'RAW',
  },
];

const currencySettings = computed(() => userData.settings.currency);

const currencyPresets: { label: string; value: UserData.CurrencyPreset }[] = [
  {
    label: 'Default',
    value: 'DEFAULT',
  },
  {
    label: '₳',
    value: 'AIC',
  },
  {
    label: '₡',
    value: 'CIS',
  },
  {
    label: 'ǂ',
    value: 'ICA',
  },
  {
    label: '₦',
    value: 'NCC',
  },
  {
    label: 'Custom',
    value: 'CUSTOM',
  },
];

const currencyPosition: { label: string; value: UserData.CurrencyPosition }[] = [
  {
    label: 'After',
    value: 'AFTER',
  },
  {
    label: 'Before',
    value: 'BEFORE',
  },
];

const currencySpacing: { label: string; value: UserData.CurrencySpacing }[] = [
  {
    label: 'Has space',
    value: 'HAS_SPACE',
  },
  {
    label: 'No space',
    value: 'NO_SPACE',
  },
];

const backups = computed(() => getUserDataBackups());

function addSidebarButton() {
  userData.settings.sidebar.push(['SET', 'XIT SET']);
}

function deleteSidebarButton(index: number) {
  userData.settings.sidebar.splice(index, 1);
}

function confirmResetSidebar(ev: Event) {
  showConfirmationOverlay(
    ev,
    () => {
      userData.settings.sidebar = structuredClone(initialUserData.settings.sidebar);
    },
    { message: s('Are you sure?'), confirmLabel: s('Confirm') },
  );
}

function importUserDataAndReload() {
  importUserData(async () => {
    await saveUserData();
    window.location.reload();
  });
}

async function restoreBackupAndReload(ev: Event, backup: UserDataBackup) {
  showConfirmationOverlay(
    ev,
    async () => {
      restoreBackup(backup);
      await saveUserData();
      window.location.reload();
    },
    {
      message: s(
        'Are you sure you want to restore this backup? This will overwrite your current data.',
      ),
      confirmLabel: s('Confirm'),
    },
  );
}

function confirmDeleteBackup(ev: Event, backup: UserDataBackup) {
  showConfirmationOverlay(ev, () => deleteUserDataBackup(backup), {
    message: s('Are you sure?'),
    confirmLabel: s('Confirm'),
  });
}

function confirmResetAllData(ev: Event) {
  showConfirmationOverlay(
    ev,
    async () => {
      resetUserData();
      await saveUserData();
      window.location.reload();
    },
    { message: s('Are you sure?'), confirmLabel: s('Confirm') },
  );
}
</script>

<template>
  <SectionHeader>{{ s('Appearance') }}</SectionHeader>
  <form>
    <Active :label="s('Time format')">
      <SelectInput v-model="timeFormat" :options="settingsOptions(timeFormats)" />
    </Active>
    <Active :label="t('timeZone.label', 'Time zone')">
      <SelectInput v-model="timeZone" :options="timeZones" />
    </Active>
    <p>{{
      t(
        'timeZone.description',
        'Applies after reloading to supported flight/production ETAs, contract-condition supplements, financial date labels and notification supplements. Upstream default preserves existing formatting; Browser local can produce the same result. Durations, calculations and accounting periods do not change. Official CONT and chat timestamps are not supported.',
      )
    }}</p>
    <Active :label="s('Default CX Chart Type')">
      <SelectInput
        v-model="userData.settings.defaultChartType"
        :options="settingsOptions(exchangeChartTypes)" />
    </Active>
  </form>
  <SectionHeader>
    {{ s('Currency Symbol') }}
    <Tooltip
      :class="$style.tooltip"
      :tooltip="
        s(
          'Currency symbol used when displaying money values. Only shown in UI added by Refined PrUn.',
        )
      " />
  </SectionHeader>
  <form>
    <Active :label="s('Symbol')">
      <SelectInput v-model="currencySettings.preset" :options="settingsOptions(currencyPresets)" />
    </Active>
    <Active v-if="currencySettings.preset === 'CUSTOM'" :label="s('Custom symbol')">
      <TextInput v-model="currencySettings.custom" />
    </Active>
    <Active v-if="currencySettings.preset !== 'DEFAULT'" :label="s('Position')">
      <SelectInput
        v-model="currencySettings.position"
        :options="settingsOptions(currencyPosition)" />
    </Active>
    <Active
      v-if="currencySettings.preset !== 'DEFAULT'"
      :label="s('Spacing')"
      :tooltip="s('The space between symbol and value.')">
      <SelectInput v-model="currencySettings.spacing" :options="settingsOptions(currencySpacing)" />
    </Active>
  </form>
  <SectionHeader>{{ t('burn.settings', 'Burn Settings') }}</SectionHeader>
  <form>
    <Active
      :label="t('burn.red', 'Red')"
      :tooltip="
        t('burn.redTooltip', 'Threshold for red consumable level in burn calculations (in days).')
      ">
      <NumberInput v-model="userData.settings.burn.red" float />
    </Active>
    <Active
      :label="t('burn.yellow', 'Yellow')"
      :tooltip="
        t(
          'burn.yellowTooltip',
          'Threshold for yellow consumable level in burn calculations (in days).',
        )
      ">
      <NumberInput v-model="userData.settings.burn.yellow" float />
    </Active>
    <Active
      :label="t('burn.resupplyDays', 'Resupply')"
      :tooltip="
        t(
          'burn.resupplyTooltip',
          `Default target amount of supplied days for the 'Need' column in XIT BURN. Can be overridden per planet in XIT PLS.`,
        )
      ">
      <NumberInput v-model="userData.settings.burn.resupply" float />
    </Active>
  </form>
  <SectionHeader>
    {{ s('Left Sidebar Buttons') }}
    <Tooltip
      :class="$style.tooltip"
      :tooltip="
        s(
          'Create hotkeys on the left sidebar. The first value is what will be displayed, the second is the command.',
        )
      " />
  </SectionHeader>
  <form v-draggable="[userData.settings.sidebar, grip.draggable]">
    <Active
      v-for="(button, i) in userData.settings.sidebar"
      :key="objectId(button)"
      :label="t('settings.buttonNumber', 'Button {number}', { number: String(i + 1) })"
      :class="$style.sidebarRow">
      <div :class="$style.sidebarInputPair">
        <GripChar :class="[$style.grip, grip.class]" />
        <TextInput v-model="button[0]" :class="$style.sidebarInput" />
        <TextInput v-model="button[1]" :class="$style.sidebarInput" />
        <PrunButton danger @click="deleteSidebarButton(i)">x</PrunButton>
      </div>
    </Active>
  </form>
  <form>
    <Commands>
      <PrunButton primary @click="confirmResetSidebar">{{ s('RESET') }}</PrunButton>
      <PrunButton primary @click="addSidebarButton">{{ s('ADD NEW') }}</PrunButton>
    </Commands>
  </form>
  <SectionHeader>{{ s('Import/Export') }}</SectionHeader>
  <form>
    <Commands>
      <PrunButton primary @click="importUserDataAndReload">{{ s('Import User Data') }}</PrunButton>
      <PrunButton primary @click="exportUserData">{{ s('Export User Data') }}</PrunButton>
    </Commands>
  </form>
  <template v-if="backups.length > 0">
    <SectionHeader>{{ s('Backups') }}</SectionHeader>
    <form>
      <Commands
        v-for="backup in backups"
        :key="backup.timestamp"
        :label="ddmmyyyy(backup.timestamp) + ' ' + hhmm(backup.timestamp)">
        <PrunButton primary @click="downloadBackup(backup.data, backup.timestamp)">
          {{ s('Export') }}
        </PrunButton>
        <PrunButton primary @click="restoreBackupAndReload($event, backup.data)">
          {{ s('Restore') }}
        </PrunButton>
        <PrunButton danger @click="confirmDeleteBackup($event, backup)">{{
          s('Delete')
        }}</PrunButton>
      </Commands>
    </form>
  </template>
  <SectionHeader>{{ s('Danger Zone') }}</SectionHeader>
  <form>
    <Commands>
      <PrunButton danger @click="confirmResetAllData">{{ s('Reset All Data') }}</PrunButton>
    </Commands>
  </form>
</template>

<style module>
.tooltip {
  float: revert;
  font-size: 12px;
  margin-top: -4px;
}

.sidebarInputPair {
  display: flex;
  justify-content: flex-end;
  column-gap: 10px;
}

.sidebarInput {
  width: 40%;
}

.sidebarInput input {
  width: 100%;
}

.grip {
  cursor: move;
  transition: opacity 0.2s ease-in-out;
  opacity: 0;
}

.sidebarRow:hover .grip {
  opacity: 1;
}
</style>
