import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { FontAwesomeIconPickerLazy } from "@/components/icons/FontAwesomeIconPickerLazy";
import { iconDefinitionToId, resolveIconId } from "@/components/icons/fontawesome-icon-catalog";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast-manager";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  applyFontSize,
  BACK_FONTS,
  CARD_FONTS,
  CARD_FONT_STACK,
  CARD_SIZE_IDS,
  FONT_SIZE_IDS,
  isOrnamentImageType,
  ORNAMENT_IMAGE_ACCEPT,
  ORNAMENT_IMAGE_MAX_BYTES,
  ORNAMENTS,
  OVERFLOW_MODES,
  readOrnamentImage,
  TYPE_PT_KEYS,
  TYPE_PT_MAX,
  TYPE_PT_MIN,
  TYPE_PT_STEP,
  withTypeSize,
  type OverflowMode,
  type SharedAppearance,
  type TypePtKey,
} from "@/lib/cards/appearance";
import {
  BORDER_STYLES,
  CARD_LOOKS,
  COLOR_PLACES,
  HEADER_STYLES,
  NAME_CASES,
  colorPlaceForHeader,
  colorPlaceForLook,
  headerForColorPlace,
} from "@/lib/cards/looks";
import type { PaletteChoice } from "@/lib/cards/palettes";
import { CardSizeOption } from "@/features/cards/CardSizeOption";

const TYPE_FIELD_LABEL = {
  namePt: "type_name",
  schoolPt: "type_subtitle",
  statsPt: "type_stats",
  bodyPt: "type_body",
  higherPt: "type_extra",
  footerPt: "type_footer",
} as const satisfies Record<TypePtKey, string>;

type AppearanceBase = SharedAppearance & { colorMode: string };

export function ChoiceField<T extends string>({
  label,
  value,
  options,
  optionLabel,
  optionContent,
  onChange,
  disabled = false,
}: {
  label: string;
  value: T | null;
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
        value={value ? [value] : []}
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

function OrnamentIconField({
  iconId,
  disabled,
  onChange,
}: {
  iconId: string;
  disabled: boolean;
  onChange: (iconId: string) => void;
}) {
  const [icon, setIcon] = useState<IconDefinition | null>(null);

  useEffect(() => {
    if (!iconId) {
      setIcon(null);
      return;
    }
    let cancelled = false;
    void resolveIconId(iconId).then((resolved) => {
      if (!cancelled) setIcon(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [iconId]);

  return (
    <FontAwesomeIconPickerLazy
      value={icon}
      disabled={disabled}
      className="w-full max-w-full"
      onChange={(next) => onChange(iconDefinitionToId(next))}
    />
  );
}

function OrnamentImageField({
  image,
  disabled,
  onChange,
}: {
  image: string;
  disabled: boolean;
  onChange: (image: string) => void;
}) {
  const { t } = useTranslation("cards");
  const inputRef = useRef<HTMLInputElement>(null);

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!isOrnamentImageType(file.type)) {
      toast.add({ title: t("ornamentImageType"), type: "error" });
      return;
    }
    if (file.size > ORNAMENT_IMAGE_MAX_BYTES) {
      toast.add({ title: t("ornamentImageTooLarge"), type: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const next = readOrnamentImage(reader.result);
      if (!next) {
        toast.add({ title: t("ornamentImageType"), type: "error" });
        return;
      }
      onChange(next);
    };
    reader.onerror = () => {
      toast.add({ title: t("ornamentImageType"), type: "error" });
    };
    reader.readAsDataURL(file);
  }

  return (
    <Field>
      <FieldLabel>{t("ornamentImage")}</FieldLabel>
      <input
        ref={inputRef}
        type="file"
        accept={ORNAMENT_IMAGE_ACCEPT}
        className="hidden"
        disabled={disabled}
        onChange={onPick}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {t("ornamentImageChoose")}
        </Button>
        {image ? (
          <>
            <img src={image} alt="" className="size-10 object-contain" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onChange("")}
            >
              {t("clearOrnamentImage")}
            </Button>
          </>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">{t("ornamentImageHint")}</p>
    </Field>
  );
}

export function ColorSetChoice<Id extends string>({
  value,
  options,
  optionLabel,
  onChange,
}: {
  value: PaletteChoice<Id>;
  options: readonly PaletteChoice<Id>[];
  optionLabel: (option: PaletteChoice<Id>) => string;
  onChange: (option: PaletteChoice<Id>) => void;
}) {
  const { t } = useTranslation("cards");
  return (
    <ChoiceField
      label={t("colorSet")}
      value={value}
      options={options}
      optionLabel={optionLabel}
      onChange={onChange}
    />
  );
}

export function SwitchRow({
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

export function SharedAppearanceFields<A extends AppearanceBase>({
  appearance,
  onChange,
  colorModes,
  colorModeLabel,
  overflowLabel,
  backInfoLabel,
  backDetailLabel,
  extra,
}: {
  appearance: A;
  onChange: (appearance: A) => void;
  colorModes: readonly string[];
  colorModeLabel: (mode: string) => string;
  overflowLabel: string;
  backInfoLabel?: string;
  backDetailLabel: string;
  extra?: ReactNode;
}) {
  const { t } = useTranslation("cards");
  const back = appearance.back;

  return (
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
          onChange={(fontSize) => onChange(applyFontSize(appearance, fontSize))}
        />
        <p className="text-xs text-muted-foreground">{t("fontPresetResets")}</p>
        {appearance.fontSize === "custom" ? (
          <>
            <SwitchRow
              label={t("scaleTogether")}
              checked={appearance.scaleTogether}
              onCheckedChange={(scaleTogether) => onChange({ ...appearance, scaleTogether })}
            />
            {TYPE_PT_KEYS.map((key) => (
              <Field key={key}>
                <FieldLabel htmlFor={`custom-type-${key}`}>{t(TYPE_FIELD_LABEL[key])}</FieldLabel>
                <NumberInput
                  id={`custom-type-${key}`}
                  value={appearance.customType[key]}
                  min={TYPE_PT_MIN}
                  max={TYPE_PT_MAX}
                  step={TYPE_PT_STEP}
                  suffix="pt"
                  onValueChange={(next) =>
                    onChange({
                      ...appearance,
                      customType: withTypeSize(
                        appearance.customType,
                        key,
                        next,
                        appearance.scaleTogether,
                      ),
                    })
                  }
                />
              </Field>
            ))}
          </>
        ) : null}
        <ChoiceField
          label={overflowLabel}
          value={appearance.overflow}
          options={OVERFLOW_MODES}
          optionLabel={(option: OverflowMode) => t(option)}
          onChange={(overflow) => onChange({ ...appearance, overflow })}
        />
        <ChoiceField
          label={t("look")}
          value={appearance.look}
          options={CARD_LOOKS}
          optionLabel={(option) => t(`look_${option}`)}
          onChange={(look) =>
            onChange({
              ...appearance,
              look,
              colorPlace: colorPlaceForLook(look, appearance.customLook),
            })
          }
        />
        <ChoiceField
          label={t("colorPlace")}
          value={appearance.colorPlace}
          options={COLOR_PLACES}
          optionLabel={(option) => t(`place_${option}`)}
          onChange={(colorPlace) =>
            onChange({
              ...appearance,
              colorPlace,
              customLook:
                appearance.look === "custom"
                  ? { ...appearance.customLook, header: headerForColorPlace(colorPlace) }
                  : appearance.customLook,
            })
          }
        />
        {appearance.look === "custom" ? (
          <>
            <Field>
              <FieldLabel>{t("paperColor")}</FieldLabel>
              <Input
                type="color"
                value={appearance.customLook.paper}
                onChange={(event) =>
                  onChange({
                    ...appearance,
                    customLook: { ...appearance.customLook, paper: event.target.value },
                  })
                }
              />
            </Field>
            <Field>
              <FieldLabel>{t("inkColor")}</FieldLabel>
              <Input
                type="color"
                value={appearance.customLook.ink}
                onChange={(event) =>
                  onChange({
                    ...appearance,
                    customLook: { ...appearance.customLook, ink: event.target.value },
                  })
                }
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="custom-look-radius">{t("cornerRadius")}</FieldLabel>
              <NumberInput
                id="custom-look-radius"
                value={appearance.customLook.radius}
                min={0}
                max={24}
                step={1}
                suffix="px"
                onValueChange={(radius) =>
                  onChange({
                    ...appearance,
                    customLook: { ...appearance.customLook, radius },
                  })
                }
              />
            </Field>
            <ChoiceField
              label={t("headerStyle")}
              value={appearance.customLook.header}
              options={HEADER_STYLES}
              optionLabel={(option) => t(`header_${option}`)}
              onChange={(header) =>
                onChange({
                  ...appearance,
                  colorPlace: colorPlaceForHeader(header),
                  customLook: { ...appearance.customLook, header },
                })
              }
            />
            <ChoiceField
              label={t("nameCase")}
              value={appearance.customLook.nameCase}
              options={NAME_CASES}
              optionLabel={(option) => t(`case_${option}`)}
              onChange={(nameCase) =>
                onChange({ ...appearance, customLook: { ...appearance.customLook, nameCase } })
              }
            />
            <ChoiceField
              label={t("borderStyle")}
              value={appearance.customLook.border}
              options={BORDER_STYLES}
              optionLabel={(option) => t(`border_${option}`)}
              onChange={(border) =>
                onChange({ ...appearance, customLook: { ...appearance.customLook, border } })
              }
            />
          </>
        ) : null}
        <ChoiceField
          label={t("colors")}
          value={appearance.colorMode}
          options={colorModes}
          optionLabel={colorModeLabel}
          onChange={(colorMode) => onChange({ ...appearance, colorMode })}
        />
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
        {extra}
        <FieldSet className="gap-4 border-t pt-4">
          <FieldLegend>{t("cardBacks")}</FieldLegend>
          <p className="text-xs text-muted-foreground">{t("backsPreviewHint")}</p>
          <SwitchRow
            label={t("printBacks")}
            checked={back.enabled}
            onCheckedChange={(enabled) => onChange({ ...appearance, back: { ...back, enabled } })}
          />
          <div className={cn("flex flex-col gap-4", !back.enabled && "opacity-40 **:opacity-100!")}>
            <SwitchRow
              label={t("backName")}
              checked={back.showName}
              disabled={!back.enabled}
              onCheckedChange={(showName) =>
                onChange({ ...appearance, back: { ...back, showName } })
              }
            />
            <SwitchRow
              label={backInfoLabel ?? t("backInfo")}
              checked={back.showInfo}
              disabled={!back.enabled}
              onCheckedChange={(showInfo) =>
                onChange({ ...appearance, back: { ...back, showInfo } })
              }
            />
            <SwitchRow
              label={backDetailLabel}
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
            {back.ornament === "image" ? (
              <OrnamentImageField
                image={back.ornamentImage}
                disabled={!back.enabled}
                onChange={(ornamentImage) =>
                  onChange({ ...appearance, back: { ...back, ornamentImage } })
                }
              />
            ) : null}
            {back.ornament === "icon" ? (
              <Field>
                <FieldLabel>{t("ornamentIcon")}</FieldLabel>
                <OrnamentIconField
                  iconId={back.ornamentIcon}
                  disabled={!back.enabled}
                  onChange={(ornamentIcon) =>
                    onChange({ ...appearance, back: { ...back, ornamentIcon } })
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
  );
}
