import Link from "next/link"
import Image from "next/image"
import { FC } from "react";

interface Blog {
    title: string;
    coverImage: string;
    slug: string;
    tag: string;
    detail?: string;
}

const BlogCard: FC<{ blog: Blog }> = ({ blog }) => {
    const { title, coverImage, slug, tag, detail } = blog;
    return (
        <div className="h-full group border border-border group overflow-hidden">
            <div className="overflow-hidden">
                <Link href={`/blogs/${slug}`}>
                    <Image
                        src={coverImage}
                        alt={title}
                        width={368}
                        height={242}
                        className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                </Link>
            </div>
            <div className="p-6 md:p-8 lg:p-10 flex flex-col gap-5">
                <p className="text-sm font-semibold tracking-[0.18em] text-muted-foreground uppercase">{tag}</p>
                <Link href={`/blogs/${slug}`} className="text-2xl font-medium text-foreground group-hover:text-theme-primary transition-colors duration-300 ">{title}</Link>
                {detail ? (
                    <p className="text-base leading-7 text-muted-foreground">
                        {detail}
                    </p>
                ) : null}
            </div>
        </div>
    )
}

export default BlogCard;
