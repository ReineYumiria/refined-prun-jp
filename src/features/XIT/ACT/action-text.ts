import { getExtensionLocale, t } from '@src/infrastructure/i18n';
import { L } from '@src/infrastructure/prun-ui/i18n';
import type { LogTag } from './runner/logger';

const keys: Readonly<Record<string, string>> = {
  "Click here if you don't": 'clickHereIfYouDonT',
  'know what to do!': 'knowWhatToDo',
  QUICKSTART: 'quickstart',
  'CREATE NEW': 'createNew',
  IMPORT: 'import',
  Name: 'name',
  Execute: 'execute',
  Edit: 'edit',
  Delete: 'delete',
  'No action packages.': 'noActionPackages',
  EXECUTE: 'executeUpper',
  EDIT: 'editUpper',
  delete: 'deleteUpper',
  'Create Action Package': 'createActionPackage',
  CREATE: 'create',
  Type: 'type',
  Description: 'description',
  'Material Groups': 'materialGroups',
  Content: 'content',
  'No groups yet.': 'noGroupsYet',
  edit: 'editUpperVariant',
  ADD: 'add',
  Actions: 'actions',
  'No actions yet.': 'noActionsYet',
  Commands: 'commands',
  RENAME: 'rename',
  EXPORT: 'export',
  Rename: 'renameUpper',
  Export: 'exportUpper',
  'Status:': 'status',
  'Configure group parameters ↑': 'configureGroupParameters',
  'Press Execute to start': 'pressExecuteToStart',
  APPLY: 'apply',
  CONFIGURE: 'configure',
  PREVIEW: 'preview',
  CANCEL: 'cancel',
  ACT: 'act',
  SKIP: 'skip',
  'Import Action Package': 'importActionPackage',
  UPLOAD: 'upload',
  Quickstart: 'quickstartUpper',
  'This prefilled action package will resupply your base with materials for a given number of days.':
    'thisPrefilledActionPackageWillResupplyYourBaseWithMaterialsForAGivenNumberOfDays',
  'The created action package will have two actions: buy missing materials from the CX, then transfer them to the configured (next step) ship.':
    'theCreatedActionPackageWillHaveTwoActionsBuyMissingMaterialsFromTheCxThenTransferThemToTheConfiguredNextStepShip',
  'After clicking "Create", you will be taken to the action package runner. Once there, first configure the target ship, then press "Execute" and press "Act" until the package is done.':
    'afterClickingCreateYouWillBeTakenToTheActionPackageRunnerOnceThereFirstConfigureTheTargetShipThenPressExecuteAndPressActUntilThePackageIsDone',
  'Note: You need a ship parked at the selected CX for this to work.':
    'noteYouNeedAShipParkedAtTheSelectedCxForThisToWork',
  'CX to Resupply From': 'cxToResupplyFrom',
  'Planet to Resupply': 'planetToResupply',
  'Resupply Days': 'resupplyDays',
  'Rename Action Package': 'renameActionPackage',
  'WARNING: Renaming an action package will break all existing tile links to it (including this one). You can see the full list of your action packages in XIT ACT.':
    'warningRenamingAnActionPackageWillBreakAllExistingTileLinksToItIncludingThisOneYouCanSeeTheFullListOfYourActionPackagesInXitAct',
  From: 'from',
  To: 'to',
  'Auto-provision': 'autoProvision',
  'enable auto-provision': 'enableAutoProvision',
  'Material Group': 'materialGroup',
  Origin: 'origin',
  Destination: 'destination',
  Currency: 'currency',
  'Payment per Ton': 'paymentPerTon',
  'Days to Fulfill': 'daysToFulfill',
  Location: 'location',
  'Trade Type': 'tradeType',
  'skip cx buy': 'skipCxBuy',
  'Skip CX Buy': 'skipCxBuyUpper',
  'Whether to skip purchasing materials and only perform the transfer.':
    'whetherToSkipPurchasingMaterialsAndOnlyPerformTheTransfer',
  Exchange: 'exchange',
  'buy partial': 'buyPartial',
  'allow unfilled': 'allowUnfilled',
  'use cx inventory': 'useCxInventory',
  'Price Limits': 'priceLimits',
  'Buy Partial': 'buyPartialUpper',
  'Limit the purchase quantity to the stock available within your price limit when the package starts.':
    'limitThePurchaseQuantityToTheStockAvailableWithinYourPriceLimitWhenThePackageStarts',
  'Allow Unfilled': 'allowUnfilledUpper',
  'Create a full bid order even if there is not enough stock on the CX.':
    'createAFullBidOrderEvenIfThereIsNotEnoughStockOnTheCx',
  'Use CX Inventory': 'useCxInventoryUpper',
  'Whether to use stock in the CX warehouse when calculating how much needs to be bought.':
    'whetherToUseStockInTheCxWarehouseWhenCalculatingHowMuchNeedsToBeBought',
  'Edit Price Limits': 'editPriceLimits',
  CLOSE: 'close',
  Planet: 'planet',
  'Natural ID or name': 'naturalIdOrName',
  'buy fuel': 'buyFuel',
  'Buy Missing Fuel': 'buyMissingFuel',
  'Whether the fuel will be bought if there is not enough stock (CX warehouse only).':
    'whetherTheFuelWillBeBoughtIfThereIsNotEnoughStockCxWarehouseOnly',
  'ADD MATERIAL': 'addMaterial',
  Materials: 'materials',
  'Day Threshold': 'dayThreshold',
  'All buildings older than this threshold will be repaired.':
    'allBuildingsOlderThanThisThresholdWillBeRepaired',
  'Time Offset': 'timeOffset',
  'The number of days in the future this repair will be conducted.':
    'theNumberOfDaysInTheFutureThisRepairWillBeConducted',
  'Total Weight': 'totalWeight',
  ', Total Volume': 'TotalVolume',
  'Total Weight --, Total Volume --': 'totalWeightTotalVolume',
  'Fit to Ship': 'fitToShip',
  'Fit Selected': 'fitSelected',
  Days: 'days',
  'The number of days of supplies to refill the planet with.':
    'theNumberOfDaysOfSuppliesToRefillThePlanetWith',
  'Which materials to include in the resupply group.': 'whichMaterialsToIncludeInTheResupplyGroup',
  'configure on execution': 'configureOnExecution',
  'Configure on Execution': 'configureOnExecutionUpper',
  'All Exchanges': 'allExchanges',
  'use base inv': 'useBaseInv',
  'workforce only': 'workforceOnly',
  'Material Exclusions': 'materialExclusions',
  'Materials to be excluded from the group. List material tickers separated by commas.':
    'materialsToBeExcludedFromTheGroupListMaterialTickersSeparatedByCommas',
  'Use Base Inv': 'useBaseInvUpper',
  'Whether to count the materials currently in the base towards the totals.':
    'whetherToCountTheMaterialsCurrentlyInTheBaseTowardsTheTotals',
  'Workforce Only': 'workforceOnlyUpper',
  'Whether to limit the materials in the group to workforce consumables only.':
    'whetherToLimitTheMaterialsInTheGroupToWorkforceConsumablesOnly',
  'CX Buy Exclusions': 'cxBuyExclusions',
  None: 'none',
  'Add Materials': 'addMaterials',
  Tickers: 'tickers',
  'ACT CX Buy actions skip these materials. Enter one or more material tickers separated by commas.':
    'actCxBuyActionsSkipTheseMaterialsEnterOneOrMoreMaterialTickersSeparatedByCommas',
  'Add Action': 'addAction',
  'Edit Action': 'editAction',
  'Add Material Group': 'addMaterialGroup',
  'Edit Material Group': 'editMaterialGroup',
  SAVE: 'save',
  'Paste JSON': 'pasteJson',
  'Upload JSON': 'uploadJson',
  Buy: 'buy',
  Sell: 'sell',
  All: 'all',
  Workforce: 'workforce',
  Production: 'production',
  'ACTION PACKAGES': 'actionPackages',
  'EDIT ACTION PACKAGE': 'editActionPackage',
  'EXECUTE ACTION PACKAGE': 'executeActionPackage',
  'Allows to automate certain tasks.': 'allowsToAutomateCertainTasks',
  DELETE: 'deleteUpperVariant',
  'Invalid action package name. Use only letters, numbers, spaces, periods, and hyphens.':
    'invalidActionPackageNameUseOnlyLettersNumbersSpacesPeriodsAndHyphens',
  'A fixed list of materials and quantities': 'aFixedListOfMaterialsAndQuantities',
  'Calculate consumables needed based on burn rate': 'calculateConsumablesNeededBasedOnBurnRate',
  'Paste materials from clipboard at execution time': 'pasteMaterialsFromClipboardAtExecutionTime',
  'Calculate repair materials for aging buildings': 'calculateRepairMaterialsForAgingBuildings',
  'Create a buying or selling contract draft': 'createABuyingOrSellingContractDraft',
  'Create a shipping contract draft': 'createAShippingContractDraft',
  'Collect planetary upkeep data via POPI/POPID/COGC buffers':
    'collectPlanetaryUpkeepDataViaPopiPopidCogcBuffers',
  'Buy materials from a commodity exchange': 'buyMaterialsFromACommodityExchange',
  'Refuel all ships docked near a storage': 'refuelAllShipsDockedNearAStorage',
  'Transfer materials between storages at the same location':
    'transferMaterialsBetweenStoragesAtTheSameLocation',
  INFO: 'info',
  ACTION: 'action',
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  'Action Package is already running': 'actionPackageIsAlreadyRunning',
  'Action Package execution failed': 'actionPackageExecutionFailed',
  'Action Package execution started': 'actionPackageExecutionStarted',
  'Generated steps for valid actions:': 'generatedStepsForValidActions',
  'Action Package execution completed': 'actionPackageExecutionCompleted',
  'Action Package execution canceled': 'actionPackageExecutionCanceled',
  'Action Package is not running': 'actionPackageIsNotRunning',
  'No actions were generated': 'noActionsWereGenerated',
  'Missing material group': 'missingMaterialGroup',
  'Unrecognized material group': 'unrecognizedMaterialGroup',
  'Unrecognized material group type': 'unrecognizedMaterialGroupType',
  'Action Package execution failed due to a runtime error':
    'actionPackageExecutionFailedDueToARuntimeError',
  'Please report this error to the extension developer':
    'pleaseReportThisErrorToTheExtensionDeveloper',
  'Waiting for action feedback...': 'waitingForActionFeedback',
  'Looking for Create New button...': 'lookingForCreateNewButton',
  'Waiting for draft to be created...': 'waitingForDraftToBeCreated',
  'Setting contract name...': 'settingContractName',
  'Saving draft details...': 'savingDraftDetails',
  'Opening template selection...': 'openingTemplateSelection',
  'Adding materials to template...': 'addingMaterialsToTemplate',
  'Applying template...': 'applyingTemplate',
  'Saving conditions...': 'savingConditions',
  'Setting auto-provision store...': 'settingAutoProvisionStore',
  'Setting up MTRA buffer...': 'settingUpMtraBuffer',
  'Waiting for storage update...': 'waitingForStorageUpdate',
  'Setting up CXPO buffer...': 'settingUpCxpoBuffer',
  'Bid order created': 'bidOrderCreated',
  'No materials parsed': 'noMaterialsParsed',
};

// Only use for extension-owned display text, never stored values or user names.
export function actionText(english: string): string;
export function actionText(english: undefined): undefined;
export function actionText(english: string | undefined): string | undefined;
export function actionText(english: string | undefined) {
  if (english === undefined) {
    return english;
  }
  if (getExtensionLocale() === 'ja' && english === 'Planet') {
    const official = L.ProductionLines.table.header.planet();
    if (official && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(official)) {
      return official;
    }
  }
  const key = Object.hasOwn(keys, english) ? keys[english] : undefined;
  return key ? t('act.' + key, english) : english;
}

type Option = string | { label: string; value: string };

export function actionOptions(options: Option[], fixedLabels = false) {
  return options.map(x => {
    const label = typeof x === 'string' ? x : x.label;
    if (!fixedLabels && label !== 'Configure on Execution' && label !== 'All Exchanges') {
      return x;
    }
    return { label: actionText(label), value: typeof x === 'string' ? x : x.value };
  });
}

const logMessages: Partial<Record<Exclude<LogTag, null>, string[]>> = {
  INFO: ['Action Package execution started', 'Generated steps for valid actions:'],
  SUCCESS: ['Action Package execution completed'],
  CANCEL: ['Action Package execution canceled'],
  ERROR: [
    'Action Package is already running',
    'Action Package execution failed',
    'Action Package is not running',
    'No actions were generated',
    'Missing material group',
    'Unrecognized material group',
    'Unrecognized material group type',
    'Action Package execution failed due to a runtime error',
    'Please report this error to the extension developer',
  ],
};

// Keep untagged user labels, structured logs, external errors and unknown text intact.
export function actionLogText(tag: LogTag, message: string) {
  return tag && logMessages[tag]?.includes(message) ? actionText(message) : message;
}

// Other statuses can contain commands, user names or raw action descriptions.
export function actionStatusText(status: string) {
  return status.endsWith('...') || status === 'Bid order created' ? actionText(status) : status;
}

const pasteMessages = [
  [
    /^expected TICKER, QUANTITY\[, PRICE\] \(got (\d+) fields\)$/,
    'pasteFields',
    'expected TICKER, QUANTITY[, PRICE] (got {value1} fields)',
  ],
  [/^unknown ticker "(.*)"$/, 'pasteTicker', 'unknown ticker "{value1}"'],
  [/^"(.*)" is not a supported number$/, 'pasteNumber', '"{value1}" is not a supported number'],
  [
    /^"(.*)" is not a finite positive number$/,
    'pastePositive',
    '"{value1}" is not a finite positive number',
  ],
  [
    /^quantity "(.*)" has ambiguous separators; write it without grouping$/,
    'pasteQuantitySeparator',
    'quantity "{value1}" has ambiguous separators; write it without grouping',
  ],
  [
    /^price "(.*)" has ambiguous separators; write it without grouping$/,
    'pastePriceSeparator',
    'price "{value1}" has ambiguous separators; write it without grouping',
  ],
  [
    /^quantity "(.*)" is not a whole number$/,
    'pasteInteger',
    'quantity "{value1}" is not a whole number',
  ],
  [
    /^price "(.*)" has more than two decimal places$/,
    'pasteDecimals',
    'price "{value1}" has more than two decimal places',
  ],
  [
    /^price "(.*)" has more than (\d+) significant figures \(use (.*)\)$/,
    'pasteSignificant',
    'price "{value1}" has more than {value2} significant figures (use {value3})',
  ],
  [
    /^conflicting price for (.*); line (\d+) used (.*)$/,
    'pasteConflict',
    'conflicting price for {value1}; line {value2} used {value3}',
  ],
  [
    /^Paste mixes (tab-separated|semicolon-separated|comma-separated) and (tab-separated|semicolon-separated|comma-separated) rows\. Use one delimiter throughout\.$/,
    'pasteDelimiter',
    'Paste mixes {value1} and {value2} rows. Use one delimiter throughout.',
  ],
] as const;

// This adapter is only for the Paste parser's own diagnostics, not arbitrary logs.
export function pasteText(message: string) {
  for (const [pattern, key, english] of pasteMessages) {
    const match = pattern.exec(message);
    if (match) {
      const values = Object.fromEntries(match.slice(1).map((x, i) => [`value${i + 1}`, x]));
      return t(`act.${key}`, english, values);
    }
  }
  return message;
}
