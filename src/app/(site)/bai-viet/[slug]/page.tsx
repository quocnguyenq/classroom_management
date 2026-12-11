import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { findPost } from "@/content/site";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = findPost(slug);
  return { title: post?.title ?? "Bài viết" };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) notFound();
  return (
    <>
      <PageHeader title={post.title} lede={post.date} />
      <div className="max-w-2xl space-y-4 text-sm leading-7">
        {post.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </>
  );
}
