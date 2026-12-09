import { Container } from "../components/ui";
import { GiftExperience } from "../engines/experience";
import { demoGifts } from "../../shared/demos";
import { Button } from "../components/ui";

const demos = {
  letter: { data: demoGifts.letter, productId: "pismo-ded-moroz" },
  romantic: { data: demoGifts.romantic, productId: "novogodnee-priklyuchenie" },
  family: { data: demoGifts.family, productId: "novogodnee-priklyuchenie" },
  friends: { data: demoGifts.friends, productId: "novogodnee-priklyuchenie" },
  advent: { data: demoGifts.advent, productId: "bolshoe-priklyuchenie" },
  quest: { data: demoGifts.quest, productId: "personalnyj-kvest" },
  quiz: { data: demoGifts.quiz, productId: "kviz-20" },
  "year-review": { data: demoGifts.year, productId: "itogi-goda" },
  "secret-santa": { data: demoGifts.santa, productId: "kviz-20" },
  marathon: { data: demoGifts.marathon, productId: "kviz-20" },
} as const;

export default function PlayPage({ slug }: { slug: string }) {
  const demo = demos[slug as keyof typeof demos];
  if (!demo) {
    return (
      <Container className="py-16">
        <h1 className="display text-5xl">Такого примера нет</h1>
        <Button to="/demos" className="mt-6">К примерам</Button>
      </Container>
    );
  }
  return (
    <div className="py-10">
      <Container>
        <p className="rounded-full border border-white/15 px-4 py-2 text-sm text-ice">Пример с вымышленными именами. Пример оформления.</p>
      </Container>
      <Container className="mt-8">
        <GiftExperience data={demo.data} storageKey={`demo-${slug}`} />
      </Container>
      <Container className="mt-10 pb-8">
        <Button to={`/order?product=${demo.productId}`} variant="quiet">
          Хочу такой подарок
        </Button>
      </Container>
    </div>
  );
}
