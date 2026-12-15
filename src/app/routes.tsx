import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import DiscoverPage from '../pages/DiscoverPage';
import HomePage from '../pages/HomePage';
import LibraryPage from '../pages/LibraryPage';
import MorePage from '../pages/MorePage';
import SpacesPage from '../pages/SpacesPage';
import { AppShell } from './layouts/AppShell';

function FilesAliasRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/spaces/tools/universal-file-workspace${search}`} replace />;
}

// Primary navigation tabs (Home, Discover, Spaces, Library, More) load eagerly
// for instantaneous local switching with zero skeleton flash.
// Secondary detail, studio, and settings pages stay lazily code-split.
const ToolsPage = lazy(() => import('../pages/spaces/ToolsPage'));
const EducationPage = lazy(() => import('../pages/spaces/EducationPage'));
const TechnologyPage = lazy(() => import('../pages/spaces/TechnologyPage'));
const ExplorePage = lazy(() => import('../pages/spaces/ExplorePage'));
const AnswersPage = lazy(() => import('../pages/spaces/AnswersPage'));
const ResourcesPage = lazy(() => import('../pages/spaces/ResourcesPage'));
const FileInspectorHashPage = lazy(() => import('../pages/spaces/FileInspectorHashPage'));
const ZipArchiveStudioPage = lazy(() => import('../pages/spaces/ZipArchiveStudioPage'));
const PdfViewerPage = lazy(() => import('../pages/spaces/PdfViewerPage'));
const PdfOrganizerPage = lazy(() => import('../pages/spaces/PdfOrganizerPage'));
const PdfMarkupPage = lazy(() => import('../pages/spaces/PdfMarkupPage'));
const PdfConvertPage = lazy(() => import('../pages/spaces/PdfConvertPage'));
const EntryDetailPage = lazy(() => import('../pages/spaces/EntryDetailPage'));
const CollectionDetailPage = lazy(() => import('../pages/CollectionDetailPage'));
const SearchPage = lazy(() => import('../pages/SearchPage'));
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
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading view"
      className="w-full min-h-[240px]"
    />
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

        <Route path="discover" element={<DiscoverPage />} />
        <Route path="spaces" element={<SpacesPage />} />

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
          path="spaces/tools/file-inspector-hash"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileInspectorHashPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/zip-archive-studio"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ZipArchiveStudioPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/pdf-viewer"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PdfViewerPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/pdf-organizer"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PdfOrganizerPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/pdf-markup"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PdfMarkupPage />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/pdf-convert"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PdfConvertPage />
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

        <Route path="library" element={<LibraryPage />} />
        <Route
          path="library/collections/:collectionId"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CollectionDetailPage />
            </Suspense>
          }
        />

        <Route path="more" element={<MorePage />} />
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
