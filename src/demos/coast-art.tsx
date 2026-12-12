import { FlyingLetter, PostageStamp } from "@/components/ui/coast-art";

export default function CoastArtDemo() {
  return (
    <div className="grid justify-items-center gap-6">
      <FlyingLetter className="w-24" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(["letter", "lighthouse", "terminal", "coin", "desktop", "lock"] as const).map((motif) => (
          <PostageStamp key={motif} motif={motif} className="w-28 max-w-full" />
        ))}
      </div>
    </div>
  );
}
