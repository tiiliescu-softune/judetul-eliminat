"use client";
import { useEffect, useState } from "react";

/** Share a link: native share sheet on phones, plus WhatsApp, Facebook and copy-link buttons. */
/**
 * Instagram has no web share link, so the Instagram button makes a Story image instead:
 * on phones it opens the share sheet with the image (pick Instagram → Story); elsewhere it
 * downloads the image. The link is copied too, for Instagram's link sticker.
 */
function storyPathFor(path: string) {
  return path === "/" ? "/story-image" : `${path.replace(/\/$/, "")}/story-image`;
}

export default function ShareButtons({ text, path, label = "Spune-le și altora" }: { text: string; path: string; label?: string }) {
  const [url, setUrl] = useState(path);
  const [canNative, setCanNative] = useState(false);
  const [copied, setCopied] = useState(false);
  const [igBusy, setIgBusy] = useState(false);
  const [igNote, setIgNote] = useState<string | null>(null);

  useEffect(() => {
    setUrl(new URL(path, window.location.origin).toString());
    setCanNative(typeof navigator.share === "function");
  }, [path]);

  const message = `${text} ${url}`;

  async function native() {
    try {
      await navigator.share({ text, url });
    } catch {}
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copiază linkul:", message);
    }
  }

  async function instagram() {
    setIgBusy(true);
    setIgNote(null);
    try {
      try {
        await navigator.clipboard.writeText(url); // for the link sticker
      } catch {}
      const res = await fetch(storyPathFor(path));
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], "ultimul-judet-story.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          setIgNote("Alege Instagram → Story. Linkul e copiat: adaugă-l cu sticker-ul „Link”.");
        } catch {
          /* closed the share sheet */
        }
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "ultimul-judet-story.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
        setIgNote("Imaginea s-a descărcat: pune-o în Story din telefon. Linkul e copiat, adaugă-l cu sticker-ul „Link”.");
      }
    } catch {
      setIgNote("Nu am putut pregăti imaginea. Încearcă din nou.");
    } finally {
      setIgBusy(false);
    }
  }

  return (
    <div className="share">
      <span className="share-label">{label}</span>
      <div className="share-btns">
        {canNative && (
          <button type="button" className="share-btn share-native" onClick={native}>
            📤 Distribuie
          </button>
        )}
        <a className="share-btn share-wa" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
        <a
          className="share-btn share-fb"
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Facebook
        </a>
        <button type="button" className="share-btn share-ig" onClick={instagram} disabled={igBusy}>
          {igBusy ? "Se pregătește…" : "Instagram"}
        </button>
        <button type="button" className="share-btn" onClick={copy}>
          {copied ? "✓ Copiat" : "🔗 Copiază"}
        </button>
      </div>
      {igNote && <p className="share-note" role="status">{igNote}</p>}
    </div>
  );
}
