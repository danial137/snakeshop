"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Upload, ArrowRight, Check, ImagePlus } from "lucide-react";
import {
  models,
  colors,
  price,
  money,
  type Design,
  type CartItem,
} from "@/lib/catalog";
import { words, errorText, api, type Lang } from "@/lib/shop-text";
import CasePreview from "./CasePreview";
const initial: Design = {
  imageId: "",
  model: "iPhone 16",
  color: "sage",
  material: "silicone",
  finish: "matte",
  zoom: 1,
  x: 50,
  y: 50,
  quantity: 1,
};
export default function Studio({
  locale,
  item,
}: {
  locale: Lang;
  item?: CartItem;
}) {
  const t = words[locale];
  const [d, setD] = useState<Design>(item ?? initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [added, setAdded] = useState(false),
    [consent, setConsent] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const editId = item?.id;
  function change<K extends keyof Design>(key: K, value: Design[K]) {
    setD((old) => ({ ...old, [key]: value }));
    setAdded(false);
  }
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    setAdded(false);
    if (file.size > 4 * 1024 * 1024) {
      setError(errorText("image_size", locale));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/shop/images", {
        method: "POST",
        body: file,
        headers: { "Content-Type": file.type },
      });
      const r = await response.json();
      if (!response.ok) throw new Error(r.error);
      setD((old) => ({ ...old, imageId: r.id, zoom: 1, x: 50, y: 50 }));
    } catch (e) {
      setError(errorText((e as Error).message, locale));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      await api(
        "cart" + (editId ? "/" + editId : ""),
        editId ? "PATCH" : "POST",
        d,
      );
      setAdded(true);
    } catch (e) {
      setError(errorText((e as Error).message, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="shop-wrap">
      <div className="eyebrow">SNAKESHOP / CUSTOM STUDIO</div>
      <h1 className="shop-title">{t.studio}</h1>
      <p className="shop-subtitle">{t.studioSub}</p>
      <div className="studio-steps">
        <span className="active">01 · {t.step1}</span>
        <span className={d.imageId ? "active" : ""}>02 · {t.step2}</span>
        <span className={added ? "active" : ""}>03 · {t.step3}</span>
      </div>
      <div className="studio-grid">
        <section
          className="preview-stage"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!busy) upload(e.dataTransfer.files[0]);
          }}
        >
          <span className="preview-label">{t.preview}</span>
          {d.imageId ? (
            <CasePreview design={d} />
          ) : (
            <button
              className="upload-zone"
              onClick={() => input.current?.click()}
              disabled={busy}
            >
              <ImagePlus size={48} />
              <strong>{busy ? t.uploading : t.upload}</strong>
              <span>{t.uploadHint}</span>
            </button>
          )}
          <div className="preview-caption">
            {d.imageId ? d.model : "YOUR PHOTO. YOUR CASE."}
          </div>
          <p className="preview-disclaimer">{t.previewNote}</p>
        </section>
        <section className="studio-controls">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label={t.upload}
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <button
            className="secondary-btn w-full"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Upload size={17} />
            {d.imageId ? t.replace : t.upload}
          </button>
          <label className="field">
            {t.model}
            <select
              value={d.model}
              onChange={(e) =>
                change("model", e.target.value as Design["model"])
              }
            >
              {models.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>{t.color}</legend>
            <div className="swatches">
              {Object.entries(colors).map(([k, v]) => (
                <button
                  key={k}
                  title={k}
                  aria-label={k}
                  aria-pressed={d.color === k}
                  onClick={() => change("color", k as Design["color"])}
                  style={{ background: v }}
                >
                  {d.color === k && (
                    <Check
                      size={18}
                      color={
                        k === "black" || k === "navy" ? "white" : "#152c20"
                      }
                    />
                  )}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t.material}</legend>
            <div className="option-grid">
              {(["silicone", "tough"] as const).map((m) => (
                <button
                  key={m}
                  className={"option " + (d.material === m ? "selected" : "")}
                  aria-pressed={d.material === m}
                  onClick={() => change("material", m)}
                >
                  {t[m]}
                  <small>{money(price({ ...d, material: m }), locale)}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{t.finish}</legend>
            <div className="option-grid">
              {(["matte", "gloss"] as const).map((f) => (
                <button
                  key={f}
                  className={"option " + (d.finish === f ? "selected" : "")}
                  aria-pressed={d.finish === f}
                  onClick={() => change("finish", f)}
                >
                  {t[f]}
                  {f === "gloss" ? " + $4" : ""}
                </button>
              ))}
            </div>
          </fieldset>
          {d.imageId && (
            <div className="range-group">
              {(
                [
                  { key: "zoom", label: t.zoom, min: 1, max: 3, step: 0.05 },
                  { key: "x", label: t.horizontal, min: 0, max: 100, step: 1 },
                  { key: "y", label: t.vertical, min: 0, max: 100, step: 1 },
                ] as const
              ).map((r) => (
                <label key={r.key}>
                  {r.label}
                  <input
                    type="range"
                    min={r.min}
                    max={r.max}
                    step={r.step}
                    value={d[r.key]}
                    onChange={(e) => change(r.key, Number(e.target.value))}
                  />
                </label>
              ))}
            </div>
          )}
          <label className="field">
            {t.quantity}
            <input
              type="number"
              min={1}
              max={10}
              value={d.quantity}
              onChange={(e) =>
                change(
                  "quantity",
                  Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                )
              }
            />
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            {t.consent}
          </label>
          <div className="price-line">
            <span>{t.total}</span>
            <strong>{money(price(d) * d.quantity, locale)}</strong>
          </div>
          {error && (
            <p role="alert" className="error-box">
              {error}
            </p>
          )}
          {added ? (
            <div className="success-box" role="status">
              <Check size={18} />
              {editId ? t.saved : t.bagAdded}
              <Link href="/cart" className="text-link">
                {t.viewBag} →
              </Link>
            </div>
          ) : (
            <button
              className="primary-btn w-full"
              disabled={busy || !d.imageId || !consent}
              onClick={save}
            >
              {busy ? t.working : editId ? t.save : t.add}
              <ArrowRight size={18} />
            </button>
          )}
          <p className="text-xs text-muted-foreground">{t.shippingNote}</p>
        </section>
      </div>
    </div>
  );
}
