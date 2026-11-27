import { t } from '@src/infrastructure/i18n';
import { createTranslator } from '@src/infrastructure/i18n/create-translator';

const englishDescriptions: Readonly<Record<string, string>> = {
  'xit-command-autocomplete':
    'Adds XIT command autocomplete with bilingual description search. Reload after toggling. Uses private React internals.',
  'prod-localize-headers': 'PROD: Localizes three production table headers in Japanese.',
  'always-visible-tile-controls': 'Makes top-right tile controls always visible.',
  'bbl-clean-repair-info':
    'BBL: Hides "Last repair", "Established", and "Repair costs" rows if they are empty or irrelevant to repairs.',
  'bbl-collapsible-categories':
    'BBL: Makes categories collapsible and collapses the "Infrastructure" category by default.',
  'bbl-hide-book-value': 'BBL: Hides the "Book value" row.',
  'bs-hide-zero-workforce': 'BS: Hides workforce rows with zero current workforce.',
  'cogcpex-clean-labels':
    'COGCPEX: Hides "Advertising Campaign:" and "Education Events:" parts of the campaign labels.',
  'contd-import-export': 'CONTD: Adds importing and exporting of contract templates.',
  'context-controls-no-hover':
    'Prevents the context controls from displaying description while hovering over.',
  'cxob-depth-bars': 'CXOB: Adds market depth bars.',
  'cxob-hide-section-headers': 'CXOB: Hides "Offers" and "Requests" headers.',
  'cxos-hide-delete-filled': 'CXOS: Hides the "Delete Filled" button when filters are hidden.',
  'cxos-hide-exchange': 'CXOS: Hides the "Exchange" column.',
  'cxpo-shorten-fields':
    'CXPO: Replaces values of "Exchange" and "Material" fields with corresponding tickers.',
  'finla-hide-ecd': 'FINLA: Hides the ECD row.',
  'flt-flex-fuel': 'FLT: Allows the fuel column layout to better use available space.',
  'flt-flight-status-icons': 'FLT: Replaces the flight status text with arrow icons.',
  'flt-shorten-addresses': 'FLT: Shortens addresses in "Location" and "Destination".',
  'flt-shorten-cargo-capacity':
    'FLT: Removes "t" and "m³" and converts cargo capacity label to k-notation.',
  'hide-ctx-name': 'Hides the current context name label (CTX).',
  'hide-form-errors': 'Hides error labels from form fields with incorrect input.',
  'hide-item-names': 'Hides item names and removes item grid gaps in all inventories.',
  'hide-system-chat-messages': 'Hides system messages in chats.',
  'hide-weight-volume-labels': 'Hides "Weight" and "Volume" labels in all inventories.',
  'inv-shorten-addresses': 'INV: Shortens addresses in the main INV command.',
  'inv-shorten-storage-types': 'INV: Shortens storage type names in the table and filters.',
  'inv-shpt-condition-indicator':
    'INV/SHPI: Adds a contract condition indicator to SHPT and BLCK items.',
  'lm-clean-ads': 'LM: Hides redundant information from ads.',
  'lm-hide-rating': 'LM: Hides rating icon from ads.',
  'mat-clean-info': 'MAT: Hides "Ticker" and "Natural resource" fields.',
  'minimize-headers': 'Minimizes headers in CX, CONT, LM, and SYSI.',
  'nots-clean-notifications': 'NOTS: Hides redundant information from notifications.',
  'pli-cogc-label':
    'PLI: Replaces "Chamber of Global Commerce" row label with "CoGC ({program type})".',
  'prod-hide-percent': 'PROD: Hides percent value in the order list.',
  'prodq-hide-government-links': 'PRODQ: Hides fee collector links.',
  'prodq-shorten-material-links':
    'PRODQ: Shortens material full names into their ticker with a link.',
  'sfc-auto-close': 'SFC: Auto-closes the window on success.',
  'shorten-shpt-blck-address': 'Shortens addresses in SHPT and BLCK items.',
  'shpf-hide-sort-options': 'SHPF: Hides inventory sort options.',
  'sidebar-hide-zero-currencies': 'Hides currencies with zero balance in the right sidebar.',
  'wf-workforce-filters': 'WF: Adds filters to hide zero workforce types and consumables.',
  'adm-neutral-withdraw-button': 'ADM: Applies the "neutral" style to the "Withdraw" vote button.',
  'align-chat-delete-button': 'Moves the "delete" button to prevent chat message layout shift.',
  'audio-volume-slider':
    'Adds a volume slider to the game settings in the top-right corner of the screen.',
  'auto-resize-buffers': 'Automatically resizes the buffer size on command change.',
  'bbc-building-count': 'BBC: Adds a building count label to the building icons.',
  'bbl-condition-progress-bar': 'BBL: Adds a progress bar to the building condition row.',
  'bbl-dangerous-demolish': 'BBL: Applies the "danger" style to the "Demolish" button.',
  'bbl-dangerous-repair':
    'BBL: Applies the "danger" style to the "Repair" button if the building condition is >98%.',
  'bbl-sticky-dividers': 'BBL: Makes building category dividers sticky.',
  'better-item-colors': 'Alters item colors to be more easily recognized.',
  'bigger-item-count-font': 'Makes the item count label font bigger.',
  'blck-item-destination': 'Adds a destination address to BLCK items.',
  'browser-tab-name': 'Renames browser tab based on the current screen',
  'bs-building-list': 'BS: Adds a building summary list.',
  'bs-merge-area-stats': 'BS: Merges the area progress bar field with the detailed area stats row.',
  'bs-satisfaction-percentage':
    'BS: Adds a workforce satisfaction percentage label to the satisfaction progress bar.',
  'bs-warehouse-button': 'BS: Adds a "Warehouse" button.',
  'bui-sort-recipes': 'BUI: Sorts the recipes and materials by category/ticker/amount sort order.',
  'chat-command-links': 'Renders text in backticks as command links.',
  'chat-images': 'Adds images to chat messages containing image URLs.',
  'clickable-apex-logo':
    'Makes the APEX logo clickable and leading to the user company info screen.',
  'cmds-clickable-commands': 'CMDS: Makes commands clickable.',
  'co-base-count': 'CO: Adds a "Base Count" row.',
  'cogcu-contribution-maxed': 'COGCU: Automatically maxes the contribution sliders.',
  'cont-fulfill-next': 'CONT: Adds a fulfill-next button with pending condition count.',
  'contd-bulk-add-commodity':
    'CONTD: Adds a count input to add multiple commodity/shipment rows at once.',
  'contd-condition-address-placeholder':
    'CONTD: Sets the current address as the placeholder for the address field of the condition editor.',
  'contd-fill-all-button':
    'CONTD: Adds "all" buttons next to the first commodity fields to copy values to every other commodity.',
  'contribution-bulk-controls':
    'Adds bulk controls (NONE, ALL) to contribution menus in CoGC and population upkeep tiles.',
  'correct-commands': 'Corrects tile commands.',
  'custom-left-sidebar': 'Makes the sidebar on the left customizable via settings.',
  'cx-search-bar': 'CX: Adds a search bar for materials.',
  'cxm-reorder': 'CXM: Adds drag-and-drop to reorder exchanges.',
  'cxo-delete-order-button': 'CXO/FXO: Adds a delete button.',
  'cxob-center-on-open': 'CXOB: Centers the order book on open.',
  'cxob-delete-own-exchange-orders': 'CXOB/FXOB: Adds a delete button to own orders.',
  'cxob-supply-demand-values': 'CXOB: Adds supply and demand value labels.',
  'cxpc-chart-types': 'CXPC: Adds "Smooth" and "Aligned" chart types.',
  'cxpo-auto-price': 'CXPO: Adds automatic price calculation.',
  'cxpo-bigger-buttons': 'CXPO: Makes "Buy" and "Sell" buttons bigger.',
  'cxpo-command-shortcut':
    'CXPO: Opens the CXPO buffer by typing an exchange shortcut and a material ticker, like "a dw" or "rat mor".',
  'cxpo-order-book': 'CXPO: Adds a compact order book.',
  'exp-expert-eta': 'EXP: Displays ETA for the next expert to appear.',
  'expand-sidebar-contract-list': 'Fully expands the contracts list in the sidebar.',
  'favicon-notification-badge': 'Adds a notification count badge to the browser tab favicon.',
  'finla-more-columns': 'FINLA: Adds columns for additional liquid asset types.',
  'flt-arrival-eta': 'FLT: Adds an arrival date to the "ETA" column.',
  'flt-ship-condition': 'FLT: Adds a ship condition label to the "Name" column.',
  'focus-buffers-on-click': 'Focuses buffers on click anywhere, not just the header.',
  'funny-materials': 'Improves material icon rendering.',
  'fxpo-better-current-price': 'FXPO: Sets the current price to the order book price.',
  'fxpo-maximum-lot-size':
    'FXPO: Adds a "Maximum Lot Size" field to fill the top order in the order book.',
  'header-calculator-button':
    'Adds a calculator button to the buffer header of LM, CX and XIT commands.',
  'header-duplicate-button': 'Adds a tile duplicate button to the buffer header.',
  'header-hide-controls-button':
    'Adds buttons to hide and show context controls for tiles containing them.',
  'hide-inactive-close-button':
    'Hides the close button on single tile windows where it does nothing.',
  'highlight-own-exchange-orders': 'Highlights own orders in CXOB and FXOB.',
  'highlight-production-order-error':
    'Highlights production orders with errors in PROD, PRODQ, and PRODCO.',
  'input-math': 'Evaluates math expressions in numeric text fields on Enter or Tab.',
  'inv-analysis-button':
    'INV: Adds an Analysis button that shows an XIT STO summary pane, expandable to a full companion buffer.',
  'inv-compress-inventory-info': 'INV/SHPI: Compresses specific inventory info into a row.',
  'inv-custom-item-sorting': 'INV/SHPI: Adds custom sorting modes to inventories.',
  'inv-item-markers': 'INV/SHPI: Adds bottom-left item markers.',
  'inv-search': 'INV/SHPI: Adds a search bar to the main INV buffer.',
  'inv-ship-destination-location': 'INV: Shows in-flight ship destinations in the Location column.',
  'inv-ship-names': 'INV: Shows ship names in ship-owned inventory rows.',
  'inv-show-space-remaining':
    'INV/SHPI: Shows the remaining weight and volume capacity of the selected store in INV and SHPI',
  'inv-warehouse-button': 'INV: Adds a WAR context button to base inventories.',
  'item-icons': 'Adds icons to items.',
  'item-ticker-shadow': 'Adds a shadow to item tickers.',
  'lead-per-day-column': 'LEAD: Adds a "Per Day" column to the "Commodity Production" leaderboard.',
  'lm-colored-buy-sell': 'LM: Colors the BUYING and SELLING in green and red respectively.',
  'lm-highlight-own-ads': 'LM: Highlights own ads.',
  'lm-item-icons': 'LM: Adds material and shipment icons to ads.',
  'macos-antialiased-font': 'Applies antialiased smoothing to all fonts on macOS.',
  'market-context-menu': 'Right click any material to quickly see material market buttons.',
  'mat-linkify-category':
    'MAT: Makes material category clickable and leading to XIT MATS with the material category.',
  'mat-refined-prun-price': 'MAT: Adds a "Refined PrUn Price" row.',
  'mtra-auto-focus-amount': 'MTRA: Automatically focuses the amount input on buffer open.',
  'mtra-transfer-on-enter': 'MTRA: Triggers transfer on Enter and closes the buffer on success.',
  'mu-fix-sector-names': 'MU: Fixes sector names, for example LE => LS.',
  'nots-material-ticker': 'NOTS: Replaces material name with material ticker.',
  'nots-notification-type-label': 'NOTS: Adds a colored notification type label.',
  'nots-ship-arrival-inventory': 'NOTS: Opens ship inventory on "ship arrived" notification click.',
  'other-context-notification-count':
    'Adds a counter for notifications from other contexts in the NOTS header label.',
  'pli-warehouse-open-button':
    'PLI: Adds an "open" button to the warehouse row when the player has a warehouse.',
  'prevent-delete-button-misclicks':
    'Makes the "delete" button in chats work only when shift is held down.',
  'prod-burn-link': 'PROD: Adds a XIT BURN link to the context bar.',
  'prod-order-eta': 'PROD: Adds a finish ETA label to orders.',
  'prodco-order-eta': 'PRODCO: Adds a finish ETA label to orders.',
  'prodq-order-eta': 'PRODQ: Adds a finish ETA label to orders.',
  'prodq-queue-load': 'PRODQ: Adds a daily load percentage label to queued orders.',
  'prun-bugs': 'Fixes PrUn bugs.',
  'rprun-version-label': 'Adds a bottom-right "Refined PrUn version" label.',
  'screen-layout-lock': 'Adds screen locking.',
  'screen-tab-bar-folders': 'Adds folder management to the screen tab bar.',
  'screen-tab-bar': 'Adds a tab bar for user screens.',
  'search-auto-focus': 'Auto-focuses the search bar in PLI and SYSI.',
  'sfc-exchange-destinations':
    'SFC: Adds commodity exchange shortcut buttons to the destination field.',
  'sfc-flight-cost': 'SFC: Shows flight cost, including fees and fuel.',
  'sfc-flight-eta': 'SFC: Adds an arrival date to the "Duration" column.',
  'shipping-per-unit-price': 'Adds a per-unit price label to ads in LM, LMA, and LMP.',
  'shpi-base-inv-button': 'SHPI: Adds an INV context button when the ship is landed at a base.',
  'shpi-warehouse-button':
    'SHPI: Adds a WAR context button when the ship is landed at an address with a warehouse.',
  'sidebar-contracts-details': 'Adds a partner name to contracts in the sidebar on the right.',
  'sysi-blue-negative-value': 'SYSI: Makes lower negative planet values blue instead of red.',
  'table-rows-alternating-colors': 'Colors even rows in lighter color in all tables.',
  'tile-controls-background': 'Adds a solid color background to the top-right tile controls.',
  'unclipped-tooltips': 'Prevents tooltips from being clipped by tile boundaries.',
  'usr-subscription-level': 'USR: Adds user license info.',
};

interface FeatureTextSource {
  id: string;
  description: string;
}
const englishNames: Readonly<Record<string, string>> = {
  'xit-command-autocomplete': 'XIT command autocomplete',
};
const japanese = createTranslator(() => 'ja');

function hasTranslation(feature: FeatureTextSource) {
  return (
    Object.hasOwn(englishDescriptions, feature.id) &&
    englishDescriptions[feature.id] === feature.description
  );
}

export function featureName(feature: FeatureTextSource) {
  return hasTranslation(feature)
    ? t('features.name.' + feature.id, englishNames[feature.id] ?? feature.id)
    : feature.id;
}

export function featureDescription(feature: FeatureTextSource) {
  return hasTranslation(feature)
    ? t('features.description.' + feature.id, feature.description)
    : feature.description;
}

export function filterFeatures<T extends FeatureTextSource>(items: T[], query: string) {
  const keywords = query
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}_]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (keywords.length === 0) {
    return items;
  }
  return items.filter(feature => {
    const translated = hasTranslation(feature)
      ? japanese('features.name.' + feature.id, feature.id) +
        ' ' +
        japanese('features.description.' + feature.id, feature.description)
      : '';
    const text = (feature.id + ' ' + feature.description + ' ' + translated).toLowerCase();
    return keywords.some(x => text.includes(x));
  });
}
