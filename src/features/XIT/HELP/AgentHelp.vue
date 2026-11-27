<script setup lang="ts">
import { settingsText as s } from '@src/infrastructure/i18n/settings-text';
import SectionHeader from '@src/components/SectionHeader.vue';
import SectionDescription from '@src/components/SectionDescription.vue';
import PrunLink from '@src/components/PrunLink.vue';
import { channelIdentifier } from '@src/infrastructure/prun-api/data/agent-channel';
</script>

<template>
  <div :class="$style.help">
    <SectionHeader>{{ s('What is XIT AGT?') }}</SectionHeader>
    <SectionDescription :class="$style.description">
      <p>
        {{
          s(
            'XIT AGT (Agent) keeps action packages ready for later, such as unloading a resupply ship after it lands. It works with',
          )
        }}
        <PrunLink command="XIT DSP" inline>XIT DSP</PrunLink> {{ s('(Dispatch) and') }}
        <PrunLink command="XIT ACT" inline>XIT ACT</PrunLink>
        {{ s('to help you deliver supplies, collect base output, and continue to the next stop.') }}
      </p>
      <p>
        {{
          s(
            'It is useful when one ship serves several bases, or when you switch devices. Your saved packages are available on each device with Refined PrUn, so you do not need to copy unload instructions between them.',
          )
        }}
      </p>
    </SectionDescription>
    <SectionHeader>{{ s('First-time setup') }}</SectionHeader>
    <SectionDescription :class="$style.description">
      {{ s('Open') }} <PrunLink command="COM" inline>COM</PrunLink
      >{{ s(', click "new group", add no other members, and name the group "')
      }}{{ channelIdentifier }}{{ s('".') }}
    </SectionDescription>
    <SectionHeader>{{ s('Use it with Dispatch') }}</SectionHeader>
    <SectionDescription :class="$style.description">
      <ol :class="$style.steps">
        <li>
          {{ s('In') }} <PrunLink command="XIT DSP" inline>XIT DSP</PrunLink
          >{{
            s(
              ', assign a ship and enable AGT in the Agent column for each base you want it to serve.',
            )
          }}
        </li>
        <li>
          {{
            s(
              'Run the dispatch package through to the end. It saves an "Auto Offload" package for each selected stop.',
            )
          }}
        </li>
        <li>
          {{
            s(
              'After the ship lands, return to XIT AGT and click REFRESH. Click OPEN for that stop, then EXECUTE, and follow the ACT prompts to unload supplies and load base output.',
            )
          }}
        </li>
        <li>
          {{
            s(
              'For a route with more stops, Agent fills in the next destination in SFC. Check and submit the flight there, then repeat after landing.',
            )
          }}
        </li>
      </ol>
    </SectionDescription>
  </div>
</template>

<style module>
.help {
  .description {
    padding: 4px;
  }

  p {
    margin: 0;
  }

  p + p {
    margin-top: 4px;
  }
}

.steps {
  margin: 0;
  padding-inline-start: 18px;

  li + li {
    margin-top: 4px;
  }
}
</style>
