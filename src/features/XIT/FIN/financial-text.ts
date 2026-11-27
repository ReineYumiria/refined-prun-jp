import { getExtensionLocale, t } from '@src/infrastructure/i18n';
import { L } from '@src/infrastructure/prun-ui/i18n';

const keys: Readonly<Record<string, string>> = {
  'Financial overview': 'financialOverview',
  'Profitability Report': 'profitabilityReport',
  'Balance Statement': 'balanceStatement',
  'Financial Charts': 'financialCharts',
  Financial: 'financial',
  'Key Figures': 'keyFigures',
  'Inventory Breakdown': 'inventoryBreakdown',
  Name: 'name',
  'Quick Assets': 'quickAssets',
  'Current Assets': 'currentAssets',
  'Non-Current Assets': 'nonCurrentAssets',
  'Total Assets': 'totalAssets',
  Equity: 'equity',
  'Equity (Partial)': 'equityPartial',
  'Equity Growth': 'equityGrowth',
  'Equity Growth (Partial)': 'equityGrowthPartial',
  'Quick Liabilities': 'quickLiabilities',
  'Current Liabilities': 'currentLiabilities',
  'Non-Current Liabilities': 'nonCurrentLiabilities',
  'Total Liabilities': 'totalLiabilities',
  'Liquidation Value': 'liquidationValue',
  'Quick Ratio': 'quickRatio',
  'Debt Ratio': 'debtRatio',
  'Daily Cost': 'dailyCost',
  'Daily Repairs': 'dailyRepairs',
  'Daily Revenue': 'dailyRevenue',
  'Daily Profit': 'dailyProfit',
  'Daily Margin': 'dailyMargin',
  'Production Overview': 'productionOverview',
  'Breakdown by Planet': 'breakdownByPlanet',
  Cost: 'cost',
  Repairs: 'repairs',
  Revenue: 'revenue',
  Profit: 'profit',
  Margin: 'margin',
  'Cash and Cash Equivalents': 'cashAndCashEquivalents',
  Cash: 'cash',
  Deposits: 'deposits',
  'MM Materials': 'mmMaterials',
  'Accounts Receivable': 'accountsReceivable',
  'Loans Receivable': 'loansReceivable',
  Principal: 'principal',
  Interest: 'interest',
  Inventory: 'inventory',
  'CX-Listed Materials': 'cxListedMaterials',
  'CX Inventory': 'cxInventory',
  'Materials in Transit': 'materialsInTransit',
  'Base Inventory': 'baseInventory',
  'Finished Goods': 'finishedGoods',
  'Work-in-Progress (WIP)': 'workInProgressWip',
  'Raw Materials': 'rawMaterials',
  'Workforce Consumables': 'workforceConsumables',
  'Other Items': 'otherItems',
  'Fuel Tanks': 'fuelTanks',
  'Materials Receivable': 'materialsReceivable',
  'Buildings, net': 'buildingsNet',
  'Market Value': 'marketValue',
  Infrastructure: 'infrastructure',
  'Resource Extraction': 'resourceExtraction',
  Production: 'production',
  'Acc. Depreciation': 'accDepreciation',
  'Ships, net': 'shipsNet',
  'Long-Term Receivables': 'longTermReceivables',
  'Loans Principal': 'loansPrincipal',
  'Intangible Assets': 'intangibleAssets',
  'HQ Upgrades': 'hqUpgrades',
  'APEX Representation Center': 'apexRepresentationCenter',
  'Accounts Payable': 'accountsPayable',
  'Materials Payable': 'materialsPayable',
  'Loans Payable': 'loansPayable',
  'Long-Term Payables': 'longTermPayables',
  'Current Period': 'currentPeriod',
  'Last Period': 'lastPeriod',
  'Previous Period': 'previousPeriod',
  Change: 'change',
  Total: 'total',
  'Less:': 'less',
  'Asset Breakdown': 'assetBreakdown',
  Current: 'current',
  'Non-Current': 'nonCurrent',
  Chart: 'chart',
  Value: 'value',
  Date: 'date',
  Other: 'other',
  'Error: Not a valid chart type': 'errorNotAValidChartType',
  'Equity Mode': 'equityMode',
  'full equity': 'fullEquity',
  'Price Settings': 'priceSettings',
  'Ignored Materials': 'ignoredMaterials',
  'Collected Data Points': 'collectedDataPoints',
  'Collect Data Point': 'collectDataPoint',
  'Hide Backup Merge': 'hideBackupMerge',
  'Merge Financial Backups': 'mergeFinancialBackups',
  Command: 'command',
  delete: 'delete',
  'Danger Zone': 'dangerZone',
  'Clear Financial Data': 'clearFinancialData',
  'Clear all historical financial data': 'clearAllHistoricalFinancialData',
  'You are about to delete a historical data point. Do you want to continue?':
    'youAreAboutToDeleteAHistoricalDataPointDoYouWantToContinue',
  'You are about to clear all historical financial data. Do you want to continue?':
    'youAreAboutToClearAllHistoricalFinancialDataDoYouWantToContinue',
  'Invalid backup file.': 'invalidBackupFile',
  'no data': 'noData',
  'Backup A': 'backupA',
  'Backup B': 'backupB',
  Upload: 'upload',
  Report: 'report',
  'Base backup': 'baseBackup',
  'Base latest day': 'baseLatestDay',
  'Other latest day': 'otherLatestDay',
  'Days added (v1)': 'daysAddedV1',
  'Days added (v2)': 'daysAddedV2',
  'Download Merged Backup': 'downloadMergedBackup',
  'Deposits: CX': 'depositsCx',
  'Deposits: FX': 'depositsFx',
  'Loans Receivable: Principal': 'loansReceivablePrincipal',
  'Loans Receivable: Interest': 'loansReceivableInterest',
  'Buildings Market Value': 'buildingsMarketValue',
  'Buildings: Infrastructure': 'buildingsInfrastructure',
  'Buildings: Resource Extraction': 'buildingsResourceExtraction',
  'Buildings: Production': 'buildingsProduction',
  'Buildings Acc. Depreciation': 'buildingsAccDepreciation',
  'Ships Market Value': 'shipsMarketValue',
  'Ships Acc. Depreciation': 'shipsAccDepreciation',
  'LTR: Accounts Receivable': 'ltrAccountsReceivable',
  'LTR: Materials in Transit': 'ltrMaterialsInTransit',
  'LTR: Materials Receivable': 'ltrMaterialsReceivable',
  'LTR: Loans Principal': 'ltrLoansPrincipal',
  'Loans Payable: Principal': 'loansPayablePrincipal',
  'Loans Payable: Interest': 'loansPayableInterest',
  'Long-Term Accounts Payable': 'longTermAccountsPayable',
  'Long-Term Materials Payable': 'longTermMaterialsPayable',
  'Long-Term Loans Principal': 'longTermLoansPrincipal',
  'Quick Assets are: Cash and Cash Equivalents, Current Accounts Receivable, and Current Loans Receivable (see XIT FINBS for more details). These assets are either liquid or close-to-liquid and are used in Quick Ratio calculation.':
    'quickAssetsTooltip',
  'Quick Liabilities are: Current Accounts Payable and Current Loans Payable (see XIT FINBS for more details). These liabilities represent immediate financial obligations and are used in Quick Ratio calculation.':
    'quickLiabilitiesTooltip',
  'The market value of all company’s assets that can be converted to cash directly. The Liquidation Value excludes such assets as ships, HQ upgrades, and ARC, since they cannot be sold on the market.':
    'liquidationValueTooltip',
  "The quick, or acid-test ratio, compares a company's quick assets to its quick liabilities to see if it has enough cash to pay its immediate liabilities, such as short-term debt. Generally, a ratio of 1.0 or more indicates a company can pay its short-term obligations, while a ratio of less than 1.0 indicates it might struggle to pay them.":
    'quickRatioTooltip',
  'The debt ratio is defined as the ratio of total debt to total assets. A debt ratio of greater than 100% means a company has more debt than assets while a debt ratio of less than 100% indicates that a company has more assets than debt.':
    'debtRatioTooltip',
  'Market Maker materials currently stored in CX warehouses. You can customize the list of these materials using XIT SET FIN. Since these materials can be converted into cash immediately, they are considered Cash Equivalents.':
    'mmValuationTooltip',
  'This entry is not included in the Equity calculation. To include it, turn on the full equity mode in XIT SET FIN.':
    'excludedEquityTooltip',
  'In this mode, equity includes the market value of all assets, including ships, HQ upgrades, and ARC. Not recommended for beginners, as starter ships have a disproportionate value compared to starting resources. Note that even with this mode disabled, your financial data history is still collected in full, so you can always switch to full equity mode later.':
    'equityModeTooltip',
  'Comma-separated list of Market Maker materials. The price of these materials will be equal to MM Bid price.':
    'mmMaterialsTooltip',
  'Comma-separated list of ignored materials. The price of these materials is considered to be zero.':
    'ignoredMaterialsTooltip',
  'A backup is a user data file saved with Export User Data on the Gameplay tab in XIT SET.':
    'backupTooltip',
  'Smoothing: {value}': 'smoothing',
  'skipped, data length mismatch ({left} vs {right})': 'lengthMismatch',
};

const official: Readonly<Record<string, () => string | undefined>> = {
  equity: () => L.FinanceOverviewPanel.indicators.equity(),
  currentAssets: () => L.FinanceOverviewPanel.indicators.assets.current(),
};

export function financialText(english: string, values?: Record<string, string | number>): string {
  const prefix = english.match(/^(-+\s*)/)?.[0] ?? '';
  const text = english.slice(prefix.length).replace(/\s+/g, ' ').trim();
  const key = Object.hasOwn(keys, text) ? keys[text] : undefined;
  if (key === undefined) {
    return english;
  }
  if (getExtensionLocale() === 'ja') {
    const localized = official[key]?.();
    if (localized && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(localized)) {
      return prefix + localized;
    }
  }
  return prefix + t(`finance.${key}`, english.slice(prefix.length), values);
}
