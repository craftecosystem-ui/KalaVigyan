"use client";

import { useMemo } from "react";

import { CitedReading, ListedSources } from "@/components/answer/CitedReading";
import { CitationChips } from "@/components/answer/CitationContext";
import { ExplainerSentence } from "@/components/answer/ExplainerSentence";
import { ChangeCover } from "@/components/science/ChangeCover";
import { SiteLink } from "@/components/ui/SiteLink";
import { TextLink } from "@/components/ui/TextLink";
import { craftHref } from "@/lib/atlasCollection";
import { listedSourceNumbers } from "@/lib/citations";
import { coverCitations, coverSummary, laneCaption } from "@/lib/scienceChange";
import { groupedIdeas } from "@/lib/scienceGroups";
import { ideasByCraft, joinedSources, scienceHref, type CraftIdeas, type IdeaCard } from "@/lib/scienceView";

function Card({ card, priority }: { card: IdeaCard; priority: boolean }) {
  const { lane } = card;
  return (
    <li className="kv-idea-card grid min-w-0 content-start gap-2" data-testid="science-idea">
      <SiteLink href={scienceHref(card.slug)} tabIndex={-1} aria-hidden className="block min-w-0">
        <ChangeCover lane={lane} priority={priority} />
      </SiteLink>
      <p className="font-ui text-caption leading-5 text-ink-3">
        {coverSummary(lane)}
        <CitationChips citations={coverCitations(lane)} /> {laneCaption(lane)}
      </p>
      <h3 className="font-reading text-h3 text-ink-1">
        <SiteLink href={scienceHref(card.slug)} className="hover:text-indigo hover:underline hover:underline-offset-3">
          {card.title}
        </SiteLink>
      </h3>
      <p className="font-reading text-body text-ink-2 italic">{card.question}</p>
      <p className="font-reading text-body-sm text-ink-1">
        <ExplainerSentence sentence={card.lede} />
      </p>
      <p className="font-ui text-label font-normal text-ink-3">
        {card.crafts.length} crafts: {card.crafts.map((craft) => craft.name).join(" · ")}
      </p>
    </li>
  );
}

function ByCraft({ crafts }: { crafts: readonly CraftIdeas[] }) {
  return (
    <section id="by-craft" aria-labelledby="by-craft-h" className="grid min-w-0 scroll-mt-6 gap-4 border-t border-ink-1 pt-4" data-testid="science-by-craft">
      <h2 id="by-craft-h" className="font-headline text-h2 text-ink-1">
        Start from a craft
      </h2>
      <p className="max-w-measure font-reading text-body text-ink-1">Every craft on these pages, with the ideas it shows. Two crafts that share an idea can be set side by side on its page.</p>
      <dl className="grid min-w-0 gap-x-8 md:grid-cols-2">
        {crafts.map((craft) => (
          <div key={craft.slug} className="grid min-w-0 content-start gap-1 border-t border-rule py-3">
            <dt className="font-reading text-body text-ink-1">
              <TextLink href={craftHref(craft)} standalone>
                {craft.name}
              </TextLink>
            </dt>
            <dd className="m-0 flex flex-wrap gap-x-4 gap-y-1 font-ui text-ui text-ink-2">
              {craft.ideas.map((idea) => (
                <TextLink key={idea.slug} href={scienceHref(idea.slug)}>
                  {idea.title}
                </TextLink>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ScienceIndex({ cards }: { cards: readonly IdeaCard[] }) {
  const sources = useMemo(() => joinedSources(...cards.map((card) => card.sources)), [cards]);
  const numbers = useMemo(() => listedSourceNumbers(sources), [sources]);
  const groups = groupedIdeas(cards);
  return (
    <div className="grid min-w-0 gap-8 pb-section">
      <header className="grid gap-3 pt-6">
        <p className="kicker">Across crafts</p>
        <h1 className="font-headline text-h1 text-ink-1">Science across crafts</h1>
        <p className="max-w-[52ch] font-reading text-lede text-ink-2">Pick an idea and see it at work in several crafts, each statement cited to its source.</p>
        <nav aria-label="Groups of ideas" className="flex flex-wrap gap-x-6 gap-y-2 font-ui text-ui">
          {groups.map((group) => (
            <TextLink key={group.key} href={`#${group.key}`} standalone>
              {group.title}
            </TextLink>
          ))}
          <TextLink href="#by-craft" standalone>
            Start from a craft
          </TextLink>
        </nav>
      </header>
      <CitedReading sources={sources} numbers={numbers}>
        {groups.map((group, at) => (
          <section key={group.key} id={group.key} aria-labelledby={`${group.key}-h`} className="grid min-w-0 scroll-mt-6 gap-6 border-t border-ink-1 pt-4">
            <div className="grid gap-2">
              <h2 id={`${group.key}-h`} className="font-headline text-h2 text-ink-1">
                {group.title}
              </h2>
              <p className="max-w-measure font-reading text-body text-ink-1">{group.says}</p>
            </div>
            <ul className={`grid min-w-0 gap-x-6 gap-y-10 md:grid-cols-2 ${group.cards.length % 2 === 0 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
              {group.cards.map((card, index) => (
                <Card key={card.slug} card={card} priority={at === 0 && index === 0} />
              ))}
            </ul>
          </section>
        ))}
        <ByCraft crafts={ideasByCraft(cards)} />
        <ListedSources sources={sources} idPrefix="science-source" />
      </CitedReading>
    </div>
  );
}
