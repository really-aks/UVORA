import { HomeDiscoverBand } from '../home/HomeDiscoverBand';
import { HomeHero } from '../home/HomeHero';
import { HomeKnowledgeBands } from '../home/HomeKnowledgeBands';
import { HomeStandardsBand } from '../home/HomeStandardsBand';
import { HomeStudioBand } from '../home/HomeStudioBand';

/**
 * UVORA Home — Editorial Ecosystem Index
 * Modularized across 5 distinct visual bands with zero repetitive card clones:
 * Masthead & Ledger → Dark Studio Workbench → Discover Catalog → Knowledge Publications → Standards.
 */
export function HomeView() {
  return (
    <div className="w-full space-y-20 sm:space-y-24 pb-10">
      <HomeHero />
      <HomeStudioBand />
      <HomeDiscoverBand />
      <HomeKnowledgeBands />
      <HomeStandardsBand />
    </div>
  );
}
