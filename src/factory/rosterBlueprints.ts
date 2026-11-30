import type {
  CharacterRecord,
  CombatBaseClass,
  FactorySkill,
  ProfessionBranch,
} from './types.ts';

export interface ProfessionDefinition {
  coreJob: string;
  branch: ProfessionBranch;
  combatRole: string;
  combatBaseClass: CombatBaseClass;
  defaultElement: string;
  secondaryClass: string;
  specialization: string;
  hybridClass: string;
  evolutionClass: string;
  male: {
    name: string;
    race: string;
    weapon: string;
    personality: string;
    visualDescription: string;
  };
  female: {
    name: string;
    race: string;
    weapon: string;
    personality: string;
    visualDescription: string;
  };
}

export const PROFESSION_CATALOG: ProfessionDefinition[] = [
  // WARRIOR (4)
  {
    coreJob: 'Swordsman',
    branch: 'WARRIOR',
    combatRole: 'Frontline Vanguard',
    combatBaseClass: 'swordsman',
    defaultElement: 'Arcane Steel',
    secondaryClass: 'Blade Duelist',
    specialization: 'Vanguard Blade',
    hybridClass: 'Astral Blademaster',
    evolutionClass: 'Sovereign Blade',
    male: {
      name: 'Kael',
      race: 'Human',
      weapon: 'Arcane Greatsword',
      personality: 'Determined',
      visualDescription: 'Spiky midnight-navy hair, gold-trimmed royal vanguard plate, crimson cape, cyan rune greatsword',
    },
    female: {
      name: 'Elesis',
      race: 'Human',
      weapon: 'Sapphire-Rune Greatsword',
      personality: 'Resolute',
      visualDescription: 'Flowing crimson hair, sculpted navy-and-gold knight plate, billowing scarlet cloak, rune greatsword',
    },
  },
  {
    coreJob: 'Knight',
    branch: 'WARRIOR',
    combatRole: 'Bulwark Guardian',
    combatBaseClass: 'swordsman',
    defaultElement: 'Light / Steel',
    secondaryClass: 'Aegis Warden',
    specialization: 'Bastion Templar',
    hybridClass: 'Sky Citadel Sentinel',
    evolutionClass: 'Grand Aegis Marshal',
    male: {
      name: 'Sir Cedric',
      race: 'Human',
      weapon: 'Royal Broadsword & Tower Shield',
      personality: 'Chivalrous',
      visualDescription: 'Cobalt and burnished gold plate armor, white lion tabard, sapphire dragon-crest tower shield, runic broadsword',
    },
    female: {
      name: 'Lady Seraphina',
      race: 'Highborn Human',
      weapon: 'Gilded Halberd & Kite Shield',
      personality: 'Graceful',
      visualDescription: 'Silver-blonde braided hair, navy filigree knight armor, flowing cobalt cape, crystal polearm halberd and lion kite shield',
    },
  },
  {
    coreJob: 'Berserker',
    branch: 'WARRIOR',
    combatRole: 'Fury Bruiser',
    combatBaseClass: 'swordsman',
    defaultElement: 'Solar Fire',
    secondaryClass: 'Ravager',
    specialization: 'Ember Warlord',
    hybridClass: 'Volcanic Executioner',
    evolutionClass: 'Cataclysm Titan',
    male: {
      name: 'Ragnar',
      race: 'Nordic Half-Giant',
      weapon: 'Ember-Rune Battleaxe',
      personality: 'Fierce',
      visualDescription: 'Spiky crimson-amber hair, scarred brow, dark iron and gold fur-lined warlord armor, glowing solar battleaxe',
    },
    female: {
      name: 'Freya',
      race: 'Valkyrie-Kin',
      weapon: 'Twin Crimson Cleavers',
      personality: 'Fearless',
      visualDescription: 'Wild copper braid, wolf-fur mantle over obsidian-gold chestplate, twin glowing magma cleaver axes',
    },
  },
  {
    coreJob: 'Lancer',
    branch: 'WARRIOR',
    combatRole: 'Piercing Dragoon',
    combatBaseClass: 'swordsman',
    defaultElement: 'Storm Lightning',
    secondaryClass: 'Sky Skirmisher',
    specialization: 'Tempest Dragoon',
    hybridClass: 'Astral Valkyrie',
    evolutionClass: 'Celestial Lance Sovereign',
    male: {
      name: 'Caspian',
      race: 'Skyborne Human',
      weapon: 'Azure Halberd Lance',
      personality: 'Disciplined',
      visualDescription: 'Silver-blue windswept hair, winged cobalt dragoon pauldrons, tapered spear crackling with sky-blue lightning',
    },
    female: {
      name: 'Lyra',
      race: 'Celestial Elf',
      weapon: 'Astral Dragonbone Spear',
      personality: 'Poised',
      visualDescription: 'Flowing emerald-teal hair, pointed elf ears, sapphire-and-gold dragon-scale armor, cerulean scarf, lightning spear',
    },
  },

  // RANGER (4)
  {
    coreJob: 'Archer',
    branch: 'RANGER',
    combatRole: 'Long-Range Marksman',
    combatBaseClass: 'archer',
    defaultElement: 'Verdant Wind',
    secondaryClass: 'Wind Strider',
    specialization: 'Phantom Ranger',
    hybridClass: 'Gale Falconer',
    evolutionClass: 'Tempest Sovereign',
    male: {
      name: 'Zephyr',
      race: 'Wood Elf',
      weapon: 'Sylvan Recurve Bow',
      personality: 'Keen-eyed',
      visualDescription: 'Auburn ranger hair, emerald-and-gold leather tunic, verdant energy recurve bow with glowing wind arrows',
    },
    female: {
      name: 'Lire',
      race: 'High Elf',
      weapon: 'Elven Zephyr Longbow',
      personality: 'Serene',
      visualDescription: 'Golden blonde elf hair, leaf-embroidered emerald ranger cloak, ornate gold-and-jade bow',
    },
  },
  {
    coreJob: 'Gunner',
    branch: 'RANGER',
    combatRole: 'Arcane Ballistics',
    combatBaseClass: 'archer',
    defaultElement: 'Aether Spark',
    secondaryClass: 'Artificer',
    specialization: 'Spell-Fusilier',
    hybridClass: 'Chrono-Marksman',
    evolutionClass: 'Astral Cannonier',
    male: {
      name: 'Vance',
      race: 'Human Artificer',
      weapon: 'Twin Aether Flintlocks',
      personality: 'Daring',
      visualDescription: 'Slate-blue coat with brass mana cartridges, monocle visor, twin rune-engraved crystal flintlock pistols',
    },
    female: {
      name: 'Sienna',
      race: 'Human Artificer',
      weapon: 'Celestial Hex-Rifle',
      personality: 'Sharp-witted',
      visualDescription: 'Copper bob haircut, cobalt-and-gold tailored artificer coat, glowing sapphire magitek sniper rifle',
    },
  },
  {
    coreJob: 'Assassin',
    branch: 'RANGER',
    combatRole: 'Stealth Burst',
    combatBaseClass: 'archer',
    defaultElement: 'Shadow Gale',
    secondaryClass: 'Nightblade',
    specialization: 'Phantom Edge',
    hybridClass: 'Void Stalker',
    evolutionClass: 'Eclipse Grandmaster',
    male: {
      name: 'Kuro',
      race: 'Shadow-Kin',
      weapon: 'Twin Crescent Daggers',
      personality: 'Elusive',
      visualDescription: 'Obsidian cowl with gold trim, midnight-blue ninja scarf, twin violet-edged rune kunai daggers',
    },
    female: {
      name: 'Vespera',
      race: 'Moon Elf',
      weapon: 'Astral Shadow Kukris',
      personality: 'Composed',
      visualDescription: 'Silvery-violet ponytail, sleek indigo leather armor with gold buckles, glowing crescent shadow blades',
    },
  },
  {
    coreJob: 'Hunter',
    branch: 'RANGER',
    combatRole: 'Beast Tracker',
    combatBaseClass: 'archer',
    defaultElement: 'Nature / Frost',
    secondaryClass: 'Pathfinder',
    specialization: 'Wildwarden',
    hybridClass: 'Spirit Falconer',
    evolutionClass: 'Apex Horizon Warden',
    male: {
      name: 'Garrick',
      race: 'Beastkin',
      weapon: 'Runed Hunting Crossbow',
      personality: 'Stoic',
      visualDescription: 'Wolf-fur shoulder cloak, forest-green and bronze brigandine, heavy repeating arcane crossbow',
    },
    female: {
      name: 'Talia',
      race: 'Sylvan Half-Elf',
      weapon: 'Twin Starlight Chakrams',
      personality: 'Alert',
      visualDescription: 'Chestnut braided hair with feathers, teal-and-gold scout vest, luminous boomerang chakram blades',
    },
  },

  // MYSTIC (4)
  {
    coreJob: 'Mage',
    branch: 'MYSTIC',
    combatRole: 'Astral Artillery',
    combatBaseClass: 'mage',
    defaultElement: 'Astral Arcane',
    secondaryClass: 'Star Scholar',
    specialization: 'Astral Arcanist',
    hybridClass: 'Celestial Magus',
    evolutionClass: 'Archon of the Cosmos',
    male: {
      name: 'Alaric',
      race: 'Human',
      weapon: 'Celestial Star Staff',
      personality: 'Contemplative',
      visualDescription: 'Silver-white hair, royal sapphire wizard robe with gold star embroidery, orbiting celestial star staff',
    },
    female: {
      name: 'Arme',
      race: 'Human',
      weapon: 'Starlight Crest Staff',
      personality: 'Vivacious',
      visualDescription: 'Amethyst-violet hair with arcane witch crest, indigo-and-gold arcanist dress, luminous orb staff',
    },
  },
  {
    coreJob: 'Elementalist',
    branch: 'MYSTIC',
    combatRole: 'Tri-Element Caster',
    combatBaseClass: 'mage',
    defaultElement: 'Tri-Elemental',
    secondaryClass: 'Storm Weaver',
    specialization: 'Prismatic Sage',
    hybridClass: 'Tempest Avatar',
    evolutionClass: 'Primordial Sovereign',
    male: {
      name: 'Ignis',
      race: 'Ember-Born',
      weapon: 'Tri-Crystal Scepter',
      personality: 'Passionate',
      visualDescription: 'Gold-streaked crimson hair, royal blue vest with orbiting fire, ice, and lightning runes, prism scepter',
    },
    female: {
      name: 'Aurora',
      race: 'Frost-Kin',
      weapon: 'Prism Resonance Rod',
      personality: 'Harmonious',
      visualDescription: 'Iridescent pearl hair, flowing cerulean-and-gold layered silk mantle, floating tri-elemental crystal ring',
    },
  },
  {
    coreJob: 'Summoner',
    branch: 'MYSTIC',
    combatRole: 'Spirit Commander',
    combatBaseClass: 'mage',
    defaultElement: 'Aether Spirit',
    secondaryClass: 'Pactbinder',
    specialization: 'Eidolon Caller',
    hybridClass: 'Astral Shepherd',
    evolutionClass: 'Mythic Pact Sovereign',
    male: {
      name: 'Orpheus',
      race: 'High Human',
      weapon: 'Grimoire of Eidolons',
      personality: 'Mysterious',
      visualDescription: 'Midnight hair, gold-trimmed navy ceremonial coat, floating glowing rune grimoire summoning azure spirit wisps',
    },
    female: {
      name: 'Celeste',
      race: 'Fae-Blooded',
      weapon: 'Astral Bell Staff',
      personality: 'Gentle',
      visualDescription: 'Pastel sky-blue twintails, starry indigo summoner gown with golden chimes, spirit bell staff',
    },
  },
  {
    coreJob: 'Enchanter',
    branch: 'MYSTIC',
    combatRole: 'Buff & Barrier Support',
    combatBaseClass: 'mage',
    defaultElement: 'Resonance Light',
    secondaryClass: 'Runesmith',
    specialization: 'Harmonic Weaver',
    hybridClass: 'Aegis Bard',
    evolutionClass: 'Grand Harmonic Maestro',
    male: {
      name: 'Julian',
      race: 'Human Noble',
      weapon: 'Runic Astrolabe Wand',
      personality: 'Articulate',
      visualDescription: 'Honey-blonde hair, tailored cobalt and white noble doublet, spinning golden astrolabe wand',
    },
    female: {
      name: 'Melody',
      race: 'Sylph',
      weapon: 'Resonance Harp-Staff',
      personality: 'Radiant',
      visualDescription: 'Rose-gold wavy hair, flowing sapphire-and-ivory silk dress, gilded harp-shaped magic staff',
    },
  },

  // DIVINE (4)
  {
    coreJob: 'Priest',
    branch: 'DIVINE',
    combatRole: 'Sacred Healer',
    combatBaseClass: 'mage',
    defaultElement: 'Holy Light',
    secondaryClass: 'Cleric',
    specialization: 'Luminous Bishop',
    hybridClass: 'Seraphic Mender',
    evolutionClass: 'Pontiff of Dawn',
    male: {
      name: 'Lucian',
      race: 'Human',
      weapon: 'Suncrest Cenotaph Staff',
      personality: 'Compassionate',
      visualDescription: 'Soft platinum hair, white and royal-blue vestments edged in gleaming gold, radiant sunburst staff',
    },
    female: {
      name: 'Aria',
      race: 'Human',
      weapon: 'Winged Dawn Scepter',
      personality: 'Kindhearted',
      visualDescription: 'Warm ivory hair, cathedral blue-and-white ceremonial robes with golden wing motifs, luminous dawn staff',
    },
  },
  {
    coreJob: 'Paladin',
    branch: 'DIVINE',
    combatRole: 'Holy Vanguard',
    combatBaseClass: 'swordsman',
    defaultElement: 'Radiant Light',
    secondaryClass: 'Crusader',
    specialization: 'Dawnblade Templar',
    hybridClass: 'Solar Justiciar',
    evolutionClass: 'Archangel Vanguard',
    male: {
      name: 'Gideon',
      race: 'Human',
      weapon: 'Sunforged Claymore',
      personality: 'Steadfast',
      visualDescription: 'Golden-blonde cropped hair, gleaming white-and-gold templar armor over sapphire tunic, radiant sun blade',
    },
    female: {
      name: 'Isolde',
      race: 'Celestial-Born',
      weapon: 'Dawnbreaker Warblade',
      personality: 'Noble',
      visualDescription: 'Luminous blonde hair, white-gold wing-crested breastplate and blue skirt armor, glowing solar greatsword',
    },
  },
  {
    coreJob: 'Oracle',
    branch: 'DIVINE',
    combatRole: 'Prophetic Controller',
    combatBaseClass: 'mage',
    defaultElement: 'Starlight',
    secondaryClass: 'Seer',
    specialization: 'Star-Prophet',
    hybridClass: 'Celestial Diviner',
    evolutionClass: 'Sovereign of Fate',
    male: {
      name: 'Theron',
      race: 'Astral Elf',
      weapon: 'Floating Halo Mirrors',
      personality: 'Serene',
      visualDescription: 'White-silver long hair, blindfold-visor rune headband, starry blue-gold oracle robes, orbiting golden mirrors',
    },
    female: {
      name: 'Selene',
      race: 'Moon-Elf',
      weapon: 'Crescent Moon Astrolabe',
      personality: 'Ethereal',
      visualDescription: 'Silver-lavender hair, crescent gold tiara, translucent twilight-blue oracle vestments, moon astrolabe',
    },
  },
  {
    coreJob: 'Saint',
    branch: 'DIVINE',
    combatRole: 'Sanctuary Exemplar',
    combatBaseClass: 'mage',
    defaultElement: 'Pure Radiance',
    secondaryClass: 'Lightbearer',
    specialization: 'Halo Paragon',
    hybridClass: 'Astral Seraph',
    evolutionClass: 'Ascended Luminarch',
    male: {
      name: 'Gabriel',
      race: 'Aasimar',
      weapon: 'Seraphic Feather Rod',
      personality: 'Benevolent',
      visualDescription: 'Radiant golden-white hair, luminous blue-and-ivory sanctuary cloak, golden halo behind head, winged staff',
    },
    female: {
      name: 'Evangeline',
      race: 'Aasimar',
      weapon: 'Aureole Banner-Staff',
      personality: 'Pure',
      visualDescription: 'Flowing pearl-white hair, regal gold-and-sapphire cathedral dress, radiant translucent light wings, banner staff',
    },
  },

  // DARK (4)
  {
    coreJob: 'Dark Knight',
    branch: 'DARK',
    combatRole: 'Abyssal Bruiser',
    combatBaseClass: 'swordsman',
    defaultElement: 'Abyssal Shadow',
    secondaryClass: 'Dreadblade',
    specialization: 'Eclipse Knight',
    hybridClass: 'Void Cavalier',
    evolutionClass: 'Abyssal Sovereign',
    male: {
      name: 'Malakor',
      race: 'Fallen Knight',
      weapon: 'Obsidian Soulblade',
      personality: 'Brooding',
      visualDescription: 'Jet-black spiky hair, obsidian and gold-spiked dark plate armor with violet rune cracks, massive shadow blade',
    },
    female: {
      name: 'Morgana',
      race: 'Dusk-Human',
      weapon: 'Eclipse Greatsword',
      personality: 'Commanding',
      visualDescription: 'Raven-black hair with crimson highlights, dark indigo-and-gold spiked armor, glowing violet-edged greatsword',
    },
  },
  {
    coreJob: 'Necromancer',
    branch: 'DARK',
    combatRole: 'Soul Conjurer',
    combatBaseClass: 'mage',
    defaultElement: 'Soul / Frost',
    secondaryClass: 'Bone-Weaver',
    specialization: 'Wraith Lord',
    hybridClass: 'Lich Arcanist',
    evolutionClass: 'Grand Soul Monarch',
    male: {
      name: 'Vaelen',
      race: 'Dusk Elf',
      weapon: 'Phylactery Lantern Staff',
      personality: 'Calculating',
      visualDescription: 'Pale ash hair, high-collared midnight-navy and gold necromancer cloak, glowing teal soul-lantern staff',
    },
    female: {
      name: 'Lilith',
      race: 'Shadow-Elf',
      weapon: 'Astral Skull Scepter',
      personality: 'Enigmatic',
      visualDescription: 'Long silver-black hair, gothic cobalt-and-gold laced gown, cyan soulfire wisp scepter',
    },
  },
  {
    coreJob: 'Reaper',
    branch: 'DARK',
    combatRole: 'Execution Striker',
    combatBaseClass: 'swordsman',
    defaultElement: 'Phantom Void',
    secondaryClass: 'Harvester',
    specialization: 'Phantom Scythe',
    hybridClass: 'Crimson Wraith',
    evolutionClass: 'Deathless Harvester',
    male: {
      name: 'Thanatos',
      race: 'Revenant',
      weapon: 'Moon-Crescent Scythe',
      personality: 'Taciturn',
      visualDescription: 'Silver-streaked dark hair, tattered navy cloak with golden clasps, towering glowing crescent war scythe',
    },
    female: {
      name: 'Nyx',
      race: 'Shadow-Kin',
      weapon: 'Eclipse Twin Scythe',
      personality: 'Ruthless',
      visualDescription: 'Midnight-violet twin braids, sleek dark-blue and gold reaper bodysuit, radiant purple crescent scythe',
    },
  },
  {
    coreJob: 'Warlock',
    branch: 'DARK',
    combatRole: 'Hex & Curse Mage',
    combatBaseClass: 'mage',
    defaultElement: 'Void Flame',
    secondaryClass: 'Hexbinder',
    specialization: 'Nether Scholar',
    hybridClass: 'Chaos Thaumaturge',
    evolutionClass: 'Voidstar Archmage',
    male: {
      name: 'Dorian',
      race: 'Tiefling-Kin',
      weapon: 'Void-Orb Tome & Rod',
      personality: 'Ambitious',
      visualDescription: 'Swept dark plum hair, subtle curved horns, regal navy-gold warlock trench coat, burning violet void orb',
    },
    female: {
      name: 'Circe',
      race: 'Demon-Blooded',
      weapon: 'Hexfire Caduceus',
      personality: 'Alluring',
      visualDescription: 'Wavy plum-crimson hair, dark sapphire-and-gold corseted mage dress, twin-serpent hex staff',
    },
  },

  // HYBRID (4)
  {
    coreJob: 'Spellblade',
    branch: 'HYBRID',
    combatRole: 'Arcane Melee Hybrid',
    combatBaseClass: 'swordsman',
    defaultElement: 'Azure Arcane',
    secondaryClass: 'Runeblade',
    specialization: 'Aether Fencer',
    hybridClass: 'Sword-Magus',
    evolutionClass: 'Astral Grand Fencer',
    male: {
      name: 'Corvin',
      race: 'Half-Elf',
      weapon: 'Rune-Edge Rapier & Focus',
      personality: 'Suave',
      visualDescription: 'Cobalt-tinted silver hair, asymmetric blue-and-gold fencer mantle, glowing sapphire rune rapier',
    },
    female: {
      name: 'Estelle',
      race: 'Half-Elf',
      weapon: 'Crystal Spell-Sabre',
      personality: 'Clever',
      visualDescription: 'Cerulean-tipped blonde hair, dual-layered mage-knight blue tunic with gold trim, crystalline sabre',
    },
  },
  {
    coreJob: 'Dragon Knight',
    branch: 'HYBRID',
    combatRole: 'Draconic Aerial Vanguard',
    combatBaseClass: 'swordsman',
    defaultElement: 'Draconic Flame',
    secondaryClass: 'Wyrmrider',
    specialization: 'Scalebreaker',
    hybridClass: 'Pyre Dragoon',
    evolutionClass: 'Sovereign Dragonlord',
    male: {
      name: 'Draven',
      race: 'Dragonkin',
      weapon: 'Wyrmfang Greatlance',
      personality: 'Proud',
      visualDescription: 'Crimson-gold hair, dragon-horned cobalt-and-gold scale armor, blazing draconic lance-blade',
    },
    female: {
      name: 'Tiamara',
      race: 'Dragonkin',
      weapon: 'Astral Wyrm-Claymore',
      personality: 'Fierce',
      visualDescription: 'Silver-crimson hair, translucent dragon horns, sapphire-gold draconic scale armor, glowing dragonbone claymore',
    },
  },
  {
    coreJob: 'Chronomancer',
    branch: 'HYBRID',
    combatRole: 'Tempo & Control Specialist',
    combatBaseClass: 'mage',
    defaultElement: 'Chronos Gold',
    secondaryClass: 'Time-Weaver',
    specialization: 'Aion Scholar',
    hybridClass: 'Paradox Keeper',
    evolutionClass: 'Eternal Clockwork Sage',
    male: {
      name: 'Chronos',
      race: 'Astral Human',
      weapon: 'Golden Time-Wheel Staff',
      personality: 'Analytical',
      visualDescription: 'Platinum hair, sapphire-and-gold astronomer coat, giant spinning clockwork gear halo and hourglass staff',
    },
    female: {
      name: 'Aeon',
      race: 'Astral Human',
      weapon: 'Celestial Hourglass Rod',
      personality: 'Poised',
      visualDescription: 'Sky-blue hair pinned with gold clockwork gears, ornate navy chronomancer dress, luminous hourglass rod',
    },
  },
  {
    coreJob: 'Soul Weaver',
    branch: 'HYBRID',
    combatRole: 'Spirit & Thread Tactician',
    combatBaseClass: 'archer',
    defaultElement: 'Spirit Threads',
    secondaryClass: 'Fate Spinner',
    specialization: 'Aether Threader',
    hybridClass: 'Phantom Puppeteer',
    evolutionClass: 'Astral Tapestry Monarch',
    male: {
      name: 'Soren',
      race: 'Spirit-Kin',
      weapon: 'Luminous Soul-Needles',
      personality: 'Calm',
      visualDescription: 'Indigo hair, flowing midnight-blue and gold silk coat, glowing cyan spirit threads linking floating astral needles',
    },
    female: {
      name: 'Iris',
      race: 'Spirit-Kin',
      weapon: 'Astral Silk Loom-Blades',
      personality: 'Graceful',
      visualDescription: 'Iridescent lavender hair, sapphire-and-gold dancer mantle, floating golden thread rings and crystal needles',
    },
  },
];

// Map existing core images & Batch 1 generated images cleanly using root-relative asset paths
const STATIC_ASSET_BY_ID: Record<string, string> = {
  'core-swordsman-male': '/src/assets/images/swordsman_chibi_art_1795998757755.jpg',
  'core-swordsman-female': '/src/assets/images/swordsman_female_hero_1796035285309.jpg',
  'core-archer-male': '/src/assets/images/archer_male_hero_1796035286775.jpg',
  'core-archer-female': '/src/assets/images/archer_chibi_art_1795998758536.jpg',
  'core-mage-male': '/src/assets/images/mage_chibi_art_1795998759294.jpg',
  'core-mage-female': '/src/assets/images/mage_female_hero_1796035287257.jpg',
  'roster-knight-male': '/src/assets/images/knight_male_cedric_1796036332834.jpg',
  'roster-knight-female': '/src/assets/images/knight_female_seraphina_1796036334189.jpg',
  'roster-berserker-male': '/src/assets/images/berserker_male_ragnar_1796036335342.jpg',
  'roster-lancer-female': '/src/assets/images/lancer_female_lyra_1796036334706.jpg',
};

export function createDefaultSkillTree(params: {
  coreJob: string;
  element: string;
  weapon: string;
  combatBaseClass: CombatBaseClass;
}): FactorySkill[] {
  const { coreJob, element, weapon, combatBaseClass } = params;
  const isMelee = combatBaseClass === 'swordsman';
  const isRanged = combatBaseClass === 'archer';

  return [
    {
      code: 'SK-01',
      branchLabel: 'BASIC',
      name: `${coreJob} ${isMelee ? 'Cleave' : isRanged ? 'Volley' : 'Bolt'}`,
      mpCost: 0,
      cooldownSec: 0.26,
      powerMultiplier: 1.0,
      effectType: isMelee ? 'melee_arc' : 'projectile',
      description: `Strikes directly ahead with ${weapon}, dealing crisp ${element} damage.`,
      autoBattlerCompatible: true,
    },
    {
      code: 'SK-02',
      branchLabel: 'ACTIVE',
      name: `${element} Surge`,
      mpCost: 14,
      cooldownSec: 2.4,
      powerMultiplier: 1.85,
      effectType: 'burst_aoe',
      description: `Channels focused ${element} energy for a piercing forward burst.`,
      autoBattlerCompatible: true,
    },
    {
      code: 'SK-03',
      branchLabel: 'PASSIVE',
      name: `${coreJob} Resonance`,
      mpCost: 0,
      cooldownSec: 0,
      powerMultiplier: 1.15,
      effectType: 'passive_aura',
      description: `Permanently reinforces ${element} affinity (+12% crit & guard stability).`,
      autoBattlerCompatible: true,
    },
    {
      code: 'SK-04',
      branchLabel: 'COMBO',
      name: `Twin ${coreJob} Cadence`,
      mpCost: 20,
      cooldownSec: 4.5,
      powerMultiplier: 2.35,
      effectType: 'combo_chain',
      description: `Chains three rapid ${weapon} strikes that build combo stacks.`,
      autoBattlerCompatible: true,
    },
    {
      code: 'SK-05',
      branchLabel: 'ULTIMATE',
      name: `Astral ${coreJob} Cataclysm`,
      mpCost: 35,
      cooldownSec: 11.0,
      powerMultiplier: 4.7,
      effectType: 'ultimate_cinematic',
      description: `Summons Chibi overdrive fury unleashing colossal ${element} devastation.`,
      autoBattlerCompatible: true,
    },
    {
      code: 'SK-06',
      branchLabel: 'SYNCHRO',
      name: `Arcanum ${element} Link`,
      mpCost: 24,
      cooldownSec: 9.0,
      powerMultiplier: 2.9,
      effectType: 'synchro_resonance',
      description: `Synchronizes ally resonance to amplify party ATK and shield recovery.`,
      autoBattlerCompatible: true,
    },
  ];
}

function statsForBranch(branch: ProfessionBranch, gender: 'male' | 'female') {
  const baseByBranch: Record<ProfessionBranch, { hp: number; mp: number; atk: number; def: number; spd: number }> = {
    WARRIOR: { hp: 145, mp: 75, atk: 29, def: 24, spd: 105 },
    RANGER: { hp: 112, mp: 92, atk: 28, def: 16, spd: 136 },
    MYSTIC: { hp: 102, mp: 130, atk: 32, def: 14, spd: 114 },
    DIVINE: { hp: 124, mp: 118, atk: 26, def: 20, spd: 110 },
    DARK: { hp: 118, mp: 112, atk: 33, def: 17, spd: 120 },
    HYBRID: { hp: 128, mp: 105, atk: 30, def: 19, spd: 124 },
  };
  const b = baseByBranch[branch];
  return {
    hp: b.hp + (gender === 'male' ? 6 : 0),
    mp: b.mp + (gender === 'female' ? 6 : 0),
    atk: b.atk,
    def: b.def + (gender === 'male' ? 1 : 0),
    spd: b.spd + (gender === 'female' ? 4 : 0),
  };
}

export function buildInitial48Roster(): CharacterRecord[] {
  const now = '2026-11-30T03:00:00.000Z';
  const records: CharacterRecord[] = [];
  let seq = 0;

  for (const prof of PROFESSION_CATALOG) {
    for (const gender of ['male', 'female'] as const) {
      seq += 1;
      const slug = prof.coreJob.toLowerCase().replace(/\s+/g, '-');
      const isExistingCore =
        prof.coreJob === 'Swordsman' || prof.coreJob === 'Archer' || prof.coreJob === 'Mage';
      const id = isExistingCore ? `core-${slug}-${gender}` : `roster-${slug}-${gender}`;
      const info = prof[gender];
      const staticImage = STATIC_ASSET_BY_ID[id] ?? null;
      const skillTree = createDefaultSkillTree({
        coreJob: prof.coreJob,
        element: prof.defaultElement,
        weapon: info.weapon,
        combatBaseClass: prof.combatBaseClass,
      });

      const isPreGenerated = Boolean(staticImage);

      records.push({
        id,
        name: info.name,
        gender,
        race: info.race,
        branch: prof.branch,
        coreJob: prof.coreJob,
        secondaryClass: prof.secondaryClass,
        specialization: prof.specialization,
        hybridClass: prof.hybridClass,
        evolutionClass: prof.evolutionClass,
        combatRole: prof.combatRole,
        combatBaseClass: prof.combatBaseClass,
        weapon: info.weapon,
        element: prof.defaultElement,
        personality: info.personality,
        visualDescription: info.visualDescription,
        stats: statsForBranch(prof.branch, gender),
        skillTree,
        ultimate: skillTree[4].name,
        synchroAbility: skillTree[5].name,
        evolutionPath: [
          prof.coreJob,
          prof.specialization,
          prof.hybridClass,
          prof.evolutionClass,
        ],
        imageAssetRef: staticImage,
        variantAssets: staticImage ? { full_body: staticImage } : {},
        generationStatus: isPreGenerated ? 'generated' : 'queued',
        approvalStatus: isPreGenerated ? 'approved' : 'pending',
        integratedInGame: isPreGenerated,
        isCoreRoster: true,
        isAutonomousRandom: false,
        batchIndex: Math.ceil(seq / 4),
        qualityReport: isPreGenerated
          ? {
              score: 96,
              duplicateRisk: 'none',
              styleCompliance: true,
              issues: [],
              inspectorNotes: 'Verified core/Batch-1 hero artwork matching Sonic Arcanum Blue & Gold style guide.',
              checkedAt: now,
            }
          : undefined,
        lastError: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return records;
}
