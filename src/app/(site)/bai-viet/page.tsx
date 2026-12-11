import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { posts } from "@/content/site";

export const metadata = { title: "Bài viết" };

export default function PostsPage() {
  return (
    <>
      <PageHeader title="Bài viết" lede="Ghi chú ngắn cho học viên và phụ huynh." />
      <div className="space-y-4">
        {posts.map((post) => (
          <article key={post.slug} className="rounded-xl border border-line bg-card p-5">
            <p className="text-xs text-muted">{post.date}</p>
            <h2 className="mt-2 font-serif text-2xl"><Link href={`/bai-viet/${post.slug}`}>{post.title}</Link></h2>
            <p className="mt-2 text-sm text-muted">{post.excerpt}</p>
          </article>
        ))}
      </div>
    </>
  );
}
