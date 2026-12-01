import { FontAwesomeIconFromId } from "@/components/icons/FontAwesomeIconFromId";
import { ornamentGlyph, type CardBackSettings } from "@/lib/cards/appearance";

export function CardBackOrnament({ back }: { back: CardBackSettings }) {
  if (back.ornament === "none") return null;

  if (back.ornament === "image") {
    if (!back.ornamentImage) return null;
    return (
      <img
        className="spell-back-ornament spell-back-ornament-image"
        src={back.ornamentImage}
        alt=""
      />
    );
  }

  if (back.ornament === "icon") {
    if (!back.ornamentIcon) return null;
    return (
      <div className="spell-back-ornament spell-back-ornament-icon">
        <FontAwesomeIconFromId id={back.ornamentIcon} />
      </div>
    );
  }

  const glyph = ornamentGlyph(back);
  if (!glyph) return null;
  return <div className="spell-back-ornament">{glyph}</div>;
}
