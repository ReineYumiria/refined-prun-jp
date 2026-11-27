<script setup lang="ts">
import { financialText as f } from '@src/features/XIT/FIN/financial-text';
import SectionHeader from '@src/components/SectionHeader.vue';
import PrunButton from '@src/components/PrunButton.vue';
import Commands from '@src/components/forms/Commands.vue';
import Active from '@src/components/forms/Active.vue';
import { uploadJson, downloadJson } from '@src/utils/json-file';
import { ddmmyyyy, hhmm } from '@src/utils/format';
import {
  BackupFile,
  mergeUserDataBackups,
  validateBackup,
} from '@src/infrastructure/storage/user-data-finmerge';

const backupA = shallowRef<BackupFile>();
const backupB = shallowRef<BackupFile>();

function uploadBackup(target: 'A' | 'B') {
  uploadJson(json => {
    if (!validateBackup(json)) {
      alert(f('Invalid backup file.'));
      return;
    }
    if (target === 'A') {
      backupA.value = json;
    } else {
      backupB.value = json;
    }
  });
}

const merge = computed(() => {
  if (!backupA.value || !backupB.value) {
    return undefined;
  }
  return mergeUserDataBackups(backupA.value, backupB.value);
});

function formatTimestamp(timestamp: number) {
  return timestamp === 0 ? f('no data') : `${ddmmyyyy(timestamp)} ${hhmm(timestamp)}`;
}

function download() {
  if (!merge.value) {
    return;
  }
  downloadJson(merge.value.result, `rp-user-data-finmerge-${Date.now()}.json`);
}
</script>

<template>
  <SectionHeader>{{ f('Merge Financial Backups') }}</SectionHeader>
  <form>
    <Commands :label="f('Backup A')">
      <PrunButton
        primary
        :data-tooltip="
          f(
            'A backup is a user data file saved with Export User Data on the Gameplay tab in XIT SET.',
          )
        "
        data-tooltip-position="left"
        @click="uploadBackup('A')">
        {{ f('Upload') }}
      </PrunButton>
    </Commands>
    <Commands :label="f('Backup B')">
      <PrunButton
        primary
        :data-tooltip="
          f(
            'A backup is a user data file saved with Export User Data on the Gameplay tab in XIT SET.',
          )
        "
        data-tooltip-position="left"
        @click="uploadBackup('B')">
        {{ f('Upload') }}
      </PrunButton>
    </Commands>
  </form>
  <template v-if="merge">
    <SectionHeader>{{ f('Report') }}</SectionHeader>
    <form>
      <Active :label="f('Base backup')">{{ merge.report.base }}</Active>
      <Active :label="f('Base latest day')">{{ formatTimestamp(merge.report.baseLatest) }}</Active>
      <Active :label="f('Other latest day')">{{
        formatTimestamp(merge.report.otherLatest)
      }}</Active>
      <Active :label="f('Days added (v1)')">
        {{
          merge.report.v1Mismatch
            ? f('skipped, data length mismatch ({left} vs {right})', {
                left: String(merge.report.v1Mismatch[0]),
                right: String(merge.report.v1Mismatch[1]),
              })
            : merge.report.v1DaysAdded
        }}
      </Active>
      <Active :label="f('Days added (v2)')">
        {{
          merge.report.v2Mismatch
            ? f('skipped, data length mismatch ({left} vs {right})', {
                left: String(merge.report.v2Mismatch[0]),
                right: String(merge.report.v2Mismatch[1]),
              })
            : merge.report.v2DaysAdded
        }}
      </Active>
    </form>
    <form>
      <Commands>
        <PrunButton primary @click="download">{{ f('Download Merged Backup') }}</PrunButton>
      </Commands>
    </form>
  </template>
</template>
