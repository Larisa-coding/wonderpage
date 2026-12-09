import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { giftDataSchema } from "../../shared/gift";
import { formatDay } from "../../shared/text";
import { Seo } from "../components/seo";
import { Container } from "../components/ui";
import { GiftExperience } from "../engines/experience";

type View =
  | { state: "loading" }
  | { state: "ready"; expiresAt: string | null; data: ReturnType<typeof giftDataSchema.parse> }
  | { state: "closed"; message: string };

export default function GiftPage() {
  const { publicId = "" } = useParams();
  const [view, setView] = useState<View>({ state: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    setView({ state: "loading" });
    fetch(`/api/p/${publicId}`, { signal: controller.signal })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message = body && typeof body === "object" && "message" in body && typeof body.message === "string" ? body.message : "Такой страницы нет.";
          setView({ state: "closed", message });
          return;
        }
        const page = body && typeof body === "object" && "page" in body ? (body.page as { expiresAt?: string | null; data?: unknown }) : null;
        const parsed = giftDataSchema.safeParse(page?.data);
        if (!parsed.success) {
          setView({ state: "closed", message: "Страница не открылась." });
          return;
        }
        setView({ state: "ready", expiresAt: page?.expiresAt ?? null, data: parsed.data });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setView({ state: "closed", message: "Страница сейчас не открывается. Это не значит, что её нет." });
      });
    return () => controller.abort();
  }, [publicId]);

  return (
    <div className="min-h-screen px-4 py-8">
      <Seo />
      <p className="text-center">
        <Link to="/" className="display text-2xl text-gold">
          WonderPage
        </Link>
      </p>
      {view.state === "loading" ? <p className="mt-16 text-center text-ice">Открываем подарок…</p> : null}
      {view.state === "closed" ? (
        <Container className="py-16 text-center">
          <h1 className="display text-5xl">{view.message}</h1>
          <p className="mt-4 text-ice">Если ссылку прислали вам, напишите тому, кто её отправил.</p>
        </Container>
      ) : null}
      {view.state === "ready" ? (
        <Container className="py-8">
          <GiftExperience data={view.data} mediaBase={`/api/p/${publicId}/media`} storageKey={publicId} />
          {view.expiresAt ? <p className="mt-10 text-center text-sm text-ice/70">Страница открыта до {formatDay(view.expiresAt)}.</p> : null}
        </Container>
      ) : null}
    </div>
  );
}
