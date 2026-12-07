import { BIBLE_BOOKS } from './bibleBooks.ts';
import { BOOK_VERSE_ANCHORS } from './bookVerseAnchors.ts';
import type { BibleBook, GameChallenge } from '../types/bibletron.ts';

function rotateOptions(options: string[], seed: number): string[] {
  const unique: string[] = [];
  for (const opt of options) {
    const clean = opt.trim();
    if (clean && !unique.some((u) => u.toLowerCase() === clean.toLowerCase())) {
      unique.push(clean);
    }
  }
  const shift = Math.abs(seed) % unique.length;
  return unique.map((_, idx) => unique[(idx + shift) % unique.length]);
}

function trimSnippet(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function pickDistinctBooks(book: BibleBook, count: number, offset = 0): BibleBook[] {
  const pool = BIBLE_BOOKS.filter(
    (other) =>
      other.bookId !== book.bookId &&
      other.category !== book.category &&
      other.era !== book.era
  );
  const fallbackPool = BIBLE_BOOKS.filter((other) => other.bookId !== book.bookId);
  const source = pool.length >= count ? pool : fallbackPool;
  const picks: BibleBook[] = [];
  for (let i = 0; i < source.length && picks.length < count; i++) {
    const idx = (book.bookNumber * 7 + offset + i * 11) % source.length;
    const candidate = source[idx];
    if (!picks.some((p) => p.bookId === candidate.bookId)) {
      picks.push(candidate);
    }
  }
  return picks;
}

function buildAuthorDistractors(book: BibleBook): string[] {
  const normAuthor = book.author.toLowerCase();
  const candidates = Array.from(
    new Set(
      BIBLE_BOOKS.map((b) => b.author).filter(
        (a) =>
          a.toLowerCase() !== normAuthor &&
          !a.toLowerCase().includes(normAuthor.split(' ')[0]) &&
          !normAuthor.includes(a.toLowerCase().split(' ')[0])
      )
    )
  );
  const picks: string[] = [];
  for (let i = 0; i < candidates.length && picks.length < 3; i++) {
    picks.push(candidates[(book.bookNumber * 5 + i * 3) % candidates.length]);
  }
  return picks;
}

function buildChapterDistractors(count: number, seed: number): string[] {
  const offsets = [
    count === 1 ? 4 : Math.max(1, count - 3),
    count + 6,
    count === 12 ? 28 : count + 14,
    count + 21,
    count === 50 ? 24 : 50,
  ];
  const set = new Set<number>([count]);
  const results: string[] = [];
  for (let i = 0; i < offsets.length && results.length < 3; i++) {
    const val = offsets[(i + seed) % offsets.length];
    if (!set.has(val) && val > 0) {
      set.add(val);
      results.push(`${val} ${val === 1 ? 'chapter' : 'chapters'}`);
    }
  }
  let fallback = count + 9;
  while (results.length < 3) {
    if (!set.has(fallback)) {
      set.add(fallback);
      results.push(`${fallback} chapters`);
    }
    fallback += 4;
  }
  return results;
}

function buildCategoryOptions(book: BibleBook): string[] {
  const allCategories = Array.from(new Set(BIBLE_BOOKS.map((b) => b.category)));
  const distractors = allCategories.filter((c) => c !== book.category);
  const chosen: string[] = [];
  for (let i = 0; i < distractors.length && chosen.length < 3; i++) {
    chosen.push(distractors[(book.bookNumber + i * 2) % distractors.length]);
  }
  return rotateOptions([book.category, ...chosen], book.bookNumber + 3);
}

export function generateThirteenBookChallenges(
  book: BibleBook,
  featuredInitial: GameChallenge[] = []
): GameChallenge[] {
  const anchors = BOOK_VERSE_ANCHORS[book.bookId] ?? {
    openVerse: { c: 1, v: 1, t: `Opening of ${book.name}` },
    midVerse: { c: Math.min(2, book.chapterCount), v: 1, t: book.description },
    closeVerse: { c: book.chapterCount, v: 1, t: book.historicalBackground },
    lastChapVerses: 10,
  };

  const distinct = pickDistinctBooks(book, 6, 13);
  const d0 = distinct[0];
  const d1 = distinct[1];
  const d2 = distinct[2];
  const d3 = distinct[3] ?? d0;

  const openChapterLabel = `${book.name} 1:1`;
  const midChapter = Math.min(book.chapterCount, Math.max(1, anchors.midVerse.c));
  const closeChapter = Math.min(book.chapterCount, Math.max(1, anchors.closeVerse.c));

  const prevBook = book.bookNumber > 1 ? BIBLE_BOOKS[book.bookNumber - 2] : null;
  const nextBook = book.bookNumber < BIBLE_BOOKS.length ? BIBLE_BOOKS[book.bookNumber] : null;

  const primaryFigure = book.keyCharacters[0] || book.author;
  const secondaryTheme = book.mainThemes[1] || book.mainThemes[0];
  const chapterAnswer = `${book.chapterCount} ${book.chapterCount === 1 ? 'chapter' : 'chapters'}`;
  const canonRoleAnswer = `${book.testament === 'old' ? 'Old Testament' : 'New Testament'} · ${book.category}`;

  const rawPool: GameChallenge[] = [
    // 1. Opening Verse Recognition (grounded in WEB.json 1:1)
    {
      id: `${book.bookId}_c01`,
      stageTitle: `Stage 1 · Opening Words of ${book.name}`,
      challengeType: 'word',
      narrative: `Every book in Scripture opens with a distinct voice. Consider this opening verse: “${trimSnippet(anchors.openVerse.t, 135)}”`,
      prompt: `Which Bible book begins with that opening line in Chapter 1, Verse 1?`,
      options: rotateOptions([book.name, d0.name, d1.name, d2.name], book.bookNumber + 1),
      correctAnswer: book.name,
      explanation: `${openChapterLabel} opens: “${trimSnippet(anchors.openVerse.t, 130)}”`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 2. Historical Era
    {
      id: `${book.bookId}_c02`,
      stageTitle: `Stage 2 · Historical Era`,
      challengeType: 'order',
      narrative: book.historicalBackground,
      prompt: `Which historical timeframe belongs to the Book of ${book.name}?`,
      options: rotateOptions(
        [book.era, d0.era, d1.era, d2.era],
        book.bookNumber + 2
      ),
      correctAnswer: book.era,
      explanation: `${book.name} is placed in the era "${book.era}". Historical context: ${book.historicalBackground}`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 3. Literary Category & Canon Group
    {
      id: `${book.bookId}_c03`,
      stageTitle: `Stage 3 · Literary Genre & Division`,
      challengeType: 'quiz',
      narrative: `Bible books span Law, History, Poetry, Prophecy, Gospels, and Letters.`,
      prompt: `To which literary division of Scripture does ${book.name} belong?`,
      options: buildCategoryOptions(book),
      correctAnswer: book.category,
      explanation: `${book.name} is book #${book.bookNumber} of 66 and belongs to the ${book.category} section of the ${book.testament === 'old' ? 'Old' : 'New'} Testament.`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 4. Testament & Canon Position
    {
      id: `${book.bookId}_c04`,
      stageTitle: `Stage 4 · Testament Placement`,
      challengeType: 'match',
      narrative: `${book.name} is Book ${book.bookNumber} of the 66-book Bible.`,
      prompt: `Which testament and section accurately describe ${book.name}?`,
      options: rotateOptions(
        [
          canonRoleAnswer,
          `${book.testament === 'old' ? 'New Testament' : 'Old Testament'} · ${book.category}`,
          `${book.testament === 'old' ? 'New Testament' : 'Old Testament'} · ${d0.category}`,
          `${book.testament === 'old' ? 'Old Testament' : 'New Testament'} · ${d1.category}`,
        ],
        book.bookNumber + 4
      ),
      correctAnswer: canonRoleAnswer,
      explanation: `${book.name} stands in the ${canonRoleAnswer} (${book.chapterCount} ${book.chapterCount === 1 ? 'chapter' : 'chapters'}).`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 5. Traditional Authorship
    {
      id: `${book.bookId}_c05`,
      stageTitle: `Stage 5 · Authorship & Voice`,
      challengeType: 'quiz',
      narrative: `${book.name} emerged within: ${book.historicalBackground}`,
      prompt: `Who is traditionally recognized as the human author or compiler of ${book.name}?`,
      options: rotateOptions(
        [book.author, ...buildAuthorDistractors(book)],
        book.bookNumber + 5
      ),
      correctAnswer: book.author,
      explanation: `${book.name} is attributed to ${book.author} (${book.era}).`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 6. Chapter Count Scope
    {
      id: `${book.bookId}_c06`,
      stageTitle: `Stage 6 · Structural Scope`,
      challengeType: 'quiz',
      narrative: `Each biblical book varies in length—from single-chapter letters to 150 psalms.`,
      prompt: `How many chapters make up the complete Book of ${book.name}?`,
      options: rotateOptions(
        [chapterAnswer, ...buildChapterDistractors(book.chapterCount, book.bookNumber)],
        book.bookNumber + 6
      ),
      correctAnswer: chapterAnswer,
      explanation: `${book.name} consists of exactly ${chapterAnswer}.`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: book.chapterCount,
        verseStart: 1,
        label: `${book.name} ${book.chapterCount}:1`,
      },
    },
    // 7. Primary Theme Focus
    {
      id: `${book.bookId}_c07`,
      stageTitle: `Stage 7 · Core Theological Theme`,
      challengeType: 'decision',
      narrative: book.description,
      prompt: `Which of these is one of the central themes developed in ${book.name}?`,
      options: rotateOptions(
        [
          book.mainThemes[0],
          ...distinct
            .slice(0, 3)
            .map((x) => x.mainThemes[0])
            .filter((t) => t.toLowerCase() !== book.mainThemes[0].toLowerCase()),
        ],
        book.bookNumber + 7
      ),
      correctAnswer: book.mainThemes[0],
      explanation: `Core themes of ${book.name} include ${book.mainThemes.join(', ')}.`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: midChapter,
        verseStart: anchors.midVerse.v,
        label: `${book.name} ${midChapter}:${anchors.midVerse.v}`,
      },
    },
    // 8. Secondary Theme & Application
    {
      id: `${book.bookId}_c08`,
      stageTitle: `Stage 8 · Applied Message`,
      challengeType: 'decision',
      narrative: `As you read ${book.name} thoughtfully, recurring lessons shape daily character and perspective.`,
      prompt: `Alongside "${book.mainThemes[0]}", which emphasis also stands out across ${book.name}?`,
      options: rotateOptions(
        [
          secondaryTheme,
          d0.mainThemes[0],
          d1.mainThemes[1] || d1.mainThemes[0],
          d2.mainThemes[0],
        ],
        book.bookNumber + 8
      ),
      correctAnswer: secondaryTheme,
      explanation: `${book.name} weaves together ${book.mainThemes.join(', ')}.`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: midChapter,
        verseStart: 1,
        label: `${book.name} ${midChapter}:1`,
      },
    },
    // 9. Key Character Identification
    {
      id: `${book.bookId}_c09`,
      stageTitle: `Stage 9 · Key Biblical Figure`,
      challengeType: 'match',
      narrative: `${book.name} records pivotal moments for real people and communities in salvation history.`,
      prompt: `Which figure plays a prominent role directly inside the Book of ${book.name}?`,
      options: rotateOptions(
        [
          primaryFigure,
          ...distinct
            .map((x) => x.keyCharacters[0] || x.author)
            .filter(
              (c) =>
                !book.keyCharacters.some(
                  (kc) => kc.toLowerCase() === c.toLowerCase()
                )
            )
            .slice(0, 3),
        ],
        book.bookNumber + 9
      ),
      correctAnswer: primaryFigure,
      explanation: `Notable figures in ${book.name} include ${book.keyCharacters.join(', ')}.`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 10. Verified Passage Recognition (midpoint verse from WEB.json)
    {
      id: `${book.bookId}_c10`,
      stageTitle: `Stage 10 · Passage Identification`,
      challengeType: 'word',
      narrative: `Consider this passage from the heart of the book: “${trimSnippet(anchors.midVerse.t, 145)}”`,
      prompt: `In which book and chapter does that verse appear?`,
      options: rotateOptions(
        [
          `${book.name} ${midChapter}`,
          `${d0.name} ${Math.min(d0.chapterCount, 3)}`,
          `${d1.name} ${Math.min(d1.chapterCount, 5)}`,
          `${d2.name} ${Math.min(d2.chapterCount, 2)}`,
        ],
        book.bookNumber + 10
      ),
      correctAnswer: `${book.name} ${midChapter}`,
      explanation: `This excerpt comes directly from ${book.name} ${midChapter}:${anchors.midVerse.v}.`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: midChapter,
        verseStart: anchors.midVerse.v,
        label: `${book.name} ${midChapter}:${anchors.midVerse.v}`,
      },
    },
    // 11. Book Summary Accuracy
    {
      id: `${book.bookId}_c11`,
      stageTitle: `Stage 11 · Book Overview`,
      challengeType: 'quiz',
      narrative: `Understanding each book’s big-picture sweep keeps individual verses in context.`,
      prompt: `Which summary accurately captures the overall message of ${book.name}?`,
      options: rotateOptions(
        [book.description, d0.description, d1.description, d3.description],
        book.bookNumber + 11
      ),
      correctAnswer: book.description,
      explanation: `${book.name}: ${book.description}`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: 1,
        verseStart: 1,
        label: openChapterLabel,
      },
    },
    // 12. Canonical Sequence / Order
    {
      id: `${book.bookId}_c12`,
      stageTitle: `Stage 12 · Canonical Order`,
      challengeType: 'order',
      narrative: `${book.name} is Book #${book.bookNumber} out of 66 in the standard biblical library.`,
      prompt: nextBook
        ? `Which Bible book immediately follows ${book.name} in canonical order?`
        : `Which Bible book immediately precedes ${book.name} in canonical order?`,
      options: rotateOptions(
        nextBook
          ? [nextBook.name, d0.name, d1.name, d2.name]
          : [prevBook!.name, d0.name, d1.name, d2.name],
        book.bookNumber + 12
      ),
      correctAnswer: nextBook ? nextBook.name : prevBook!.name,
      explanation: nextBook
        ? `Book #${book.bookNumber} (${book.name}) is immediately followed by Book #${nextBook.bookNumber} (${nextBook.name}).`
        : `${book.name} (#66) closes the New Testament immediately after Jude (#65).`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: closeChapter,
        verseStart: 1,
        label: `${book.name} ${closeChapter}:1`,
      },
    },
    // 13. Closing Chapter & Final Horizon
    {
      id: `${book.bookId}_c13`,
      stageTitle: `Stage 13 · Closing Horizon of ${book.name}`,
      challengeType: 'quiz',
      narrative: `Closing verse (${book.name} ${closeChapter}:${anchors.closeVerse.v}): “${trimSnippet(anchors.closeVerse.t, 130)}”`,
      prompt: `As ${book.name} concludes in Chapter ${book.chapterCount}, what historical context anchors this book?`,
      options: rotateOptions(
        [
          book.historicalBackground,
          d0.historicalBackground,
          d1.historicalBackground,
          d2.historicalBackground,
        ],
        book.bookNumber + 13
      ),
      correctAnswer: book.historicalBackground,
      explanation: `${book.name} ends at Chapter ${book.chapterCount} (${anchors.lastChapVerses} verses), set within: ${book.historicalBackground}`,
      scriptureRef: {
        bookId: book.bookId,
        bookName: book.name,
        chapter: closeChapter,
        verseStart: anchors.closeVerse.v,
        label: `${book.name} ${closeChapter}:${anchors.closeVerse.v}`,
      },
    },
  ];

  // Ensure every book always has strictly 4 unique options per generated question
  const normalizedPool = rawPool.map((ch) => {
    let opts = Array.from(new Set(ch.options.map((o) => o.trim()).filter(Boolean)));
    const extraFallbacks = ['Obadiah', 'Malachi', 'Hebrews', 'Philemon', 'Titus', 'Nehemiah', 'Habakkuk'];
    for (const fb of extraFallbacks) {
      if (opts.length >= 4) break;
      if (!opts.some((o) => o.toLowerCase() === fb.toLowerCase())) {
        opts.push(fb);
      }
    }
    opts = opts.slice(0, 4);
    if (!opts.includes(String(ch.correctAnswer))) {
      opts[0] = String(ch.correctAnswer);
    }
    return {
      ...ch,
      options: opts,
    };
  });

  if (featuredInitial.length === 0) {
    return normalizedPool;
  }

  // Merge featured flagship challenges first and fill up to exactly 13 non-overlapping stages
  const seenPrompts = new Set(featuredInitial.map((c) => c.prompt.toLowerCase().trim()));
  const combined: GameChallenge[] = [...featuredInitial];
  for (const candidate of normalizedPool) {
    if (combined.length >= 13) break;
    if (!seenPrompts.has(candidate.prompt.toLowerCase().trim())) {
      seenPrompts.add(candidate.prompt.toLowerCase().trim());
      combined.push({
        ...candidate,
        stageTitle: `Stage ${combined.length + 1} · ${candidate.stageTitle.replace(/^Stage \d+ · /, '')}`,
      });
    }
  }
  return combined.slice(0, 13);
}
