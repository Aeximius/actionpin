import Image from "next/image";
import { getPostBySlug } from "@/lib/markdown";
import markdownToHtml from "@/lib/markdownToHtml";
import Link from "next/link";
import Spacer from "@/components/shared/spacer";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export async function generateMetadata({ params }: any) {
  const data = await params;
  const post = getPostBySlug(data.slug, [
    "title",
    "author",
    "content",
    "metadata",
  ]);

  const siteName = process.env.SITE_NAME || "Your Site Name";
  const authorName = process.env.AUTHOR_NAME || "Your Author Name";

  if (post) {
    const metadata = {
      title: `${post.title || "Single Post Page"} | ${siteName}`,
      author: authorName,
      robots: {
        index: true,
        follow: true,
        nocache: true,
        googleBot: {
          index: true,
          follow: false,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
    };

    return metadata;
  } else {
    return {
      title: "Not Found",
      description: "No blog article has been found",
      author: authorName,
      robots: {
        index: false,
        follow: false,
        nocache: false,
        googleBot: {
          index: false,
          follow: false,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },
    };
  }
}

export default async function Post({ params }: any) {
  const data = await params;
  const post = getPostBySlug(data.slug, [
    "title",
    "author",
    "authorImage",
    "content",
    "coverImage",
    "date",
    "tag",
    "detail",
  ]);

  const content = await markdownToHtml(post.content || "");

  return (
    <>
      <section>
        <div className="max-w-7xl mx-auto w-full px-4 relative z-1">
          <div className="border-x border-b w-full 20 px-8 lg:px-12 py-10 flex flex-col justify-between items-start gap-6">
            <div className="flex group items-center gap-1">
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink render={<Link href="/#blogs" />}>Blog</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="max-w-[200px] truncate md:max-w-none">
                      {post.title}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-medium tracking-tighter relative ">
              <span className="bg-[linear-gradient(90deg,var(--foreground)_0%,var(--theme-primary)_100%)] bg-clip-text text-transparent">
                {post.title}
              </span>
            </h1>
          </div>
        </div>
      </section>
      <section className="relative">
        <div className="max-w-7xl mx-auto w-full px-4 flex flex-col gap-8">
          <div className="border-x w-full 20 p-8 lg:p-12">
            <div className="overflow-hidden mb-8">
              <Image
                src={post.coverImage}
                alt="image"
                width={1170}
                height={500}
                style={{ height: "500px" }}
                className="w-full object-cover"
                quality={100}
              />
            </div>
            <div className="blog-details markdown max-w-5xl mx-auto">
              <div dangerouslySetInnerHTML={{ __html: content }}></div>
            </div>
          </div>
        </div>
      </section>
      <Spacer />
    </>
  );
}
