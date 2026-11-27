import { L, localizationTree, lookupLocalization } from '@src/infrastructure/prun-ui/i18n';
import { t } from '@src/infrastructure/i18n';
import xit from '@src/features/XIT/xit-registry';
import { commandDescription } from '@src/features/XIT/command-description';

const officialTooltips: Record<string, () => string | undefined> = {
  BS: () => L.Frame.toggle.bases.tooltip(),
  COM: () => L.Frame.toggle.communication.tooltip(),
  CORP: () => L.Frame.toggle.corporation.tooltip(),
  CXL: () => L.Frame.toggle.cx.tooltip(),
  FLT: () => L.Frame.toggle.fleet.tooltip(),
  INV: () => L.Frame.toggle.inventories.tooltip(),
  MU: () => L.Frame.toggle.universemap.tooltip(),
  PROD: () => L.Frame.toggle.production.tooltip(),
  LEAD: () => L.Frame.toggle.leaderboards.tooltip(),
  CMDS: () => L.Frame.toggle.commands.tooltip(),
};

export function getSidebarTooltip(command: string) {
  const [name, parameter] = command.trim().toUpperCase().split(/\s+/);
  if (name === 'XIT') {
    const descriptor = xit.get(parameter?.split('_')[0] || 'CMDS');
    if (!descriptor) {
      return command;
    }
    const canonical = Array.isArray(descriptor.command)
      ? descriptor.command[0]
      : descriptor.command;
    return t(`sidebar.${canonical}`, commandDescription(descriptor));
  }
  const tooltip = officialTooltips[name]?.();
  if (tooltip) {
    return tooltip;
  }
  if (typeof localizationTree?.Command?.[name] === 'function') {
    const description = lookupLocalization(L.Command, name);
    if (typeof description === 'function') {
      return description() ?? command;
    }
  }
  return command;
}
