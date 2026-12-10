/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter } from 'react-router';
import { LegacyHashRedirect } from './app/LegacyHashRedirect';
import { ErrorBoundary } from './app/layouts/ErrorBoundary';
import { AppProviders } from './app/providers/AppProviders';
import { AppRoutes } from './app/routes';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LegacyHashRedirect />
        <AppProviders>
          <AppRoutes />
        </AppProviders>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
