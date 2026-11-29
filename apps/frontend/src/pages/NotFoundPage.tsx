import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/lib/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Хуудас олдсонгүй");
  return (
    <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <p className="text-[96px] font-semibold leading-none tracking-[-0.06em] text-surface-2">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Энэ хуудас олдсонгүй</h1>
      <p className="mt-2 text-muted">Хаяг буруу бичигдсэн эсвэл хуудас устгагдсан байж магадгүй.</p>
      <Button asChild className="mt-8">
        <Link to="/">Нүүр хуудас руу очих</Link>
      </Button>
    </div>
  );
}
