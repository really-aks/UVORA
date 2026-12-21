import { ArrowLeft, Search } from 'lucide-react';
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
    <header className="lg:hidden sticky top-0 z-30 bg-[#F7F6F2]/90 dark:bg-[#0B0D12]/90 backdrop-blur-lg border-b border-[#141821]/[0.1] dark:border-white/[0.1] pt-[env(safe-area-inset-top)]">
      <div className="w-full h-[52px] px-4 flex items-center justify-between gap-2.5">
        {/* Left: Brand or contextual Back + single-line route title */}
        <div className="flex items-center gap-2 min-w-0">
          {isPrimaryRoot ? (
            <div className="flex items-center gap-2 min-w-0">
              <Link
                to="/"
                aria-label="UVORA Home"
                className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] py-1 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
              >
                <UvoraEmblem size={24} />
                {isHome && (
                  <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#0F141E] dark:text-[#F4F6F9] whitespace-nowrap">
                    UVORA
                  </span>
                )}
              </Link>
              {!isHome && (
                <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#0F141E] dark:text-[#F4F6F9] truncate">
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
                  className="h-10 w-10 -ml-1.5 rounded-[8px] flex items-center justify-center text-[#0F141E] dark:text-[#F4F6F9] hover:bg-[#0F141E]/6 dark:hover:bg-[#F4F6F9]/8 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
                >
                  <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              )}
              <span className="font-display text-[15px] font-bold tracking-[-0.01em] text-[#0F141E] dark:text-[#F4F6F9] truncate">
                {meta.mobileTitle}
              </span>
            </>
          )}
        </div>

        {/* Right: Search + Theme icon triggers */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open universal search"
            className="h-10 w-10 rounded-[8px] flex items-center justify-center text-[#0F141E] dark:text-[#F4F6F9] hover:bg-[#0F141E]/6 dark:hover:bg-[#F4F6F9]/8 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
          >
            <Search className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>

          <ThemeToggle
            theme={theme}
            onToggle={onToggleTheme}
            variant="icon"
            className="!min-h-[40px] !min-w-[40px] !h-10 !w-10 !border-transparent !bg-transparent rounded-[8px]"
          />
        </div>
      </div>
    </header>
  );
}
