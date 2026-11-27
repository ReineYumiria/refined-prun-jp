<script setup lang="ts">
import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import PrunLink from '@src/components/PrunLink.vue';
</script>

<template>
  <table>
    <thead>
      <tr>
        <th>{{ s('I want to...') }}</th>
        <th>{{ s('Command') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>{{ s('Change Refined PrUn settings.') }}</td>
        <td>
          <PrunLink command="XIT SET" />
        </td>
      </tr>
      <tr>
        <td>{{ s('Change the feature set to Basic/Full.') }}</td>
        <td>
          <PrunLink command="XIT SET FEAT" />
        </td>
      </tr>
      <tr>
        <td>{{ s('Disable some Refined PrUn feature.') }}</td>
        <td>
          <PrunLink command="XIT SET FEAT" />
        </td>
      </tr>
      <tr>
        <td>{{ s('Find out which XIT commands are available.') }}</td>
        <td>
          <PrunLink command="XIT CMDS" />
        </td>
      </tr>
      <tr>
        <td>{{ s('Import PMMG settings.') }}</td>
        <td>
          <PrunLink command="XIT SET PMMG" />
        </td>
      </tr>
      <tr>
        <td>{{ s('Get a random corgi gif.') }}</td>
        <td>
          <PrunLink command="XIT GIF CORGI" />
        </td>
      </tr>
    </tbody>
  </table>
</template>
