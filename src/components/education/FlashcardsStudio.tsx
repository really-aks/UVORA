import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { SurfaceCard } from '../ui/SurfaceCard';
import {
  type StudyFlashcard,
  loadFlashcardsFromStorage,
  saveFlashcardsToStorage,
} from '../../lib/storage/workspaceAppsStorage';

export function FlashcardsStudio() {
  const [cards, setCards] = useState<StudyFlashcard[]>(() => loadFlashcardsFromStorage());
  const [selectedDeck, setSelectedDeck] = useState<string>('All');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newDeck, setNewDeck] = useState('Custom Study');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  useEffect(() => {
    saveFlashcardsToStorage(cards);
  }, [cards]);

  const decks = useMemo(() => {
    const names = Array.from(new Set(cards.map((c) => c.deck)));
    return ['All', ...names];
  }, [cards]);

  const filteredCards = useMemo(() => {
    if (selectedDeck === 'All') return cards;
    return cards.filter((c) => c.deck === selectedDeck);
  }, [cards, selectedDeck]);

  const safeIndex = filteredCards.length > 0 ? Math.min(cardIndex, filteredCards.length - 1) : 0;
  const currentCard = filteredCards[safeIndex] ?? null;

  const masteredCount = filteredCards.filter((c) => c.mastered).length;
  const masteryPct =
    filteredCards.length > 0 ? Math.round((masteredCount / filteredCards.length) * 100) : 0;

  const goNext = () => {
    if (filteredCards.length <= 1) return;
    setFlipped(false);
    setCardIndex((prev) => (prev + 1) % filteredCards.length);
  };

  const goPrev = () => {
    if (filteredCards.length <= 1) return;
    setFlipped(false);
    setCardIndex((prev) => (prev - 1 + filteredCards.length) % filteredCards.length);
  };

  const toggleMastered = (id: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, mastered: !c.mastered } : c))
    );
  };

  const resetDeckMastery = () => {
    const ids = new Set(filteredCards.map((c) => c.id));
    setCards((prev) =>
      prev.map((c) => (ids.has(c.id) ? { ...c, mastered: false } : c))
    );
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const created: StudyFlashcard = {
      id: `fc-custom-${Date.now().toString(36)}`,
      deck: newDeck.trim().slice(0, 40) || 'Custom Study',
      front: newFront.trim().slice(0, 300),
      back: newBack.trim().slice(0, 600),
      mastered: false,
      isBuiltIn: false,
    };
    setCards((prev) => [created, ...prev]);
    setSelectedDeck(created.deck);
    setCardIndex(0);
    setFlipped(false);
    setNewFront('');
    setNewBack('');
    setShowAddForm(false);
  };

  const handleDeleteCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    setFlipped(false);
    setCardIndex(0);
  };

  return (
    <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uv-accent-text">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Active Recall Practice</span>
          </div>
          <h2 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-[#0A1124] dark:text-white">
            Interactive Study Flashcards
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
            {masteredCount} of {filteredCards.length} mastered ({masteryPct}%) · Saved locally in this browser
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowAddForm((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAddForm ? 'Close Form' : 'Add Flashcard'}</span>
          </Button>
          {masteredCount > 0 && (
            <Button variant="ghost" size="sm" onClick={resetDeckMastery}>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Mastery</span>
            </Button>
          )}
        </div>
      </div>

      {/* Deck Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {decks.map((deck) => (
          <button
            key={deck}
            type="button"
            onClick={() => {
              setSelectedDeck(deck);
              setCardIndex(0);
              setFlipped(false);
            }}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedDeck === deck
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {deck}
          </button>
        ))}
      </div>

      {/* Add Custom Flashcard Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCard}
          className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#0A1124] dark:text-white">
            Create Custom Study Flashcard
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={newDeck}
              onChange={(e) => setNewDeck(e.target.value)}
              placeholder="Deck name (e.g. Biology, JS)"
              aria-label="Flashcard deck name"
              className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
            />
            <input
              type="text"
              required
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Question / Prompt (Front)…"
              aria-label="Flashcard front prompt"
              className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
            />
          </div>
          <textarea
            required
            rows={2}
            value={newBack}
            onChange={(e) => setNewBack(e.target.value)}
            placeholder="Clear concise answer (Back)…"
            aria-label="Flashcard back answer"
            className="w-full p-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!newFront.trim() || !newBack.trim()}
            >
              Save Card Locally
            </Button>
          </div>
        </form>
      )}

      {/* Active Flip Card */}
      {currentCard ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-[168px] p-5 sm:p-6 rounded-2xl surface-subtle border border-slate-900/12 dark:border-white/12 text-left flex flex-col justify-between gap-4 hover:border-[var(--uvora-accent)]/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                {currentCard.deck} · Card {safeIndex + 1} / {filteredCards.length}
              </span>
              <span className="font-semibold uv-accent-text">
                {flipped ? 'Answer (Tap to show question)' : 'Prompt (Tap to reveal answer)'}
              </span>
            </div>

            <p className="font-display text-base sm:text-lg font-semibold text-[#0A1124] dark:text-white leading-relaxed">
              {flipped ? currentCard.back : currentCard.front}
            </p>

            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {currentCard.mastered ? 'Marked as mastered' : 'In active review'}
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={goPrev}
                disabled={filteredCards.length <= 1}
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={goNext}
                disabled={filteredCards.length <= 1}
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={currentCard.mastered}
                onClick={() => toggleMastered(currentCard.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  currentCard.mastered
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'uv-accent-bg'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{currentCard.mastered ? 'Mastered' : 'Mark Got It'}</span>
              </button>

              {!currentCard.isBuiltIn && (
                <button
                  type="button"
                  onClick={() => handleDeleteCard(currentCard.id)}
                  aria-label="Delete custom flashcard"
                  className="min-h-[38px] min-w-[38px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No flashcards in this deck yet. Click Add Flashcard to create one.
        </p>
      )}
    </SurfaceCard>
  );
}
