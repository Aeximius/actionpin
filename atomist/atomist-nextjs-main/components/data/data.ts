import type { NavigationSection } from "@/components/layout/navbar";

export const navigationData: NavigationSection[] = [
  {
    name: "Home",
    href: "/",
  },
  {
    name: "About",
    href: "/#about",
  },
  {
    name: "Services",
    href: "/#services",
  },
  {
    name: "Pricing",
    href: "/#pricing",
  },
  {
    name: "Blogs",
    href: "/#blogs",
    items: [
      {
        name: "Blogs",
        href: "/#blogs",
      },
      {
        name: "Blog Details",
        href: "/blogs/blog_1",
      },
    ]
  }
];