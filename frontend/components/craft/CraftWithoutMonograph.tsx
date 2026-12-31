import { FieldVoicesPart } from "@/components/craft/FieldVoicesPart";
import { FactGrid } from "@/components/editorial/FactGrid";
import { Masthead } from "@/components/editorial/Masthead";
import { StateMap } from "@/components/map/state-map/StateMap";
import { TypographicPlate } from "@/components/editorial/TypographicPlate";
import { EmptyState } from "@/components/EmptyState";
import { buttonLook } from "@/components/ui/button";
import { SiteLink } from "@/components/ui/SiteLink";
import { RECORD_HEADING, RECORD_KICKER, REGISTER_DESCRIPTION_CREDIT, START_BODY, type CraftRecordView } from "@/lib/craftRecord";
import type { FieldVoicesFirst } from "@/lib/fieldVoicesView";

export function CraftWithoutMonograph({ record, voices = null }: { record: CraftRecordView; voices?: FieldVoicesFirst | null }) {
  const plate = <TypographicPlate material={record.material} englishName={record.name} nativeName={record.nativeName} size="small" decorative />;
  const provenance = record.provenance.map((part) => <span key={part}>{part}</span>);
  return (
    <article lang="en" data-testid="craft-without-monograph">
      <div className="kv-unc-head">
        <Masthead
          material={record.material}
          plateKicker={record.plateKicker}
          label={{ kicker: RECORD_KICKER, family: record.family, name: record.name, nativeName: record.nativeName, gi: record.gi, place: record.place, provenance }}
        />
      </div>
      <div className="kv-unc-body">
        {record.facts.length || record.description ? (
          <section className="kv-unc-facts" aria-labelledby="craft-record-h">
            <h2 id="craft-record-h" className="kicker">
              {RECORD_HEADING}
            </h2>
            {record.facts.length ? <FactGrid facts={record.facts} /> : null}
            {record.description ? (
              <figure className="mt-6 grid gap-2" data-testid="craft-register-description">
                <blockquote className="font-reading text-body text-ink-1">{record.description}</blockquote>
                <figcaption className="font-ui text-label text-ink-3">{REGISTER_DESCRIPTION_CREDIT}</figcaption>
              </figure>
            ) : null}
            <StateMap craft={record.name} states={record.states} />
          </section>
        ) : null}
        <FieldVoicesPart first={voices} />
        <section className="kv-unc-start">
          <EmptyState
            plate={plate}
            title={record.start}
            body={START_BODY}
            actions={record.questions.map((question) => (
              <SiteLink key={question.href} href={question.href} {...buttonLook({ variant: "quiet", size: "sm" })}>
                {question.question}
              </SiteLink>
            ))}
          />
        </section>
      </div>
    </article>
  );
}
