import type { IconName } from "@/lib/icons";

/** The words and labels around the content: windows, marquee, stickers, badges. */
export const sections: { id: string; label: string; file: string; icon: IconName }[] = [
  { id: "story", label: "Story", file: "story.txt", icon: "text" },
  { id: "projects", label: "Projects", file: "projects.exe", icon: "exe" },
  { id: "demo", label: "Live demo", file: "rep_counter.exe", icon: "dumbbell" },
  { id: "notes", label: "Notes", file: "notes.doc", icon: "notes" },
  { id: "contact", label: "Contact", file: "guestbook", icon: "book" },
];

/** Each line break starts a new line of chrome. */
export const fullName = "PRITHIKASHRI\nKANNAN";
export const pitch = "AI engineer building things real people use.";
export const now = "I build speech and language AI at Toku.";
export const offDuty = "Off the clock, I love to travel, gym and bake.";

export const marquee = ["AI that just works", "Speech and language", "Models that run on your phone", "An LLM that says why", "Fresh cookies"];
export const badges = [
  ["best viewed", "with curiosity"],
  ["runs on", "cookies"],
  ["made with", "ML"],
  ["est.", "2026"],
];
export const boot = [
  ["speech models", "OK"],
  ["language models", "OK"],
  ["rep counter", "OK"],
  ["cookies", "in the oven"],
];
