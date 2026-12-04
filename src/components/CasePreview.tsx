"use client";
import { colors, type Design } from "@/lib/catalog";
export default function CasePreview({
  design,
  small = false,
}: {
  design: Design;
  small?: boolean;
}) {
  return (
    <div
      className={`case-preview ${small ? "case-small" : ""}`}
      style={{ background: colors[design.color] }}
      aria-label={design.model + " custom case preview"}
    >
      {/* Uploaded images require private session cookies; never send them to the Next image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {design.imageId && (
        <img
          alt="Your custom artwork"
          src={"/api/shop/images/" + design.imageId}
          style={{
            objectPosition: `${design.x}% ${design.y}%`,
            transform: `scale(${design.zoom})`,
            transformOrigin: `${design.x}% ${design.y}%`,
          }}
        />
      )}
      <div
        className="camera-island"
        style={{ background: colors[design.color] }}
      >
        <i />
        <i />
        <i />
        <b />
      </div>
      {design.finish === "gloss" && <div className="case-gloss" />}
    </div>
  );
}
