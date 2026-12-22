import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import HomePage from '../pages/HomePage';
import { AppShell } from './layouts/AppShell';

const DiscoverPage = lazy(() => import('../pages/DiscoverPage'));
const LibraryPage = lazy(() => import('../pages/LibraryPage'));
const MorePage = lazy(() => import('../pages/MorePage'));
const SpacesPage = lazy(() => import('../pages/SpacesPage'));

const FileStudioPage = lazy(() => import('../pages/files/FileStudioPage'));
const FileStudioToolPage = lazy(() =>
  import('../pages/files/FileStudioToolPage').then((m) => ({ default: m.FileStudioToolPage }))
);

// Primary navigation tabs (Home, Discover, Spaces, Library, More) load eagerly
// for instantaneous local switching with zero skeleton flash.
// Secondary detail, studio, and settings pages stay lazily code-split.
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
const ContactPage = lazy(() => import('../pages/ContactPage'));
const FeedbackPage = lazy(() => import('../pages/FeedbackPage'));
const WhatsNewPage = lazy(() => import('../pages/WhatsNewPage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const PrivacyPolicyPage = lazy(() => import('../pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('../pages/TermsPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

const DiscoverToolDetailPage = lazy(
  () => import('../pages/knowledge/DiscoverToolDetailPage')
);
const HowToIndexPage = lazy(() => import('../pages/knowledge/HowToIndexPage'));
const HowToDetailPage = lazy(() => import('../pages/knowledge/HowToDetailPage'));
const TechIndexPage = lazy(() => import('../pages/knowledge/TechIndexPage'));
const TechArticlePage = lazy(() => import('../pages/knowledge/TechArticlePage'));
const ExplainersIndexPage = lazy(
  () => import('../pages/knowledge/ExplainersIndexPage')
);
const ExplainerDetailPage = lazy(
  () => import('../pages/knowledge/ExplainerDetailPage')
);
const CopyrightPage = lazy(() => import('../pages/CopyrightPage'));
const EditorialPolicyPage = lazy(() => import('../pages/EditorialPolicyPage'));
const AdminRouteEntry = lazy(() => import('../pages/admin/AdminRouteEntry'));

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
      {/* Private Admin V1 — isolated outside public AppShell */}
      <Route
        path="/admin"
        element={
          <Suspense fallback={<RouteFallback />}>
            <AdminRouteEntry />
          </Suspense>
        }
      />
      <Route
        path="/admin/submissions/:id"
        element={
          <Suspense fallback={<RouteFallback />}>
            <AdminRouteEntry />
          </Suspense>
        }
      />

      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route
          path="files"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioPage mode="studio" />
            </Suspense>
          }
        />
        <Route
          path="files/tools"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioPage mode="directory" />
            </Suspense>
          }
        />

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
          path="discover/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <DiscoverToolDetailPage />
            </Suspense>
          }
        />
        <Route
          path="how-to"
          element={
            <Suspense fallback={<RouteFallback />}>
              <HowToIndexPage />
            </Suspense>
          }
        />
        <Route
          path="how-to/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <HowToDetailPage />
            </Suspense>
          }
        />
        <Route
          path="tech"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TechIndexPage />
            </Suspense>
          }
        />
        <Route
          path="tech/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TechArticlePage />
            </Suspense>
          }
        />
        <Route
          path="explainers"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ExplainersIndexPage />
            </Suspense>
          }
        />
        <Route
          path="explainers/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ExplainerDetailPage />
            </Suspense>
          }
        />
        <Route path="explore" element={<Navigate to="/explainers" replace />} />
        <Route
          path="spaces"
          element={
            <Suspense fallback={<RouteFallback />}>
              <SpacesPage />
            </Suspense>
          }
        />

        <Route path="spaces/tools" element={<Navigate to="/files/tools" replace />} />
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
          path="spaces/tools/text-viewer"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-text-viewer" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/document-reader"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-doc-reader-convert" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/text-utilities"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-text-utilities" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/csv-tsv-viewer"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-csv-tsv-viewer" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/spreadsheet-viewer"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-table-studio" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/image-inspector"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-image-inspector" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/image-converter"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-image-converter" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/file-compare"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-text-compare" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/json-formatter"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-json-formatter" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/xml-formatter"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-xml-formatter" />
            </Suspense>
          }
        />
        <Route
          path="spaces/tools/base64-utility"
          element={
            <Suspense fallback={<RouteFallback />}>
              <FileStudioToolPage productId="file-base64-utility" />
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
          path="contact"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ContactPage />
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
          path="privacy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PrivacyPolicyPage />
            </Suspense>
          }
        />
        <Route
          path="terms"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TermsPage />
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
          path="copyright"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CopyrightPage />
            </Suspense>
          }
        />
        <Route
          path="editorial-policy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <EditorialPolicyPage />
            </Suspense>
          }
        />
        <Route
          path="about/editorial-policy"
          element={
            <Suspense fallback={<RouteFallback />}>
              <EditorialPolicyPage />
            </Suspense>
          }
        />
        <Route
          path="corrections"
          element={
            <Suspense fallback={<RouteFallback />}>
              <EditorialPolicyPage />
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
