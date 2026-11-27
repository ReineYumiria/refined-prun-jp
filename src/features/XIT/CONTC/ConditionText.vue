<script setup lang="ts">
import { t } from '@src/infrastructure/i18n';
import { fixed02 } from '@src/utils/format';
import AddressLink from '@src/features/XIT/CONTC/AddressLink.vue';
import PrunLink from '@src/components/PrunLink.vue';

defineProps<{ condition: PrunApi.ContractCondition }>();
</script>

<template>
  <template v-if="condition.type === 'BASE_CONSTRUCTION'">{{
    t('contracts.detail.BASE_CONSTRUCTION', 'Set up a base')
  }}</template>
  <template v-if="condition.type === 'BUILDING_CONSTRUCTION'">{{
    t('contracts.detail.BUILDING_CONSTRUCTION', 'Construct a building')
  }}</template>
  <template v-if="condition.type === 'BUY_MATERIAL_FROM_CATEGORY'">{{
    t('contracts.detail.BUY_MATERIAL_FROM_CATEGORY', 'Buy a material')
  }}</template>
  <template v-else-if="condition.type === 'COMEX_PURCHASE_PICKUP'">
    {{
      t('contracts.pickupQuantity', 'Pick up {amount} {ticker} @', {
        amount: String(condition.quantity!.amount - condition.pickedUp!.amount),
        ticker: condition.quantity!.material.ticker,
      })
    }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'CONSTRUCT_SHIP'">{{
    t('contracts.detail.CONSTRUCT_SHIP', 'Construct or modify a ship')
  }}</template>
  <template v-else-if="condition.type === 'CONTRIBUTION'">
    {{ t('contracts.detail.CONTRIBUTION', 'Contribute @') }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'DELIVERY'">
    {{
      t('contracts.deliverQuantity', 'Deliver {amount} {ticker} @', {
        amount: String(condition.quantity!.amount),
        ticker: condition.quantity!.material.ticker,
      })
    }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'DELIVERY_SHIPMENT'">
    {{ t('contracts.detail.DELIVERY_SHIPMENT', 'Deliver SHPT @') }}
    <AddressLink :address="condition.destination!" />
  </template>
  <template v-else-if="condition.type === 'EXPLORATION'">
    {{ t('contracts.detail.EXPLORATION', 'Explore') }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'FINISH_FLIGHT'">{{
    t('contracts.detail.FINISH_FLIGHT', 'Finish a flight')
  }}</template>
  <template v-else-if="condition.type === 'FULFILL_COUNTRY_CONTRACT'">
    {{ t('contracts.detail.FULFILL_COUNTRY_CONTRACT', 'Fulfill a faction contract') }}
  </template>
  <template v-else-if="condition.type === 'GATEWAY_FUEL'">
    {{ t('contracts.detail.GATEWAY_FUEL', 'Refuel') }}
    <PrunLink inline :command="`GTW ${condition.gatewayId?.naturalId}`">{{
      condition.gatewayId?.name
    }}</PrunLink>
  </template>
  <template v-else-if="condition.type === 'HEADQUARTERS_UPGRADE'">{{
    t('contracts.detail.HEADQUARTERS_UPGRADE', 'Upgrade HQ')
  }}</template>
  <template v-else-if="condition.type === 'INCREASE_SATISFACTION'">{{
    t('contracts.detail.INCREASE_SATISFACTION', 'Increase satisfaction')
  }}</template>
  <template v-else-if="condition.type === 'INFRASTRUCTURE_CONSTRUCTION_FINISH'">
    {{ t('contracts.detail.INFRASTRUCTURE_CONSTRUCTION_FINISH', 'Finish building Infrastructure') }}
  </template>
  <template v-else-if="condition.type === 'INFRASTRUCTURE_CONSTRUCTION_START'">
    {{ t('contracts.detail.INFRASTRUCTURE_CONSTRUCTION_START', 'Start building Infrastructure') }}
  </template>
  <template v-else-if="condition.type === 'INFRASTRUCTURE_UPGRADE_FINISH'">
    {{ t('contracts.detail.INFRASTRUCTURE_UPGRADE_FINISH', 'Finish upgrading Infrastructure') }}
  </template>
  <template v-else-if="condition.type === 'INFRASTRUCTURE_UPGRADE_START'">
    {{ t('contracts.detail.INFRASTRUCTURE_UPGRADE_START', 'Start upgrading Infrastructure') }}
  </template>
  <template v-else-if="condition.type === 'INFRASTRUCTURE_UPKEEP'">
    {{ t('contracts.detail.INFRASTRUCTURE_UPKEEP', 'Upkeep') }}
    <PrunLink inline :command="`INFU ${condition.infrastructureId?.naturalId}`">{{
      condition.infrastructureId?.name
    }}</PrunLink>
  </template>
  <template v-else-if="condition.type === 'LOAN_INSTALLMENT'">
    {{
      t('contracts.payAuto', 'Pay {amount} {currency} (auto)', {
        amount: fixed02(condition.repayment!.amount + condition.interest!.amount),
        currency: condition.repayment!.currency,
      })
    }}
  </template>
  <template v-else-if="condition.type === 'LOAN_PAYOUT'">
    {{
      t('contracts.pay', 'Pay {amount} {currency}', {
        amount: fixed02(condition.amount!.amount),
        currency: condition.amount!.currency,
      })
    }}
  </template>
  <template v-else-if="condition.type === 'MAKE_MONEY'">{{
    t('contracts.detail.MAKE_MONEY', 'Make money')
  }}</template>
  <template v-else-if="condition.type === 'PAYMENT'">
    {{
      t('contracts.pay', 'Pay {amount} {currency}', {
        amount: fixed02(condition.amount!.amount),
        currency: condition.amount!.currency,
      })
    }}
  </template>
  <template v-else-if="condition.type === 'PICKUP'">{{
    t('contracts.detail.PICKUP', 'Pickup')
  }}</template>
  <template v-else-if="condition.type === 'PICKUP_SHIPMENT'">
    {{ t('contracts.detail.PICKUP_SHIPMENT', 'Pick up SHPT @') }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'PLACE_ORDER'">{{
    t('contracts.detail.PLACE_ORDER', 'Place an order')
  }}</template>
  <template v-else-if="condition.type === 'POWER'">{{
    t('contracts.detail.POWER', 'Become a governor')
  }}</template>
  <template v-else-if="condition.type === 'PRODUCTION_ORDER_COMPLETED'">
    {{ t('contracts.detail.PRODUCTION_ORDER_COMPLETED', 'Complete a production order') }}
  </template>
  <template v-else-if="condition.type === 'PRODUCTION_RUN'">{{
    t('contracts.detail.PRODUCTION_RUN', 'Run production')
  }}</template>
  <template v-else-if="condition.type === 'PROVISION'">
    {{
      t('contracts.provideQuantity', 'Provision {amount} {ticker} @', {
        amount: String(condition.quantity!.amount),
        ticker: condition.quantity!.material.ticker,
      })
    }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'PROVISION_SHIPMENT'">
    {{
      t('contracts.provideQuantity', 'Provision {amount} {ticker} @', {
        amount: String(condition.quantity!.amount),
        ticker: condition.quantity!.material.ticker,
      })
    }}
    <AddressLink :address="condition.address!" />
  </template>
  <template v-else-if="condition.type === 'REPAIR_SHIP'">{{
    t('contracts.detail.REPAIR_SHIP', 'Repair a ship')
  }}</template>
  <template v-else-if="condition.type === 'START_FLIGHT'">{{
    t('contracts.detail.START_FLIGHT', 'Start a flight')
  }}</template>
  <template v-else-if="condition.type === 'WAIT'">{{
    t('contracts.detail.WAIT', 'Wait')
  }}</template>
  <template v-else-if="condition.type === 'WORKFORCE_PROGRAM_PAYMENT'">
    {{
      t('contracts.pay', 'Pay {amount} {currency}', {
        amount: fixed02(condition.amount!.amount),
        currency: condition.amount!.currency,
      })
    }}
  </template>
  <template v-else-if="condition.type === 'WORKFORCE_PROGRAM_START'">
    {{ t('contracts.detail.WORKFORCE_PROGRAM_START', 'Start workforce program') }}
  </template>
  <template v-else>
    {{ t(`contracts.condition.${condition.type}`, condition.type) }}
  </template>
</template>
