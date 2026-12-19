import { ArrowLeft, ChevronRight, Search } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { normalizePathname } from '../../app/routing/navState';
import {
  getEntryBySpaceAndSlug,
  getSectionById,
  isValidSpaceId,
} from '../../data/platformData';
import { getFileProductCapabilityByRoute } from '../../lib/files/core/capabilityRegistry';
import {
  getDiscoverToolBySlug,
  getExplainerBySlug,
  getHowToGuideBySlug,
  getTechArticleBySlug,
} from '../../data/knowledge';
import type { ThemeMode } from '../../theme/tokens';
import { ThemeToggle } from '../ui/ThemeToggle';
import { UvoraEmblem } from '../ui/UvoraBrand';

interface TopContextBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

export interface RouteMeta {
  title: string;
  mobileTitle: string;
  parentPath?: string;
  crumbs: { label: string; to?: string }[];
}

export function getRouteMeta(rawPathname: string): RouteMeta {
  const pathname = normalizePathname(rawPathname);

  if (pathname === '/') {
    return { title: 'UVORA', mobileTitle: 'UVORA', crumbs: [{ label: 'Home' }] };
  }
  if (pathname === '/discover') {
    return {
      title: 'Discover',
      mobileTitle: 'Discover',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Discover' }],
    };
  }
  if (pathname.startsWith('/discover/')) {
    const slug = pathname.replace('/discover/', '').split('/')[0];
    const tool = getDiscoverToolBySlug(slug);
    return {
      title: tool ? tool.name : 'Directory Entry',
      mobileTitle: tool ? tool.name : 'Discover',
      parentPath: '/discover',
      crumbs: [
        { label: 'Home', to: '/' },
        { label: 'Discover', to: '/discover' },
        { label: tool ? tool.name : 'Not Found' },
      ],
    };
  }
  if (pathname === '/how-to') {
    return {
      title: 'How-To Guides',
      mobileTitle: 'How-To',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'How-To' }],
    };
  }
  if (pathname.startsWith('/how-to/')) {
    const slug = pathname.replace('/how-to/', '').split('/')[0];
    const guide = getHowToGuideBySlug(slug);
    return {
      title: guide ? guide.title : 'Guide Not Found',
      mobileTitle: 'How-To',
      parentPath: '/how-to',
      crumbs: [
        { label: 'Home', to: '/' },
        { label: 'How-To', to: '/how-to' },
        { label: guide ? guide.title : 'Not Found' },
      ],
    };
  }
  if (pathname === '/tech') {
    return {
      title: 'UVORA Tech',
      mobileTitle: 'Tech',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Tech' }],
    };
  }
  if (pathname.startsWith('/tech/')) {
    const slug = pathname.replace('/tech/', '').split('/')[0];
    const article = getTechArticleBySlug(slug);
    return {
      title: article ? article.headline : 'Briefing Not Found',
      mobileTitle: 'Tech',
      parentPath: '/tech',
      crumbs: [
        { label: 'Home', to: '/' },
        { label: 'Tech', to: '/tech' },
        { label: article ? article.headline : 'Not Found' },
      ],
    };
  }
  if (pathname === '/explainers' || pathname === '/explore') {
    return {
      title: 'Explainers & Research',
      mobileTitle: 'Explainers',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Explainers' }],
    };
  }
  if (pathname.startsWith('/explainers/')) {
    const slug = pathname.replace('/explainers/', '').split('/')[0];
    const explainer = getExplainerBySlug(slug);
    return {
      title: explainer ? explainer.title : 'Explainer Not Found',
      mobileTitle: 'Explainers',
      parentPath: '/explainers',
      crumbs: [
        { label: 'Home', to: '/' },
        { label: 'Explainers', to: '/explainers' },
        { label: explainer ? explainer.title : 'Not Found' },
      ],
    };
  }
  if (pathname === '/files') {
    return {
      title: 'File & Document Studio',
      mobileTitle: 'File Studio',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'File Studio' }],
    };
  }
  if (pathname === '/files/tools') {
    return {
      title: 'Tool Directory',
      mobileTitle: 'Tools',
      parentPath: '/files',
      crumbs: [
        { label: 'Home', to: '/' },
        { label: 'File Studio', to: '/files' },
        { label: 'Tools' },
      ],
    };
  }
  if (pathname === '/spaces') {
    return {
      title: 'Spaces',
      mobileTitle: 'Spaces',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Spaces' }],
    };
  }
  if (pathname.startsWith('/spaces/')) {
    const parts = pathname.split('/').filter(Boolean);
    const spaceId = parts[1];
    const slug = parts[2];
    if (isValidSpaceId(spaceId)) {
      const space = getSectionById(spaceId);
      if (slug) {
        const entry = getEntryBySpaceAndSlug(spaceId, slug);
        if (!entry || entry.spaceId !== spaceId) {
          if (spaceId === 'tools') {
            const capability = getFileProductCapabilityByRoute(pathname);
            if (capability) {
              return {
                title: capability.title,
                mobileTitle: capability.shortTitle,
                parentPath: `/spaces/${spaceId}`,
                crumbs: [
                  { label: 'Spaces', to: '/spaces' },
                  { label: space.title, to: `/spaces/${spaceId}` },
                  { label: capability.title },
                ],
              };
            }
          }
          return {
            title: 'Page Not Found',
            mobileTitle: 'Not Found',
            parentPath: `/spaces/${spaceId}`,
            crumbs: [
              { label: 'Spaces', to: '/spaces' },
              { label: space.title, to: `/spaces/${spaceId}` },
              { label: 'Not Found' },
            ],
          };
        }
        return {
          title: entry.title,
          // Keep compact mobile top bar readable by showing parent Space context
          // while the full responsive entry title renders cleanly in the article header.
          mobileTitle: space.title,
          parentPath: `/spaces/${spaceId}`,
          crumbs: [
            { label: 'Spaces', to: '/spaces' },
            { label: space.title, to: `/spaces/${spaceId}` },
            { label: entry.title },
          ],
        };
      }
      return {
        title: space.title,
        mobileTitle: space.title,
        parentPath: '/spaces',
        crumbs: [{ label: 'Spaces', to: '/spaces' }, { label: space.title }],
      };
    }
  }
  if (pathname === '/search') {
    return {
      title: 'Search',
      mobileTitle: 'Search',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Search' }],
    };
  }
  if (pathname === '/library') {
    return {
      title: 'Library',
      mobileTitle: 'Library',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Library' }],
    };
  }
  if (pathname.startsWith('/library/collections/')) {
    return {
      title: 'Collection',
      mobileTitle: 'Collection',
      parentPath: '/library',
      crumbs: [
        { label: 'Library', to: '/library' },
        { label: 'Collection' },
      ],
    };
  }
  if (pathname === '/more') {
    return {
      title: 'More',
      mobileTitle: 'More',
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'More' }],
    };
  }
  if (pathname === '/settings' || pathname.startsWith('/settings/')) {
    return {
      title: 'Settings',
      mobileTitle: 'Settings',
      parentPath: '/more',
      crumbs: [{ label: 'More', to: '/more' }, { label: 'Settings' }],
    };
  }

  const staticTitles: Record<string, string> = {
    '/help': 'Help Centre',
    '/contact': 'Contact & Support',
    '/feedback': 'Contact & Support',
    '/whats-new': "What's New",
    '/about': 'About UVORA',
    '/privacy': 'Privacy Policy',
    '/terms': 'Terms of Use',
    '/legal/privacy': 'Privacy Policy',
    '/legal/terms': 'Terms of Use',
    '/copyright': 'Copyright Policy',
    '/editorial-policy': 'Editorial Policy',
    '/about/editorial-policy': 'Editorial Policy',
    '/corrections': 'Corrections Log',
  };

  if (staticTitles[pathname]) {
    return {
      title: staticTitles[pathname],
      mobileTitle: staticTitles[pathname],
      parentPath: '/',
      crumbs: [{ label: 'Home', to: '/' }, { label: staticTitles[pathname] }],
    };
  }

  return {
    title: 'Page Not Found',
    mobileTitle: 'Not Found',
    parentPath: '/',
    crumbs: [{ label: 'Home', to: '/' }, { label: 'Not Found' }],
  };
}

const PRIMARY_ROOT_PATHS = new Set([
  '/',
  '/files',
  '/discover',
  '/how-to',
  '/more',
]);

export function TopContextBar({
  theme,
  onToggleTheme,
  onOpenSearch,
}: TopContextBarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const normalized = normalizePathname(pathname);
  const meta = getRouteMeta(normalized);
  const isPrimaryRoot = PRIMARY_ROOT_PATHS.has(normalized);
  const isHome = normalized === '/';

  const handleBack = () => {
    const historyIdx =
      typeof window !== 'undefined' &&
      typeof window.history.state?.idx === 'number'
        ? window.history.state.idx
        : 0;

    if (historyIdx > 0) {
      navigate(-1);
    } else if (meta.parentPath) {
      navigate(meta.parentPath);
    } else {
      navigate('/');
    }
  };

  return (
    <header className="relative lg:sticky lg:top-0 z-20 pt-[max(0.75rem,env(safe-area-inset-top))] lg:pt-3.5 pb-1">
      <div className="w-full max-w-[1140px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile Brand/Context or Back button; Desktop Contextual Breadcrumbs */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="lg:hidden flex items-center gap-2 min-w-0">
            {isPrimaryRoot ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <Link
                  to="/"
                  aria-label="UVORA Home"
                  className="inline-flex items-center gap-2 py-1 rounded-full shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  <UvoraEmblem size={28} />
                  {isHome && (
                    <span className="font-display text-lg font-bold tracking-tight text-[#0A1124] dark:text-white whitespace-nowrap">
                      UVORA
                    </span>
                  )}
                </Link>
                {!isHome && (
                  <span className="font-display text-lg font-bold tracking-tight text-[#0A1124] dark:text-white truncate">
                    {meta.mobileTitle}
                  </span>
                )}
              </div>
            ) : (
              <>
                {meta.parentPath && (
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label="Go back"
                    className="min-h-[44px] min-w-[44px] rounded-full glass-frosted glass-interactive flex items-center justify-center text-[#0A1124] dark:text-slate-100 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
                  </button>
                )}
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0A1124] dark:text-white truncate pl-0.5">
                  {meta.mobileTitle}
                </span>
              </>
            )}
          </div>

          {/* Desktop Contextual Breadcrumb Bar */}
          <nav
            aria-label="Breadcrumb"
            className="hidden lg:flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 min-w-0 px-3.5 py-2 rounded-full glass-frosted"
          >
            {meta.crumbs.map((crumb, idx) => {
              const isLast = idx === meta.crumbs.length - 1;
              return (
                <span key={`${crumb.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                  {idx > 0 && (
                    <ChevronRight
                      className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {crumb.to && !isLast ? (
                    <Link
                      to={crumb.to}
                      className="hover:text-[#0A1124] dark:hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:underline"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[#0A1124] dark:text-white truncate max-w-[320px]">
                      {crumb.label}
                    </span>
                  )}
                </span>
              );
            })}
          </nav>
        </div>

        {/* Right: Global Search + Theme Icon Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open universal search"
            className="min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center justify-center gap-2 text-xs font-medium text-[#0A1124] dark:text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Search
              className="w-4 h-4 text-blue-600 dark:text-cyan-300 shrink-0"
              aria-hidden="true"
            />
            <span className="hidden lg:inline whitespace-nowrap">Search</span>
            <kbd className="hidden xl:inline font-mono text-[10px] text-slate-500 dark:text-slate-400">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle
            theme={theme}
            onToggle={onToggleTheme}
            variant="icon"
            className="rounded-full"
          />
        </div>
      </div>
    </header>
  );
}
