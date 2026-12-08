import { Search } from 'lucide-react';
import { PLATFORM_SECTIONS } from '../../data/platformData';
import type { RouteView } from '../../types/platform';

interface FooterProps {
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
}

export function Footer({ onNavigate, onOpenSearch }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white mt-16 sm:mt-24 pb-20 md:pb-0">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200">
          <div className="md:col-span-5">
            <a
              href="#/"
              onClick={(event) => {
                event.preventDefault();
                onNavigate('home');
              }}
              className="font-display text-2xl font-bold tracking-tight text-[#0F172A] inline-block"
            >
              UVORA
            </a>
            <p className="mt-2 text-base font-medium text-slate-700">
              One place. Endless possibilities.
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-sm">
              A modular, mobile-first digital platform foundation bringing together
              everyday tools, structured education, technology guides, curated discovery,
              clear answers, and reusable resources.
            </p>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-4">
              Platform Sections
            </h2>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-600">
              {PLATFORM_SECTIONS.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#/${section.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      onNavigate(section.id);
                    }}
                    className="inline-flex items-center min-h-[36px] hover:text-[#0F172A] hover:underline underline-offset-4 transition-colors"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-sm font-semibold text-[#0F172A] mb-4">
              Quick Access
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              Search guides, answers, planned tool specifications, and copyable
              resources across the platform.
            </p>
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-[#0F172A] bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <Search className="w-4 h-4 text-slate-600" aria-hidden="true" />
              <span>Open Universal Search</span>
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} UVORA. All rights reserved.</p>
          <p className="flex items-center gap-2 flex-wrap">
            <span>Foundation Milestone 1</span>
            <span aria-hidden="true">·</span>
            <span>Client-side architecture</span>
            <span aria-hidden="true">·</span>
            <span>Mobile-first responsive design</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
