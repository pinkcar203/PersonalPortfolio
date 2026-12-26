/** Pixel icons, drawn on a 16×16 grid. One letter is one pixel; a dot is empty. */
export const INK: Record<string, string> = {
  k: "#120e24",
  p: "#5b34b0",
  l: "#c4b5fd",
  c: "#67e8f9",
  w: "#f3f0ff",
  s: "#8f86ad",
  y: "#fcea5c",
  b: "#c98a45",
  d: "#5a2d16",
};

export const icons = {
  text: `
..kkkkkkkkk.....
..kwwwwwwwkk....
..kwwwwwwwkwk...
..kwppppwwkwwk..
..kwwwwwwwkkkk..
..kwwwwwwwwwwk..
..kwppppppppwk..
..kwwwwwwwwwwk..
..kwppppppwwwk..
..kwwwwwwwwwwk..
..kwppppppppwk..
..kwwwwwwwwwwk..
..kwppppwwwwwk..
..kwwwwwwwwwwk..
..kkkkkkkkkkkk..
................`,
  exe: `
................
kkkkkkkkkkkkkkkk
kllllllllllkwkwk
kllllllllllkkkkk
kkkkkkkkkkkkkkkk
kwwwwwwwwwwwwwwk
kwwwwwwwwwwwwwwk
kwwpwwwwwwwwwwwk
kwwppwwwwwwwwwwk
kwwpppwwwccccwwk
kwwppwwwwwwwwwwk
kwwpwwwwwccccwwk
kwwwwwwwwwwwwwwk
kwwwwwwwwwwwwwwk
kkkkkkkkkkkkkkkk
................`,
  notes: `
................
..kkkkkkkkkkkk..
.kslslslslslslk.
.kkkkkkkkkkkkkk.
.kyyyyyyyyyyyyk.
.kyyyyyyyyyyyyk.
.kykkkkkkkkkyyk.
.kyyyyyyyyyyyyk.
.kykkkkkkkyyyyk.
.kyyyyyyyyyyyyk.
.kykkkkkkkkkyyk.
.kyyyyyyyyyyyyk.
.kyyyyyyyyykkkk.
.kyyyyyyyyykwk..
.kkkkkkkkkkkk...
................`,
  book: `
................
.kkkkkk..kkkkkk.
kcwwwwwkkwwwwwck
kcwwwwwwwwwwwwck
kcwppppwwppppwck
kcwwwwwwwwwwwwck
kcwppppwwppppwck
kcwwwwwwwwwwwwck
kcwppppwwppwwwck
kcwwwwwwwwwwwwck
kcwwwwwwwwwwwwck
kcwwwwwwwwwwwwck
kcccccckkcccccck
.kkkkkkcckkkkkk.
.......kk.......
................`,
  dumbbell: `
................
................
................
..kk........kk..
.kppk......kppk.
kkplk......kplkk
kpplk......kplpk
kpplkkkkkkkkplpk
kpplkllllllkplpk
kpplkkkkkkkkplpk
kpplk......kplpk
kkplk......kplkk
.kppk......kppk.
..kk........kk..
................
................`,
  plane: `
.......kk.......
......kwwk......
......kcck......
......kwwk......
......kwwk......
.....kkwwkk.....
...kkllwwllkk...
.kkllllwwllllkk.
klllllkwwklllllk
kkkkkk.kwwkkkkkk
......kwwk......
......kwwk......
.....kkwwkk.....
....klllwllk....
....kkkkkkkk....
................`,
  cookie: `
................
.....kkkkkk.....
...kkbbbbbbkk...
..kbbbbddbbbbk..
..kbddbddbbbbk..
.kbbddbbbbbddbk.
.kbbbbbbbbbddbk.
.kbbbbbddbbbbbk.
.kbddbbddbbbbbk.
.kbddbbbbbbddbk.
.kbbbbbbbbbddbk.
..kbbbddbbbbbk..
..kbbbddbbbbbk..
...kkbbbbbbkk...
.....kkkkkk.....
................`,
  star: `
................
.......cc.......
.......cc.......
......cwwc......
......cwwc......
.....cwwwwc.....
...ccwwwwwwcc...
.ccwwwwwwwwwwcc.
.ccwwwwwwwwwwcc.
...ccwwwwwwcc...
.....cwwwwc.....
......cwwc......
......cwwc......
.......cc.......
.......cc.......
................`,
  sound: `
................
.......kk.......
......klk....c..
.....kllk.....c.
kkkkklllk..c..c.
klllllllk...c..c
klllllllk...c..c
klllllllk...c..c
klllllllk...c..c
klllllllk...c..c
kkkkklllk..c..c.
.....kllk.....c.
......klk....c..
.......kk.......
................
................`,
  sun: `
.......yy.......
.......yy.......
..yy........yy..
..yy.kkkkkk.yy..
....kyyyyyyk....
...kyyyyyyyyk...
...kyyyyyyyyk...
yy.kyyyyyyyyk.yy
yy.kyyyyyyyyk.yy
...kyyyyyyyyk...
...kyyyyyyyyk...
....kyyyyyyk....
..yy.kkkkkk.yy..
..yy........yy..
.......yy.......
.......yy.......`,
  case: `
................
................
.....kkkkkk.....
....kk....kk....
....kk....kk....
.kkkkkkkkkkkkkk.
.klllllllllllpk.
.klllllllllllpk.
.klllllyylllppk.
.kkkkkkyykkkkkk.
.klllllyylllppk.
.klllllllllllpk.
.kppppppppppppk.
.kkkkkkkkkkkkkk.
................
................`,
  power: `
................
.......ss.......
.......ss.......
...ss..ss..ss...
..sss..ss..sss..
.sss...ss...sss.
.ss....ss....ss.
ss.....ss.....ss
ss............ss
ss............ss
ss............ss
.ss..........ss.
.sss........sss.
..ssss....ssss..
....ssssssss....
......ssss......`,
} as const;

export type IconName = keyof typeof icons;
export const rows = (name: IconName) => icons[name].trim().split("\n");

/** Horizontal runs of one colour, as SVG path data per colour. */
export function paths(name: IconName) {
  const out: Record<string, string> = {};
  rows(name).forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const ink = row[x];
      let end = x + 1;
      while (row[end] === ink) end++;
      if (ink !== ".") out[ink] = `${out[ink] ?? ""}M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  });
  return Object.entries(out);
}
