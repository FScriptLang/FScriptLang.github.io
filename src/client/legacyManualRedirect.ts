import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import siteConfig from '@generated/docusaurus.config';
import {legacyManualRedirect} from '../utils/legacyManualRedirect.mjs';

function redirectLegacyManual(): void {
  if (!ExecutionEnvironment.canUseDOM) return;
  const target = legacyManualRedirect(window.location.pathname, siteConfig.baseUrl, window.location.hash);
  if (target) window.location.replace(target);
}

// Handle direct requests before the missing-page component is hydrated.
redirectLegacyManual();

export function onRouteDidUpdate(): void {
  redirectLegacyManual();
}
