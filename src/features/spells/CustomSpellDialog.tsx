import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { spellFromCustomForm } from "@/lib/spells/importSpells";
import { SPELL_CLASSES, SPELL_SCHOOLS, type Spell } from "@/lib/spells/types";

type CustomSpellDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (spell: Spell) => void;
};

export function CustomSpellDialog({ open, onOpenChange, onCreate }: CustomSpellDialogProps) {
  const { t } = useTranslation("spells");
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

  const reset = () => {
    setName("");
    setDescription("");
    setAtHigherLevels("");
    setInvalid(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("newSpell")}</DialogTitle>
          <DialogDescription>{t("descriptionHint")}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field data-invalid={invalid || undefined}>
            <FieldLabel>{t("spellName")}</FieldLabel>
            <Input
              value={name}
              aria-invalid={invalid}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel>{t("level")}</FieldLabel>
            <ToggleGroup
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
            <FieldLabel>{t("castingTime")}</FieldLabel>
            <Input value={castingTime} onChange={(event) => setCastingTime(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel>{t("range")}</FieldLabel>
            <Input value={range} onChange={(event) => setRange(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel>{t("components")}</FieldLabel>
            <Input value={components} onChange={(event) => setComponents(event.target.value)} />
          </Field>
          <Field>
            <FieldLabel>{t("duration")}</FieldLabel>
            <Input value={duration} onChange={(event) => setDuration(event.target.value)} />
          </Field>
          <Field orientation="horizontal">
            <Checkbox
              checked={concentration}
              onCheckedChange={(checked) => setConcentration(checked === true)}
            />
            <FieldLabel>{t("concentration")}</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <Checkbox checked={ritual} onCheckedChange={(checked) => setRitual(checked === true)} />
            <FieldLabel>{t("ritual")}</FieldLabel>
          </Field>
          <Field>
            <FieldLabel>{t("classes")}</FieldLabel>
            <ToggleGroup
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
          <Field data-invalid={invalid || undefined}>
            <FieldLabel>{t("description")}</FieldLabel>
            <Textarea
              value={description}
              aria-invalid={invalid}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel>{t("higherLevels")}</FieldLabel>
            <Textarea
              value={atHigherLevels}
              onChange={(event) => setAtHigherLevels(event.target.value)}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            type="button"
            onClick={() => {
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
              onOpenChange(false);
            }}
          >
            {t("addSpell")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
