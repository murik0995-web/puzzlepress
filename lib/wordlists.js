/*
 * PuzzlePress — built-in themed word lists for word search books.
 * All words: uppercase A–Z only, 3–11 letters (fits the smallest 12×12 grid).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.PP = root.PP || {}; Object.assign(root.PP, factory()); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const WORD_LISTS = {
    animals: {
      label: "Animals",
      words: [
        "ELEPHANT", "GIRAFFE", "PENGUIN", "DOLPHIN", "KANGAROO", "LEOPARD",
        "HEDGEHOG", "SQUIRREL", "RACCOON", "OSTRICH", "FLAMINGO", "PANTHER",
        "GORILLA", "CHEETAH", "BUFFALO", "WALRUS", "IGUANA", "JAGUAR",
        "TOUCAN", "BEAVER", "FERRET", "MONKEY", "RABBIT", "TURTLE",
        "FALCON", "PARROT", "SPIDER", "LIZARD", "BADGER", "DONKEY",
        "COYOTE", "SALMON", "PELICAN", "OCTOPUS", "PANDA", "KOALA",
        "TIGER", "ZEBRA", "HYENA", "LLAMA", "OTTER", "SLOTH",
        "MOOSE", "BISON", "CAMEL", "SHARK", "WHALE", "EAGLE",
      ],
    },
    food: {
      label: "Food",
      words: [
        "SPAGHETTI", "PANCAKES", "AVOCADO", "BROCCOLI", "CINNAMON", "DUMPLING",
        "MEATBALL", "OMELETTE", "PRETZEL", "BURRITO", "CUPCAKE", "GRANOLA",
        "KETCHUP", "LASAGNA", "MUSTARD", "NOODLES", "OATMEAL", "POPCORN",
        "PUDDING", "SAUSAGE", "WAFFLE", "YOGURT", "BANANA", "BUTTER",
        "CARROT", "CELERY", "CHEESE", "CHERRY", "COFFEE", "GARLIC",
        "GINGER", "HONEY", "MANGO", "OLIVE", "ONION", "PEACH",
        "PICKLE", "POTATO", "PUMPKIN", "RADISH", "SALAD", "TOAST",
        "TOMATO", "TURNIP", "VANILLA", "WALNUT", "BAGEL", "DONUT",
      ],
    },
    travel: {
      label: "Travel",
      words: [
        "ADVENTURE", "BACKPACK", "BOARDING", "CURRENCY", "ITINERARY", "LANDMARK",
        "MOUNTAIN", "PASSPORT", "SOUVENIR", "SUITCASE", "AIRPORT", "BEACHES",
        "COMPASS", "CRUISE", "CUSTOMS", "EMBASSY", "EXPLORE", "HARBOR",
        "HOLIDAY", "JOURNEY", "LUGGAGE", "TOURIST", "VOYAGE", "CAMERA",
        "ISLAND", "JUNGLE", "MUSEUM", "RESORT", "SAFARI", "TICKET",
        "CANYON", "CASTLE", "DESERT", "GLACIER", "LAGOON", "TEMPLE",
        "ATLAS", "HOSTEL", "HOTEL", "MAP", "TRAIN", "FERRY",
        "FLIGHT", "BORDER", "VISA", "TRAIL", "CABIN", "COAST",
      ],
    },
    sports: {
      label: "Sports",
      words: [
        "BASKETBALL", "VOLLEYBALL", "BADMINTON", "CHAMPION", "MARATHON", "SPRINTER",
        "SWIMMING", "TRIATHLON", "WRESTLING", "ARCHERY", "ATHLETE", "BOWLING",
        "CRICKET", "CYCLING", "FENCING", "GYMNAST", "HOCKEY", "HURDLES",
        "JAVELIN", "KARATE", "REFEREE", "ROWING", "RUGBY", "SKIING",
        "SOCCER", "SURFING", "TENNIS", "TROPHY", "UMPIRE", "BOXING",
        "DIVING", "GOALIE", "HELMET", "MEDAL", "COACH", "COURT",
        "FIELD", "RELAY", "SCORE", "SKATE", "TEAM", "GOLF",
        "JUDO", "POLO", "RACE", "STADIUM", "WHISTLE", "PITCH",
      ],
    },
    christmas: {
      label: "Christmas",
      words: [
        "CANDLELIGHT", "DECORATION", "GINGERBREAD", "CELEBRATION", "MISTLETOE", "NUTCRACKER",
        "ORNAMENT", "REINDEER", "SNOWFLAKE", "STOCKING", "TRADITION", "WORKSHOP",
        "BLIZZARD", "CAROLERS", "CHESTNUT", "CHIMNEY", "FIREPLACE", "GARLAND",
        "HOLIDAY", "PRESENT", "SLEIGH", "TINSEL", "WREATH", "ANGEL",
        "COCOA", "COOKIE", "ELVES", "FROSTY", "HOLLY", "JINGLE",
        "JOLLY", "LIGHTS", "MERRY", "NORTH", "SANTA", "SCARF",
        "SNOWMAN", "STAR", "TREE", "GIFTS", "RIBBON", "WINTER",
        "FAMILY", "FEAST", "CANDY", "BELLS", "DECEMBER", "EGGNOG",
      ],
    },
    ocean: {
      label: "Ocean",
      words: [
        "LIGHTHOUSE", "SUBMARINE", "DRIFTWOOD", "JELLYFISH", "NAVIGATOR", "SEASHELL",
        "STARFISH", "TREASURE", "WHIRLPOOL", "ANCHOR", "BARNACLE", "CAPTAIN",
        "COMPASS", "CURRENT", "DOLPHIN", "HARPOON", "ISLAND", "LOBSTER",
        "MERMAID", "NARWHAL", "OCTOPUS", "PIRATE", "SAILOR", "SEAWEED",
        "SHIPWRECK", "SNORKEL", "STINGRAY", "TSUNAMI", "VOYAGE", "CORAL",
        "KRAKEN", "LAGOON", "MARLIN", "ORCA", "PEARL", "REEF",
        "SHARK", "SHORE", "TIDE", "WAVES", "WHALE", "YACHT",
        "BUOY", "CRAB", "FOAM", "GULL", "KELP", "SAND",
      ],
    },
    space: {
      label: "Space",
      words: [
        "ASTRONAUT", "SPACECRAFT", "ASTEROID", "ATMOSPHERE", "BLACKHOLE", "COSMONAUT",
        "EQUINOX", "GALAXY", "GRAVITY", "JUPITER", "MERCURY", "METEOR",
        "NEBULA", "NEPTUNE", "ORBITER", "PLANET", "PULSAR", "QUASAR",
        "ROCKET", "SATURN", "STATION", "SUNSPOT", "TELESCOPE", "URANUS",
        "COMET", "COSMOS", "CRATER", "EARTH", "ECLIPSE", "LAUNCH",
        "LUNAR", "MARS", "MOON", "NOVA", "ORBIT", "PROBE",
        "SOLAR", "STARS", "VENUS", "APOLLO", "COSMIC", "VACUUM",
        "ALIEN", "DWARF", "FLARE", "LIGHT", "TITAN", "PLUTO",
      ],
    },
    garden: {
      label: "Garden",
      words: [
        "BUTTERFLY", "GREENHOUSE", "SCARECROW", "SUNFLOWER", "WHEELBARROW", "BIRDBATH",
        "BLOSSOM", "COMPOST", "DAFFODIL", "FOUNTAIN", "GERANIUM", "HARVEST",
        "LAVENDER", "MARIGOLD", "ORCHARD", "PERENNIAL", "SEEDLING", "SPRINKLER",
        "TRELLIS", "TULIP", "WATERING", "BAMBOO", "BASIL", "BEETLE",
        "CACTUS", "CLOVER", "DAISY", "FERN", "FLOWER", "HEDGE",
        "IVY", "LILY", "MEADOW", "MULCH", "NECTAR", "PANSY",
        "PEONY", "PETAL", "POLLEN", "PRUNE", "ROSES", "SHOVEL",
        "SOIL", "SPADE", "THORN", "VINE", "WEEDS", "WORM",
      ],
    },
    music: {
      label: "Music",
      words: [
        "ACCORDION", "CLARINET", "CONDUCTOR", "HARMONICA", "ORCHESTRA", "SAXOPHONE",
        "SYMPHONY", "TROMBONE", "XYLOPHONE", "ACOUSTIC", "BARITONE", "COMPOSER",
        "CONCERT", "FESTIVAL", "KEYBOARD", "MAESTRO", "RECITAL", "SOPRANO",
        "TRUMPET", "UKULELE", "VIOLIN", "WHISTLE", "BALLAD", "CHORUS",
        "FIDDLE", "GUITAR", "MELODY", "RHYTHM", "SINGER", "TEMPO",
        "BANJO", "CELLO", "CHOIR", "DRUMS", "FLUTE", "GENRE",
        "LYRICS", "OPERA", "ORGAN", "PIANO", "SCALE", "SOLO",
        "SONG", "TUNE", "VERSE", "VOCAL", "CHORD", "NOTES",
      ],
    },
    halloween: {
      label: "Halloween",
      words: [
        "CANDLESTICK", "GRAVEYARD", "HALLOWEEN", "NIGHTMARE", "SCARECROW", "SKELETON",
        "TARANTULA", "TOMBSTONE", "WEREWOLF", "BROOMSTICK", "CAULDRON", "COBWEB",
        "COSTUME", "GHOULISH", "HAUNTED", "LANTERN", "MONSTER", "MUMMY",
        "PHANTOM", "POTION", "PUMPKIN", "SPECTER", "SPIDER", "VAMPIRE",
        "WITCH", "WIZARD", "ZOMBIE", "BATS", "BONES", "CANDY",
        "CREEPY", "CRYPT", "FANGS", "GHOST", "GOBLIN", "MASK",
        "MIDNIGHT", "OCTOBER", "OWL", "RAVEN", "SCARY", "SHADOW",
        "SPELL", "SPOOKY", "TREAT", "TRICK", "CACKLE", "EERIE",
      ],
    },
  };

  /** Ordered theme keys for UI dropdowns and the "mix" mode. */
  const THEME_KEYS = Object.keys(WORD_LISTS);

  return { WORD_LISTS: WORD_LISTS, THEME_KEYS: THEME_KEYS };
});
