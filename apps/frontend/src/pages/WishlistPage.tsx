import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { ProductGrid } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/features/wishlist/hooks";
import { usePageTitle } from "@/lib/usePageTitle";

export default function WishlistPage() {
  usePageTitle("Хадгалсан бараа");
  const { data, isPending } = useWishlist();

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
      <h1 className="text-[30px] font-semibold tracking-[-0.03em] sm:text-[40px]">Хадгалсан бараа</h1>
      {data && data.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <Heart className="size-10 text-muted" strokeWidth={1.5} aria-hidden />
          <p className="mt-5 text-lg font-semibold">Хадгалсан бараа алга</p>
          <p className="mt-1 max-w-sm text-muted">Барааны зүрхэн тэмдэг дээр дарж дараа харахаар хадгална.</p>
          <Button asChild className="mt-8">
            <Link to="/">Бараа үзэх</Link>
          </Button>
        </div>
      ) : (
        <ProductGrid className="mt-8" products={data} loading={isPending} skeletonCount={4} />
      )}
    </div>
  );
}
