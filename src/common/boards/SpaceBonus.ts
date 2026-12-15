// There might be a temptation to rename or reorder these, but SpaceBonus is stored in the database
// as its number. Would have been better if this was stored as a string, but that ship has sailed,
// for now.

// eslint-disable-next-line no-restricted-syntax
export enum SpaceBonus {
    TITANIUM, // 0
    STEEL, // 1
    PLANT, // 2
    DRAW_CARD, // 3
    HEAT, // 4
    OCEAN, // 5

    // Ares-specific
    MEGACREDITS, // 6
    ANIMAL, // 7 (Also used in Amazonis)
    MICROBE, // 8 (Also used in Arabia Terra)
    ENERGY, // 9 // Ares and Terra Cimmeria

    // Arabia Terra-specific
    DATA, // 10
    SCIENCE, // 11
    ENERGY_PRODUCTION, // 12

    // Vastitas Borealis-specific
    _TEMPERATURE_3MC, // 13 Deprecated. Saved games have it migrated to TEMPERATURE on load.

    // Amazonis-specific
    _RESTRICTED, // 14
    ASTEROID, // 15 // Used by Deimos Down Ares

    // Vastitas Borealis Nova-specific
    DELEGATE, // 16
    // Terra Cimmeria Nova-specific
    COLONY, // 17
    TEMPERATURE, // 18 Vastitas Borealis and Vastitas Borealis Nova
    // Amazonis Planitia-specific
    STANDARD_RESOURCE, // 19 The player chooses any one standard resource.
}

const TO_STRING_MAP = {
  [SpaceBonus.TITANIUM]: 'Titanium',
  [SpaceBonus.STEEL]: 'Steel',
  [SpaceBonus.PLANT]: 'Plant',
  [SpaceBonus.DRAW_CARD]: 'Card',
  [SpaceBonus.HEAT]: 'Heat',
  [SpaceBonus.OCEAN]: 'Ocean',
  [SpaceBonus.MEGACREDITS]: 'M€',
  [SpaceBonus.ANIMAL]: 'Animal',
  [SpaceBonus.MICROBE]: 'Microbe',
  [SpaceBonus.ENERGY]: 'Energy',
  [SpaceBonus.DATA]: 'Data',
  [SpaceBonus.SCIENCE]: 'Science',
  [SpaceBonus.ENERGY_PRODUCTION]: 'Energy Production',
  [SpaceBonus._TEMPERATURE_3MC]: 'UNUSED',
  [SpaceBonus._RESTRICTED]: 'UNUSED',
  [SpaceBonus.ASTEROID]: 'Asteroid',
  [SpaceBonus.DELEGATE]: 'Delegate',
  [SpaceBonus.COLONY]: 'Colony',
  [SpaceBonus.TEMPERATURE]: 'Temperature',
  [SpaceBonus.STANDARD_RESOURCE]: 'Standard resource',
} satisfies Record<SpaceBonus, string>;

export function spaceBonusToString(spaceBonus: SpaceBonus): string {
  return TO_STRING_MAP[spaceBonus];
}

const TO_MARKDOWN_MAP: Partial<Record<SpaceBonus, string>> = {
  [SpaceBonus.TITANIUM]: ':r:titanium:',
  [SpaceBonus.STEEL]: ':r:steel:',
  [SpaceBonus.PLANT]: ':r:plants:',
  [SpaceBonus.HEAT]: ':r:heat:',
  [SpaceBonus.MEGACREDITS]: ':r:mc:',
  [SpaceBonus.ANIMAL]: ':cr:animal:',
  [SpaceBonus.MICROBE]: ':cr:microbe:',
  [SpaceBonus.ENERGY]: ':r:energy:',
  [SpaceBonus.DATA]: ':cr:data:',
  [SpaceBonus.SCIENCE]: ':cr:science:',
  [SpaceBonus.ENERGY_PRODUCTION]: ':p:energy:',
  [SpaceBonus.ASTEROID]: ':cr:asteroid:',
};

/** Icon shortcode for `spaceBonus`, e.g. `:r:steel:`, or its name when it has no icon. */
export function spaceBonusToMarkdown(spaceBonus: SpaceBonus): string {
  return TO_MARKDOWN_MAP[spaceBonus] ?? spaceBonusToString(spaceBonus);
}
