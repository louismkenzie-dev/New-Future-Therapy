import Image from "next/image";

/* Two slow rows of lesson title cards drifting in opposite directions: a
   sense of how much is inside without showing any of it. The cards are the
   lesson thumbnails Laura and Esther chose. Purely decorative, so hidden
   from screen readers; the motion is CSS (.nf-marquee in globals.css) and
   stops with reduced motion. */

export interface MarqueeCard {
  src: string;
  title: string;
}

function Row({ cards, reverse = false }: { cards: MarqueeCard[]; reverse?: boolean }) {
  return (
    <div className="flex overflow-hidden">
      <div className={`nf-marquee flex shrink-0 gap-6 pr-6 ${reverse ? "nf-marquee-reverse" : ""}`}>
        {[...cards, ...cards].map((card, i) => (
          <div
            key={`${card.src}-${i}`}
            className="relative shrink-0 w-64 sm:w-80 aspect-video rounded-2xl overflow-hidden border border-sage-light/30 shadow-sm"
          >
            <Image src={card.src} alt="" fill sizes="320px" className="object-cover" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LessonMarquee({ cards }: { cards: MarqueeCard[] }) {
  if (cards.length < 4) return null;
  const half = Math.ceil(cards.length / 2);
  return (
    <div className="space-y-6 nf-marquee-mask" aria-hidden="true">
      <Row cards={cards.slice(0, half)} />
      <Row cards={cards.slice(half)} reverse />
    </div>
  );
}
