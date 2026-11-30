import type { CharacterRecord, CharacterVariationType, VisualStyleGuide } from './types.ts';

export const VISUAL_STYLE_GUIDE: VisualStyleGuide = {
  project: 'SONIC ARCANUM',
  version: '2.0-FACTORY-LOCK',
  artStyle:
    'Premium anime fantasy action RPG character illustration with high-quality 3D-inspired PBR shading, crisp anatomical linework, and radiant spellcraft.',
  proportions:
    'Believable heroic anime proportions (7.5-8 heads tall for full-body character select cards), expressive faces, distinct male and female silhouettes.',
  lightingStyle:
    'Dual cinematic rim lighting: warm sunlit golden key light balanced against cool astral cyan and twilight sapphire sky fill.',
  materialQuality:
    'Burnished gold filigree trim, lacquered cobalt/navy/crimson armor plates, translucent glowing mana crystals, woven silk capes, rune-etched steel.',
  colorPalette: {
    primaryUi: ['Royal Sapphire #0E2356', 'Deep Abyssal Navy #060D21', 'Imperial Gold #F59E0B', 'Astral Cyan #38BDF8'],
    heroAccents: ['Crimson Vanguard', 'Emerald Sylvan', 'Violet Arcane', 'Holy Ivory-Gold', 'Abyssal Obsidian'],
  },
  framingRules:
    'Clean 3:4 portrait full-body showcase with unobstructed silhouette, grounded stone citadel or enchanted glade backdrop, zero text or UI overlays.',
  consistencyRules: [
    'Preserve core SONIC ARCANUM blue-and-gold visual universe across all 48 base jobs and autonomous expansions.',
    'Keep weapon silhouettes unmistakable and tied to each profession and element.',
    'Differentiate male and female outfits as distinct tailored armor/costume silhouettes—never simple recolors.',
    'Never overwrite existing approved character IDs or delete existing assets.',
  ],
};

const VARIATION_DIRECTIVES: Record<CharacterVariationType, string> = {
  full_body:
    'Full-body standing battle-ready hero showcase centered in 3:4 frame from head to boots, weapon clearly held.',
  portrait:
    'Close-up heroic upper-torso and face portrait, crisp facial detail, shoulder armor crest and luminous eyes.',
  combat_concept:
    'Dynamic mid-swing action combat concept pose unleashing elemental weapon aura and kinetic sparks.',
  alternate_costume:
    'Regal Celestial Gala & Festival alternate royal outfit variant keeping the same face, hair, and weapon identity.',
  evolution_form:
    'Ascended Evolution Class armor transformation with wing-like mana pauldrons, upgraded glowing weapon, and floating rune halo.',
  golden_form:
    'Mythic Sovereign Golden Form bathed in radiant liquid-gold filigree armor and solar halo resonance.',
  ultimate_form:
    'Awakened Ultimate Cataclysm Overdrive form surrounded by intense elemental storm vortex and radiant crystal crest.',
};

export function buildCharacterArtPrompt(
  character: Pick<
    CharacterRecord,
    'name' | 'gender' | 'race' | 'coreJob' | 'secondaryClass' | 'element' | 'weapon' | 'personality' | 'visualDescription'
  >,
  variation: CharacterVariationType = 'full_body'
): string {
  const genderTerm = character.gender === 'female' ? 'female' : 'male';
  const variationText = VARIATION_DIRECTIVES[variation] ?? VARIATION_DIRECTIVES.full_body;

  return [
    `${VISUAL_STYLE_GUIDE.artStyle}`,
    `Character: ${character.name}, a ${character.personality} ${genderTerm} ${character.race} ${character.coreJob} (Subclass: ${character.secondaryClass}).`,
    `Weapon & Element: Wielding ${character.weapon} infused with ${character.element} energy.`,
    `Appearance: ${character.visualDescription}.`,
    `Composition & Variation: ${variationText}`,
    `Proportions & Lighting: ${VISUAL_STYLE_GUIDE.proportions} ${VISUAL_STYLE_GUIDE.lightingStyle}`,
    `Materials: ${VISUAL_STYLE_GUIDE.materialQuality}`,
    `Backdrop & Rules: ${VISUAL_STYLE_GUIDE.framingRules} Keep consistent with SONIC ARCANUM royal fantasy aesthetic. No text, no watermarks, no UI borders.`,
  ].join(' ');
}
