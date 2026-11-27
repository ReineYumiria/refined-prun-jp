<script setup lang="ts">
import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import { castArray } from '@src/utils/cast-array';
import PrunLink from '@src/components/PrunLink.vue';
import { objectId } from '@src/utils/object-id';
import { commandDescription } from './command-description';

const sorted = xit.registry
  .filter(x => !x.hidden)
  .sort((a, b) => {
    const commandA = castArray(a.command)[0];
    const commandB = castArray(b.command)[0];
    return commandA.localeCompare(commandB);
  });
</script>

<template>
  <table>
    <thead>
      <tr>
        <th>{{ s('Command') }}</th>
        <th>{{ s('Description') }}</th>
        <th>{{ s('Mandatory parameters') }}</th>
        <th>{{ s('Optional parameters') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="command in sorted" :key="objectId(command)">
        <td>
          <PrunLink
            :command="'XIT ' + castArray(command.command)[0]"
            :auto-submit="!command.mandatoryParameters">
            {{ castArray(command.command)[0] }}
          </PrunLink>
        </td>
        <td>{{ commandDescription(command) }}</td>
        <td>{{ s(command.mandatoryParameters) }}</td>
        <td>{{ s(command.optionalParameters) }}</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped></style>
