import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import {
  BACK_FONTS,
  CARD_FONT_STACK,
  CARD_FONTS,
  CARD_SIZE_IDS,
  CARD_SIZES,
  COLOR_MODES,
  FONT_SIZE_IDS,
  ORNAMENTS,
  OVERFLOW_MODES,
  TAG_POSITIONS,
  resetLayoutSizes,
  type CardAppearance,
  type CardSizeId,
} from "@/lib/spells/appearance";
import { EdgeSheet } from "@/features/spells/EdgeSheet";
import { LANGUAGE_OPTIONS } from "@/lib/languages";
import { SPELL_CLASSES, SPELL_SCHOOLS } from "@/lib/spells/types";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type AppearanceSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appearance: CardAppearance;
  onChange: (appearance: CardAppearance) => void;
};

const MM_PER_INCH = 25.4;

function ChoiceField<T extends string>({
  label,
  value,
  options,
  optionLabel,
  optionContent,
  onChange,
  disabled = false,
}: {
  label: string;
  value: T;
  options: readonly T[];
  optionLabel: (option: T) => string;
  optionContent?: (option: T) => ReactNode;
  onChange: (option: T) => void;
  disabled?: boolean;
}) {
  return (
    <Field data-disabled={disabled || undefined}>
      <FieldLabel>{label}</FieldLabel>
      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={1}
        disabled={disabled}
        className="w-full max-w-full min-w-0 flex-wrap"
        value={[value]}
        onValueChange={(next) => {
          const picked = next[next.length - 1];
          if (picked) onChange(picked as T);
        }}
      >
        {options.map((option) => {
          const content = optionContent?.(option);
          return (
            <ToggleGroupItem
              key={option}
              value={option}
              disabled={disabled}
              className={content ? "h-auto py-1.5 whitespace-normal" : undefined}
            >
              {content ?? optionLabel(option)}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
    </Field>
  );
}

function CardSizeOption({ id }: { id: CardSizeId }) {
  const { t, i18n } = useTranslation("spells");
  const spec = CARD_SIZES[id];
  const locale =
    LANGUAGE_OPTIONS.find((option) => option.value === i18n.language)?.htmlLang ?? i18n.language;
  const inches = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const millimeters = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return (
    <span className="flex flex-col items-center gap-0.5 leading-tight">
      <span>{t(`size_${id}`)}</span>
      <span className="text-[10px] font-normal opacity-80">
        {t("sizeInches", {
          width: inches.format(spec.widthIn),
          height: inches.format(spec.heightIn),
        })}
      </span>
      <span className="text-[10px] font-normal opacity-80">
        {t("sizeMillimeters", {
          width: millimeters.format(spec.widthIn * MM_PER_INCH),
          height: millimeters.format(spec.heightIn * MM_PER_INCH),
        })}
      </span>
    </span>
  );
}

export function AppearanceSheet({
  open,
  onOpenChange,
  appearance,
  onChange,
}: AppearanceSheetProps) {
  const { t } = useTranslation("spells");
  const layout = appearance.layout;
  const back = appearance.back;

  return (
    <EdgeSheet
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      label={t("appearance")}
      closeLabel={t("close")}
    >
      <div className="h-full overflow-y-auto">
        <FieldGroup className="px-4 py-4 pb-8">
          <ChoiceField
            label={t("cardSize")}
            value={appearance.size}
            options={CARD_SIZE_IDS}
            optionLabel={(option) => t(`size_${option}`)}
            optionContent={(option) => <CardSizeOption id={option} />}
            onChange={(size) => onChange({ ...appearance, size })}
          />
          <ChoiceField
            label={t("cardFont")}
            value={appearance.font}
            options={CARD_FONTS}
            optionLabel={(option) => t(`font_${option}`)}
            optionContent={(option) => (
              <span style={{ fontFamily: CARD_FONT_STACK[option] }}>{t(`font_${option}`)}</span>
            )}
            onChange={(font) => onChange({ ...appearance, font })}
          />
          <p className="text-xs text-muted-foreground">{t("cardFontHint")}</p>
          <ChoiceField
            label={t("fontSize")}
            value={appearance.fontSize}
            options={FONT_SIZE_IDS}
            optionLabel={(option) => t(`font_${option}`)}
            onChange={(fontSize) => onChange(resetLayoutSizes({ ...appearance, fontSize }))}
          />
          <p className="text-xs text-muted-foreground">{t("fontPresetResets")}</p>
          <ChoiceField
            label={t("colors")}
            value={appearance.colorMode}
            options={COLOR_MODES}
            optionLabel={(option) => t(`color_${option}`)}
            onChange={(colorMode) => onChange({ ...appearance, colorMode })}
          />
          <ChoiceField
            label={t("longSpells")}
            value={appearance.overflow}
            options={OVERFLOW_MODES}
            optionLabel={(option) => t(option)}
            onChange={(overflow) => onChange({ ...appearance, overflow })}
          />

          {appearance.colorMode === "school"
            ? SPELL_SCHOOLS.map((school) => (
                <Field key={school}>
                  <FieldLabel>{t(`school_${school}`)}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.schoolColors[school]}
                    onChange={(event) =>
                      onChange({
                        ...appearance,
                        schoolColors: { ...appearance.schoolColors, [school]: event.target.value },
                      })
                    }
                  />
                </Field>
              ))
            : null}

          {appearance.colorMode === "class" ? (
            <>
              <ChoiceField
                label={t("classColor")}
                value={appearance.classColor || SPELL_CLASSES[0]}
                options={SPELL_CLASSES}
                optionLabel={(option) => t(`class_${option}`)}
                onChange={(classColor) => onChange({ ...appearance, classColor })}
              />
              {SPELL_CLASSES.map((className) => (
                <Field key={className}>
                  <FieldLabel>{t(`class_${className}`)}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.classColors[className]}
                    onChange={(event) =>
                      onChange({
                        ...appearance,
                        classColors: { ...appearance.classColors, [className]: event.target.value },
                      })
                    }
                  />
                </Field>
              ))}
            </>
          ) : null}

          {appearance.colorMode === "mono" ? (
            <Field>
              <FieldLabel>{t("monoColor")}</FieldLabel>
              <Input
                type="color"
                value={appearance.monoColor}
                onChange={(event) => onChange({ ...appearance, monoColor: event.target.value })}
              />
            </Field>
          ) : null}

          <Field>
            <FieldLabel>{t("header")}</FieldLabel>
            <div className="flex flex-col gap-2">
              <SwitchRow
                label={t("showName")}
                checked={layout.showName}
                onCheckedChange={(showName) =>
                  onChange({ ...appearance, layout: { ...layout, showName } })
                }
              />
              <SwitchRow
                label={t("showLevel")}
                checked={layout.showLevel}
                onCheckedChange={(showLevel) =>
                  onChange({ ...appearance, layout: { ...layout, showLevel } })
                }
              />
              <SwitchRow
                label={t("showSchool")}
                checked={layout.showSchool}
                onCheckedChange={(showSchool) =>
                  onChange({ ...appearance, layout: { ...layout, showSchool } })
                }
              />
            </div>
          </Field>
          <ChoiceField
            label={t("tagPosition")}
            value={layout.tagPosition}
            options={TAG_POSITIONS}
            optionLabel={(option) => t(`tag_${option}`)}
            onChange={(tagPosition) =>
              onChange({ ...appearance, layout: { ...layout, tagPosition } })
            }
          />
          <SwitchRow
            label={t("showStats")}
            checked={layout.showStats}
            onCheckedChange={(showStats) =>
              onChange({ ...appearance, layout: { ...layout, showStats } })
            }
          />
          <SwitchRow
            label={t("showDescription")}
            checked={layout.showDescription}
            onCheckedChange={(showDescription) =>
              onChange({ ...appearance, layout: { ...layout, showDescription } })
            }
          />
          <SwitchRow
            label={t("showHigher")}
            checked={layout.showHigher}
            onCheckedChange={(showHigher) =>
              onChange({ ...appearance, layout: { ...layout, showHigher } })
            }
          />
          <Field>
            <FieldLabel>{t("footerText")}</FieldLabel>
            <Input
              value={layout.footerText}
              onChange={(event) =>
                onChange({ ...appearance, layout: { ...layout, footerText: event.target.value } })
              }
            />
          </Field>
          <SwitchRow
            label={t("showClasses")}
            checked={layout.showClasses}
            onCheckedChange={(showClasses) =>
              onChange({ ...appearance, layout: { ...layout, showClasses } })
            }
          />
          <SwitchRow
            label={t("showSource")}
            checked={layout.showSource}
            onCheckedChange={(showSource) =>
              onChange({ ...appearance, layout: { ...layout, showSource } })
            }
          />

          <FieldSet className="gap-4 border-t pt-4">
            <FieldLegend>{t("cardBacks")}</FieldLegend>
            <p className="text-xs text-muted-foreground">{t("backsPreviewHint")}</p>
            <SwitchRow
              label={t("printBacks")}
              checked={back.enabled}
              onCheckedChange={(enabled) => onChange({ ...appearance, back: { ...back, enabled } })}
            />
            <div
              className={cn("flex flex-col gap-4", !back.enabled && "opacity-40 **:opacity-100!")}
            >
              <SwitchRow
                label={t("backName")}
                checked={back.showName}
                disabled={!back.enabled}
                onCheckedChange={(showName) =>
                  onChange({ ...appearance, back: { ...back, showName } })
                }
              />
              <SwitchRow
                label={t("backInfo")}
                checked={back.showInfo}
                disabled={!back.enabled}
                onCheckedChange={(showInfo) =>
                  onChange({ ...appearance, back: { ...back, showInfo } })
                }
              />
              <SwitchRow
                label={t("backClass")}
                checked={back.showClass}
                disabled={!back.enabled}
                onCheckedChange={(showClass) =>
                  onChange({ ...appearance, back: { ...back, showClass } })
                }
              />
              <ChoiceField
                label={t("ornament")}
                value={back.ornament}
                options={ORNAMENTS}
                disabled={!back.enabled}
                optionLabel={(option) => t(`ornament_${option}`)}
                onChange={(ornament) => onChange({ ...appearance, back: { ...back, ornament } })}
              />
              {back.ornament === "custom" ? (
                <Field>
                  <FieldLabel>{t("customOrnament")}</FieldLabel>
                  <Input
                    value={back.customOrnament}
                    disabled={!back.enabled}
                    onChange={(event) =>
                      onChange({
                        ...appearance,
                        back: { ...back, customOrnament: event.target.value },
                      })
                    }
                  />
                </Field>
              ) : null}
              <ChoiceField
                label={t("backFont")}
                value={back.font}
                options={BACK_FONTS}
                disabled={!back.enabled}
                optionLabel={(option) => option}
                onChange={(font) => onChange({ ...appearance, back: { ...back, font } })}
              />
              <SwitchRow
                label={t("bold")}
                checked={back.bold}
                disabled={!back.enabled}
                onCheckedChange={(bold) => onChange({ ...appearance, back: { ...back, bold } })}
              />
              <SwitchRow
                label={t("italic")}
                checked={back.italic}
                disabled={!back.enabled}
                onCheckedChange={(italic) => onChange({ ...appearance, back: { ...back, italic } })}
              />
              <Field>
                <FieldLabel>{t("ornamentSize")}</FieldLabel>
                <Slider
                  min={12}
                  max={64}
                  disabled={!back.enabled}
                  value={[back.ornamentSize]}
                  onValueChange={(value) => {
                    const next = Array.isArray(value) ? value[0] : value;
                    if (next === undefined) return;
                    onChange({ ...appearance, back: { ...back, ornamentSize: next } });
                  }}
                />
              </Field>
              <ChoiceField
                label={t("flipEdge")}
                value={back.flip}
                options={["long", "short"] as const}
                disabled={!back.enabled}
                optionLabel={(option) => t(`flip_${option}`)}
                onChange={(flip) => onChange({ ...appearance, back: { ...back, flip } })}
              />
            </div>
          </FieldSet>
        </FieldGroup>
      </div>
    </EdgeSheet>
  );
}

function SwitchRow({
  label,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Field orientation="horizontal" data-disabled={disabled || undefined}>
      <FieldLabel>{label}</FieldLabel>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
    </Field>
  );
}
