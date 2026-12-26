import { INK, paths, type IconName } from "@/lib/icons";

export const PixelIcon = ({ name, size = 32 }: { name: IconName; size?: number }) => (
  <svg className="px" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
    {paths(name).map(([ink, d]) => (
      <path key={ink} fill={INK[ink]} d={d} />
    ))}
  </svg>
);
