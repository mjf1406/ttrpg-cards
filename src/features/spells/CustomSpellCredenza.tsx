import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Credenza,
  CredenzaBody,
  CredenzaClose,
  CredenzaContent,
  CredenzaDescription,
  CredenzaFooter,
  CredenzaHeader,
  CredenzaTitle,
} from "@/components/ui/credenza";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { levelLabel, schoolLabel } from "@/features/spells/spellLabels";
import { spellFromCustomForm } from "@/lib/spells/importSpells";
import { SPELL_CLASSES, SPELL_SCHOOLS, spellKey, type Spell } from "@/lib/spells/types";

type CustomSpellCredenzaProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saved: Spell[];
  deckKeys: string[];
  onCreate: (spell: Spell) => void;
  onAdd: (spell: Spell) => void;
  onRemove: (spell: Spell) => void;
};

export function CustomSpellCredenza({
  open,
  onOpenChange,
  saved,
  deckKeys,
  onCreate,
  onAdd,
  onRemove,
}: CustomSpellCredenzaProps) {
  const { t, i18n } = useTranslation("spells");
  const [name, setName] = useState("");
  const [level, setLevel] = useState("0");
  const [school, setSchool] = useState<string>(SPELL_SCHOOLS[0]);
  const [castingTime, setCastingTime] = useState("1 action");
  const [range, setRange] = useState("60 feet");
  const [components, setComponents] = useState("V, S");
  const [duration, setDuration] = useState("Instantaneous");
  const [concentration, setConcentration] = useState(false);
  const [ritual, setRitual] = useState(false);
  const [classes, setClasses] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [atHigherLevels, setAtHigherLevels] = useState("");
  const [invalid, setInvalid] = useState(false);

  const savedSpells = useMemo(
    () => [...saved].sort((a, b) => a.name.localeCompare(b.name, i18n.language)),
    [i18n.language, saved],
  );
  const deckKeySet = useMemo(() => new Set(deckKeys), [deckKeys]);
  const nameMissing = invalid && !name.trim();
  const descriptionMissing = invalid && !description.trim();

  const reset = () => {
    setName("");
    setDescription("");
    setAtHigherLevels("");
    setInvalid(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !description.trim()) {
      setInvalid(true);
      return;
    }
    onCreate(
      spellFromCustomForm({
        name,
        level: Number(level),
        school,
        castingTime,
        range,
        components,
        duration,
        concentration,
        ritual,
        classes,
        description,
        atHigherLevels,
      }),
    );
    reset();
    // Close after this click. The dialog can reopen if it closes during the click.
    window.setTimeout(() => onOpenChange(false), 0);
  };

  return (
    <Credenza
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <CredenzaContent className="flex max-h-[90svh] w-full flex-col gap-4 overflow-hidden sm:max-w-xl">
        <CredenzaHeader>
          <CredenzaTitle>{t("customSpells")}</CredenzaTitle>
          <CredenzaDescription>{t("customSpellsHint")}</CredenzaDescription>
        </CredenzaHeader>
        <CredenzaBody className="flex flex-col gap-4">
          <section className="flex flex-col gap-2" aria-labelledby="saved-custom-spells">
            <h2 id="saved-custom-spells" className="text-sm font-medium">
              {t("savedSpells")}
            </h2>
            {savedSpells.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noSavedSpells")}</p>
            ) : (
              <ul className="flex max-h-40 flex-col overflow-y-auto">
                {savedSpells.map((spell) => {
                  const key = spellKey(spell);
                  const inDeck = deckKeySet.has(key);
                  return (
                    <li
                      key={key}
                      className="flex items-center justify-between gap-2 border-b py-2 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{spell.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {levelLabel(spell.level, t)}
                          {" · "}
                          {schoolLabel(spell.school, t)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {inDeck ? (
                          <span className="px-2 text-xs text-muted-foreground">{t("inDeck")}</span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onAdd(spell)}
                          >
                            {t("addToDeck")}
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onRemove(spell)}
                        >
                          {t("removeSavedSpell")}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <form
            id="custom-spell-form"
            className="flex flex-col gap-3 border-t pt-4"
            onSubmit={submit}
          >
            <h2 className="text-sm font-medium">{t("newSpell")}</h2>
            <FieldGroup>
              <Field data-invalid={nameMissing || undefined}>
                <FieldLabel htmlFor="custom-spell-name">{t("spellName")}</FieldLabel>
                <Input
                  id="custom-spell-name"
                  value={name}
                  aria-invalid={nameMissing}
                  autoComplete="off"
                  onChange={(event) => {
                    setName(event.target.value);
                    setInvalid(false);
                  }}
                />
                {nameMissing ? <FieldError>{t("nameRequired")}</FieldError> : null}
              </Field>
              <Field>
                <FieldLabel>{t("level")}</FieldLabel>
                <ToggleGroup
                  className="w-full flex-wrap"
                  variant="outline"
                  size="sm"
                  spacing={1}
                  value={[level]}
                  onValueChange={(next) => {
                    const picked = next[next.length - 1];
                    if (picked) setLevel(picked);
                  }}
                >
                  {Array.from({ length: 10 }, (_, index) => (
                    <ToggleGroupItem key={index} value={String(index)}>
                      {index === 0 ? t("cantrip") : String(index)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <Field>
                <FieldLabel>{t("school")}</FieldLabel>
                <ToggleGroup
                  className="w-full flex-wrap"
                  variant="outline"
                  size="sm"
                  spacing={1}
                  value={[school]}
                  onValueChange={(next) => {
                    const picked = next[next.length - 1];
                    if (picked) setSchool(picked);
                  }}
                >
                  {SPELL_SCHOOLS.map((option) => (
                    <ToggleGroupItem key={option} value={option}>
                      {t(`school_${option}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <Field>
                <FieldLabel htmlFor="custom-spell-time">{t("castingTime")}</FieldLabel>
                <Input
                  id="custom-spell-time"
                  value={castingTime}
                  onChange={(event) => setCastingTime(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="custom-spell-range">{t("range")}</FieldLabel>
                <Input
                  id="custom-spell-range"
                  value={range}
                  onChange={(event) => setRange(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="custom-spell-components">{t("components")}</FieldLabel>
                <Input
                  id="custom-spell-components"
                  value={components}
                  onChange={(event) => setComponents(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="custom-spell-duration">{t("duration")}</FieldLabel>
                <Input
                  id="custom-spell-duration"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                />
              </Field>
              <Field orientation="horizontal">
                <Checkbox
                  checked={concentration}
                  onCheckedChange={(checked) => setConcentration(checked === true)}
                />
                <FieldLabel>{t("concentration")}</FieldLabel>
              </Field>
              <Field orientation="horizontal">
                <Checkbox
                  checked={ritual}
                  onCheckedChange={(checked) => setRitual(checked === true)}
                />
                <FieldLabel>{t("ritual")}</FieldLabel>
              </Field>
              <Field>
                <FieldLabel>{t("classes")}</FieldLabel>
                <ToggleGroup
                  className="w-full flex-wrap"
                  multiple
                  variant="outline"
                  size="sm"
                  spacing={1}
                  value={classes}
                  onValueChange={(next) => setClasses(next)}
                >
                  {SPELL_CLASSES.map((className) => (
                    <ToggleGroupItem key={className} value={className}>
                      {t(`class_${className}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
              <Field data-invalid={descriptionMissing || undefined}>
                <FieldLabel htmlFor="custom-spell-description">{t("description")}</FieldLabel>
                <Textarea
                  id="custom-spell-description"
                  value={description}
                  aria-invalid={descriptionMissing}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    setInvalid(false);
                  }}
                />
                <FieldDescription>{t("descriptionHint")}</FieldDescription>
                {descriptionMissing ? <FieldError>{t("descriptionRequired")}</FieldError> : null}
              </Field>
              <Field>
                <FieldLabel htmlFor="custom-spell-higher">{t("higherLevels")}</FieldLabel>
                <Textarea
                  id="custom-spell-higher"
                  value={atHigherLevels}
                  onChange={(event) => setAtHigherLevels(event.target.value)}
                />
              </Field>
            </FieldGroup>
          </form>
        </CredenzaBody>
        <CredenzaFooter className="flex-row justify-end gap-2">
          <CredenzaClose render={<Button type="button" variant="outline" />}>
            {t("close")}
          </CredenzaClose>
          <Button type="submit" form="custom-spell-form">
            {t("addSpell")}
          </Button>
        </CredenzaFooter>
      </CredenzaContent>
    </Credenza>
  );
}
