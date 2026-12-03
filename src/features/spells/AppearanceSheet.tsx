import { useTranslation } from "react-i18next";

import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  ChoiceField,
  ColorSetChoice,
  SharedAppearanceFields,
  SwitchRow,
} from "@/features/cards/SharedAppearanceFields";
import { CardSizeOption } from "@/features/cards/CardSizeOption";
import {
  applyListChoice,
  applyMapChoice,
  editListColor,
  editMapColor,
  paletteChoices,
} from "@/lib/cards/palettes";
import { CLASS_PALETTE_IDS } from "@/lib/cards/classPalettes";
import {
  LEVEL_PALETTE_IDS,
  LEVEL_PALETTES,
  SCHOOL_PALETTE_IDS,
  SCHOOL_PALETTES,
  SPELL_CLASS_PALETTES,
  type CardAppearance,
} from "@/lib/spells/appearance";
import { SPELL_CLASSES, SPELL_SCHOOLS } from "@/lib/spells/types";

export { CardSizeOption };

type AppearanceFieldsProps = {
  appearance: CardAppearance;
  onChange: (appearance: CardAppearance) => void;
};

export function AppearanceFields({ appearance, onChange }: AppearanceFieldsProps) {
  const { t } = useTranslation("spells");
  const { t: tCards } = useTranslation("cards");
  const layout = appearance.layout;

  return (
    <SharedAppearanceFields
      appearance={appearance}
      onChange={onChange}
      colorModes={["school", "level", "class", "mono", "greyscale", "bw"]}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={t("longSpells")}
      backDetailLabel={t("backClass")}
      extra={
        <>
          {appearance.colorMode === "school" ? (
            <ColorSetChoice
              value={appearance.schoolPalette}
              options={paletteChoices(SCHOOL_PALETTE_IDS)}
              optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
              onChange={(id) => {
                const next = applyMapChoice(
                  {
                    palette: appearance.schoolPalette,
                    colors: appearance.schoolColors,
                    customColors: appearance.customSchoolColors,
                  },
                  id,
                  SCHOOL_PALETTES,
                );
                onChange({
                  ...appearance,
                  schoolPalette: next.palette,
                  schoolColors: next.colors,
                  customSchoolColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "school"
            ? SPELL_SCHOOLS.map((school) => (
                <Field key={school}>
                  <FieldLabel>{t(`school_${school}`)}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.schoolColors[school]}
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.schoolPalette,
                          colors: appearance.schoolColors,
                          customColors: appearance.customSchoolColors,
                        },
                        school,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        schoolPalette: next.palette,
                        schoolColors: next.colors,
                        customSchoolColors: next.customColors,
                      });
                    }}
                  />
                </Field>
              ))
            : null}
          {appearance.colorMode === "level" ? (
            <ColorSetChoice
              value={appearance.levelPalette}
              options={paletteChoices(LEVEL_PALETTE_IDS)}
              optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
              onChange={(id) => {
                const next = applyListChoice(
                  {
                    palette: appearance.levelPalette,
                    colors: appearance.levelColors,
                    customColors: appearance.customLevelColors,
                  },
                  id,
                  LEVEL_PALETTES,
                );
                onChange({
                  ...appearance,
                  levelPalette: next.palette,
                  levelColors: next.colors,
                  customLevelColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "level"
            ? appearance.levelColors.map((color, level) => (
                <Field key={level}>
                  <FieldLabel>{t("levelOrdinal", { level })}</FieldLabel>
                  <Input
                    type="color"
                    value={color}
                    onChange={(event) => {
                      const next = editListColor(
                        {
                          palette: appearance.levelPalette,
                          colors: appearance.levelColors,
                          customColors: appearance.customLevelColors,
                        },
                        level,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        levelPalette: next.palette,
                        levelColors: next.colors,
                        customLevelColors: next.customColors,
                      });
                    }}
                  />
                </Field>
              ))
            : null}
          {appearance.colorMode === "class" ? (
            <>
              <ColorSetChoice
                value={appearance.classPalette}
                options={paletteChoices(CLASS_PALETTE_IDS)}
                optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
                onChange={(id) => {
                  const next = applyMapChoice(
                    {
                      palette: appearance.classPalette,
                      colors: appearance.classColors,
                      customColors: appearance.customClassColors,
                    },
                    id,
                    SPELL_CLASS_PALETTES,
                  );
                  onChange({
                    ...appearance,
                    classPalette: next.palette,
                    classColors: next.colors,
                    customClassColors: next.customColors,
                  });
                }}
              />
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
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.classPalette,
                          colors: appearance.classColors,
                          customColors: appearance.customClassColors,
                        },
                        className,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        classPalette: next.palette,
                        classColors: next.colors,
                        customClassColors: next.customColors,
                      });
                    }}
                  />
                </Field>
              ))}
            </>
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
        </>
      }
    />
  );
}
