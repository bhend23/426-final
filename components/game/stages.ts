/** How drunk you are after each of the 7 drinks. */
export const STAGES = [
  { name: "Sober", milestone: "" },
  { name: "Buzzed", milestone: "you love this song" },
  { name: "Tipsy", milestone: "you tell the bartender your whole life" },
  { name: "Loud", milestone: "you start a chant" },
  { name: "Drunk", milestone: "you text your ex" },
  { name: "Sloppy", milestone: "you lose a shoe" },
  { name: "Wasted", milestone: "you fight the jukebox" },
  { name: "Blackout", milestone: "you remember none of this" },
];
export const DRINKS = STAGES.length - 1;
