"use client";
import { useEffect, useState } from "react";

/** Share a link: native share sheet on phones, plus WhatsApp, Facebook and copy-link buttons. */
export default function ShareButtons({ text, path, label = "Spune-le și altora" }: { text: string; path: string; label?: string }) {
  const [url, setUrl] = useState(path);
  const [canNative, setCanNative] = useState(false);
  const [copied, setCopied] = useState(false);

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
        <button type="button" className="share-btn" onClick={copy}>
          {copied ? "✓ Copiat" : "🔗 Copiază"}
        </button>
      </div>
    </div>
  );
}
