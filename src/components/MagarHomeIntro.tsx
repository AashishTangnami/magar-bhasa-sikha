import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { SCENES } from '../data/scenes';
import { SCENE_POSTERS } from '../constants/scenePosters';
import { courtyardWord } from '../data/courtyard';
import { DIALECTS } from '../data/dialectData';
import { JOURNEY_CHAPTERS } from '../data/journeyData';
import { MagarHomeIntroProps } from '../types/home';
import { computeChapterStates, currentChapterIndex } from '../utils/journey';
import { isKnown } from '../utils/recall';
import { MAGHE_SCENE_ID, currentSceneIndex, isMagheSeason } from '../utils/scene-engine';
import { shortDialectName } from './AppShell';
import { Courtyard } from './Courtyard';

const RECENT_WORDS = 8;

export const MagarHomeIntro: React.FC<MagarHomeIntroProps> = ({
  onSelectTab,
  userStats,
  onSelectDialect,
  recall,
  onMeetWord,
  onAnswerWord,
  onOpenScene,
}) => {
  const language = userStats.activeDialect;
  const scene = SCENES[currentSceneIndex(userStats.completedSceneIds)];
  const festival =
    isMagheSeason(new Date()) && scene.id !== MAGHE_SCENE_ID && !userStats.completedSceneIds.includes(MAGHE_SCENE_ID);
  const chapterIndex = useMemo(() => currentChapterIndex(computeChapterStates(userStats)), [userStats]);
  const chapter = chapterIndex < 0 ? undefined : JOURNEY_CHAPTERS[chapterIndex];

  const carried = useMemo(
    () => recall.keys.map((key) => courtyardWord(key)).filter((w) => w !== undefined && w.language === language),
    [recall, language]
  ) as NonNullable<ReturnType<typeof courtyardWord>>[];
  const known = carried.filter((w) => isKnown(recall, w.key)).length;

  return (
    <div id="magar-home-intro">
      <Courtyard
        language={language}
        languageChosen={userStats.dialectChosen}
        onChooseLanguage={onSelectDialect}
        recall={recall}
        onMeetWord={onMeetWord}
        onAnswerWord={onAnswerWord}
        onOpenScenes={() => onSelectTab('scenes')}
      />
      <div className="dhaka" aria-hidden="true" />

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-12 space-y-14">
        <section aria-labelledby="todays-scene" className="reveal">
          <h2 className="font-heading font-semibold text-2xl text-ink">
            Today’s scene <span className="text-lg font-normal word-deva">आजको दृश्य</span>
          </h2>
          <button
            type="button"
            onClick={() => onOpenScene(scene.id)}
            className="group mt-4 w-full text-left rounded-[1.75rem] border border-line bg-surface-1 shadow-card overflow-hidden"
          >
            <img
              src={SCENE_POSTERS[scene.id]}
              alt=""
              width={960}
              height={540}
              loading="lazy"
              className="block w-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition-transform duration-500"
            />
            <span className="relative block bg-surface-1 p-5">
              <span id="todays-scene" className="block font-heading font-semibold text-2xl text-ink">
                {scene.title} <span className="text-lg font-normal word-deva">{scene.titleNepali}</span>
              </span>
              <span className="block mt-1.5 text-sm text-ink-muted leading-relaxed">
                {scene.setting}. Find six things, talk with the people there, and practise the words.
              </span>
              <span className="mt-4 inline-flex min-h-11 items-center gap-2 px-5 rounded-full bg-accent text-on-accent font-semibold group-hover:bg-accent-strong transition-colors">
                {userStats.completedSceneIds.includes(scene.id) ? 'Walk it again' : 'Go there'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </span>
          </button>
          {festival && (
            <button
              type="button"
              onClick={() => onOpenScene(MAGHE_SCENE_ID)}
              className="mt-3 w-full min-h-16 flex items-center gap-4 rounded-2xl border border-line bg-surface-1 p-2 pr-4 text-left hover:border-line-strong transition-colors"
            >
              <img src={SCENE_POSTERS[MAGHE_SCENE_ID]} alt="" width={96} height={64} loading="lazy" className="w-24 h-16 rounded-xl object-cover shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-ink">Maghe Sankranti is in mid-January</span>
                <span className="block text-sm text-ink-muted">The festival scene is open to everyone this season.</span>
              </span>
              <ArrowRight className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
            </button>
          )}
        </section>

        <section aria-labelledby="words-carried" className="reveal">
          <h2 id="words-carried" className="font-heading font-semibold text-2xl text-ink">
            Words you carry
          </h2>
          {carried.length === 0 ? (
            <p className="mt-2 text-base text-ink-muted">
              None yet. Tap something in the courtyard and its name comes with you.
            </p>
          ) : (
            <>
              <p className="mt-2 text-base text-ink-muted">
                You have met {carried.length} {shortDialectName(DIALECTS[language].name)} {carried.length === 1 ? 'word' : 'words'}
                {known > 0 ? ` and remember ${known} of them without help.` : '. Remember one on two different days and it is yours.'}
              </p>
              <ul className="mt-4 border-t border-line">
                {carried.slice(-RECENT_WORDS).reverse().map((w) => (
                  <li key={w.key} className="flex items-baseline gap-3 border-b border-line py-3">
                    <span className="font-semibold text-lg word-primary">{w.roman}</span>
                    <span className="word-deva">{w.deva}</span>
                    <span className="ml-auto text-right font-akkha text-xl word-akkha" lang="mrr">
                      {w.akkha}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            onClick={() => onSelectTab(language === 'dhut' ? 'words' : 'dialects')}
            className="mt-4 min-h-11 inline-flex items-center gap-2 px-4 rounded-full border border-line-strong text-sm font-semibold text-ink hover:bg-ink/5 transition-colors"
          >
            {language === 'dhut' ? 'Open the word library' : 'Compare the three languages'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        <section aria-labelledby="roots-teaser" className="reveal -mx-4 sm:mx-0 px-5 sm:px-7 py-7 sm:rounded-[1.75rem] bg-parchment">
          <h2 id="roots-teaser" className="font-heading font-semibold text-2xl text-ink">
            The Roots Path <span className="text-lg font-normal word-deva">जराको बाटो</span>
          </h2>
          <p className="mt-2 font-story text-lg text-ink">
            {chapter ? `${chapter.numeral}. ${chapter.title}` : 'You have walked the whole path. Jhorle, and thank you.'}
          </p>
          {chapter && <p className="mt-1 text-sm text-ink-muted">{chapter.hook}</p>}
          <button
            type="button"
            onClick={() => onSelectTab('path')}
            className="mt-4 min-h-11 inline-flex items-center gap-2 px-4 rounded-full border border-line-strong text-sm font-semibold text-ink hover:bg-ink/5 transition-colors"
          >
            {chapter ? 'Read this chapter' : 'Walk it again'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        <section aria-label="About these words and pictures" className="border-t border-line pt-6 text-sm text-ink-muted leading-relaxed">
          <p>
            The words come from published lists and still need checking by native speakers, most of all in Kham and Kaike. The houses and clothes are drawn from general references, not from one village. If something is wrong, trust your family first.
          </p>
          <button
            type="button"
            onClick={() => onSelectTab('references')}
            className="mt-1 min-h-11 font-semibold text-ink underline underline-offset-4 decoration-line-strong hover:decoration-ink"
          >
            See the sources
          </button>
          <p className="mt-1">Your progress is saved on this device only.</p>
        </section>
      </div>
    </div>
  );
};
