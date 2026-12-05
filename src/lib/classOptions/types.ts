export const OPTION_GROUPS = ["Eldritch Invocation", "Metamagic", "Fighting Style"] as const;

export type OptionGroup = (typeof OPTION_GROUPS)[number];

export const OPTION_GROUP_LABEL_KEYS = {
  "Eldritch Invocation": "group_EldritchInvocation",
  Metamagic: "group_Metamagic",
  "Fighting Style": "group_FightingStyle",
} as const satisfies Record<OptionGroup, string>;

export type ClassOptionEntry = {
  name: string;
  text: string;
};

export type ClassOption = {
  id: string;
  name: string;
  group: OptionGroup;
  className: string;
  prerequisite: string;
  cost: string;
  repeatable: boolean;
  description: string;
  entries: ClassOptionEntry[];
};

export function optionKey(option: Pick<ClassOption, "id">): string {
  return option.id;
}

export function isOptionGroup(value: string): value is OptionGroup {
  return (OPTION_GROUPS as readonly string[]).includes(value);
}

/** Lowest character level named in the prerequisite. */
export function optionLevel(option: Pick<ClassOption, "prerequisite">): number | null {
  const match = /\bLevel\s+(\d+)/i.exec(option.prerequisite);
  if (!match) return null;
  const level = Number(match[1]);
  if (level >= 1 && level <= 20) return level;
  return null;
}
