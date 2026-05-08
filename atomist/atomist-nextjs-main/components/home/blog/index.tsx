import { getAllPosts } from "@/lib/markdown";
import BlogContent from "./blog-content";

interface Blog {
    title: string;
    date: string;
    excerpt: string;
    coverImage: string;
    slug: string;
    detail: string;
    tag: string;
}

const Blog = () => {
    const rawPosts = getAllPosts([
        "title",
        "date",
        "excerpt",
        "coverImage",
        "slug",
        "detail",
        "tag",
    ]);

    const posts: Blog[] = rawPosts.map((item: any) => ({
        title: typeof item.title === "string" ? item.title : String(item.title),
        date: typeof item.date === "string" ? item.date : String(item.date),
        excerpt: typeof item.excerpt === "string" ? item.excerpt : String(item.excerpt),
        coverImage: typeof item.coverImage === "string" ? item.coverImage : String(item.coverImage),
        slug: typeof item.slug === "string" ? item.slug : String(item.slug),
        detail: typeof item.detail === "string" ? item.detail : String(item.detail),
        tag: typeof item.tag === "string" ? item.tag : String(item.tag),
    }));

    return <BlogContent posts={posts} />;
}

export default Blog;
