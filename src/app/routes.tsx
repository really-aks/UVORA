import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { LoadingState } from '../components/ui/StateDisplay';
import HomePage from '../pages/HomePage';
import { AppShell } from './layouts/AppShell';

function FilesAliasRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/spaces/tools/universal-file-workspace${search}`} replace />;
}

// Route-level lazy loading keeps the initial bundle light on mobile connections
const DiscoverPage = lazy(() => import('../pages/DiscoverPage'));
const SpacesPage = lazy(() => import('../pages/SpacesPage'));
const ToolsPage = lazy(() => import('../pages/spaces/ToolsPage'));
const EducationPage = lazy(() => import('../pages/spaces/EducationPage'));
const TechnologyPage = lazy(() => import('../pages/spaces/TechnologyPage'));
const ExplorePage = lazy(() => import('../pages/spaces/ExplorePage'));
const AnswersPage = lazy(() => import('../pages/spaces/AnswersPage'));
const ResourcesPage = lazy(() => import('../pages/spaces/ResourcesPage'));
const EntryDetailPage = lazy(() => import('../pages/spaces/EntryDetailPage'));
const LibraryPage = lazy(() => import('../pages/LibraryPage'));
const CollectionDetailPage = lazy(() => import('../pages/CollectionDetailPage'));
const SearchPage = lazy(() => import('../pages/SearchPage'));
const MorePage = lazy(() => import('../pages/MorePage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const HelpPage = lazy(() => import('../pages/HelpPage'));
const FeedbackPage = lazy(() => import('../pages/FeedbackPage'));
const WhatsNewPage = lazy(() => import('../pages/WhatsNewPage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const PrivacyPolicyPage = lazy(() => import('../pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('../pages/TermsPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function RouteFallback() {
  return (
    <div className="w-full py-2">
      <LoadingState count={2} label="Loading page…" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="files" element={<FilesAliasRedirect />} />

        <Route
          path="search"
          element={
            <Suspense fallback={<RouteFallback />}>
              <SearchPage />
            </Suspense>
          }
        />

        <Route
          path="discover"
          element={
            <Suspense fallback={<RouteFallback />}>
              <DiscoverPage />
            </Suspense>
          }
        />

        <Route
          path="spaces"
          element={
            <Suspense fallback={<RouteFallback />}>
              <SpacesPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ToolsPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/education"
          element={
            <Suspense fallback={<RouteFallback />}>
              <EducationPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/technology"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TechnologyPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/explore"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ExplorePage />
            </Suspense>
          }
        />
        <Route
          path="spaces/answers"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AnswersPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/resources"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ResourcesPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/:spaceId/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <EntryDetailPage />
            </Suspense>
          }
        />

        <Route
          path="library"
          element={
            <Suspense fallback={<RouteFallback />}>
              <LibraryPage />
            </Suspense>
          }
        />
        <Route
          path="library/collections/:collectionId"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CollectionDetailPage />
            </Suspense>
          }
        />

        <Route
          path="more"
          element={
            <Suspense fallback={<RouteFallback />}>
              <MorePage />
            </Suspense>
          }
        />
        <Route
          path="settings"
          element={
            <Suspense fallback={<RouteFallback />}>
              <SettingsPage />
            </Suspense>
          }
        />
        <Route
          path="settings/:category"
          element={
            <Suspense fallback={<RouteFallback />}>
              <SettingsPage />
            </Suspense>
          }
        />

        <Route
          path="help"
          element={
            <Suspense fallback={<RouteFallback />}>
              <HelpPage />
            </Suspense>
          }
        />
        <Route
          path="feedback"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FeedbackPage />
            </Suspense>
          }
        />
        <Route
          path="whats-new"
          element={
            <Suspense fallback={<RouteFallback />}>
              <WhatsNewPage />
            </Suspense>
          }
        />
        <Route
          path="about"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AboutPage />
            </Suspense>
          }
        />
        <Route
          path="legal/privacy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PrivacyPolicyPage />
            </Suspense>
          }
        />
        <Route
          path="legal/terms"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TermsPage />
            </Suspense>
          }
        />

        <Route
          path="*"
          element={
            <Suspense fallback={<RouteFallback />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  );
}
