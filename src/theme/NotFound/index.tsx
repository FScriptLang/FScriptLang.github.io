import React, {useEffect, type ReactNode} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import NotFound from '@theme-original/NotFound';
import {legacyManualRedirect} from '../../utils/legacyManualRedirect.mjs';

export default function NotFoundWrapper(): ReactNode {
  const {siteConfig: {baseUrl}} = useDocusaurusContext();

  useEffect(() => {
    // Read the requested URL, including when GitHub Pages serves 404.html.
    const target = legacyManualRedirect(window.location.pathname, baseUrl);
    if (target) window.location.replace(target);
  }, [baseUrl]);

  return <NotFound />;
}
