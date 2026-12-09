import { FavoritesList } from "@/components/favorites-list";
import { getProperties } from "@/lib/property-catalog";

export default async function FavoritesPage() {
  return <FavoritesList properties={await getProperties()} />;
}
