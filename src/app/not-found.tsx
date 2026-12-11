import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-serif text-3xl">Không thấy trang</h1>
      <Link href="/" className="mt-4 inline-block text-teal">Về trang chủ</Link>
    </div>
  );
}
