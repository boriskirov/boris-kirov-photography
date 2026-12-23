import OsImageCollection from "../components/os/OsImageCollection";
import OsShell from "../components/os/OsShell";
import { INDEX_IMAGES } from "../lib/index-images";

export default function Home() {
  return (
    <OsShell
      title="Index"
      description="Photography & videography"
      initialViewMode="grid"
      chrome={{
        title: "Index",
        showViewToggle: true,
      }}
    >
      <OsImageCollection images={INDEX_IMAGES} mode="random" />
    </OsShell>
  );
}
