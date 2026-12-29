import { getCategories, getPage, getPosts, getProducts } from "@/lib/content";
import { buildSitemapEntries } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

const ARCHIVE_PAGE_SIZE = 12;
const MAX_FETCH_PAGES = 20;

async function fetchAllPages(fetchPageFn, pageSize = 100) {
  const firstRes = await fetchPageFn(1, pageSize);
  const items = Array.isArray(firstRes?.data) ? [...firstRes.data] : [];
  const total = Number(firstRes?.meta?.total || items.length);
  const totalPages = Math.min(Math.ceil(total / pageSize), MAX_FETCH_PAGES);

  for (let page = 2; page <= totalPages; page += 1) {
    const nextRes = await fetchPageFn(page, pageSize);
    if (Array.isArray(nextRes?.data)) {
      items.push(...nextRes.data);
    }
  }

  return items;
}

export default async function sitemap() {
  try {
    const [homeRes, aboutRes, blogsRes, contactRes, categoriesRes, products, posts] =
      await Promise.all([
        getPage("home"),
        getPage("aboutus"),
        getPage("blogs"),
        getPage("contactus"),
        getCategories(),
        fetchAllPages((page, limit) => getProducts({ page, limit }), 100),
        fetchAllPages((page, limit) => getPosts({ page, limit }), 100),
      ]);

    return buildSitemapEntries({
      pages: {
        home: homeRes?.data || null,
        aboutus: aboutRes?.data || null,
        blogs: blogsRes?.data || null,
        contactus: contactRes?.data || null,
      },
      categories: categoriesRes?.data || [],
      products,
      posts,
      archivePageSize: ARCHIVE_PAGE_SIZE,
    });
  } catch {
    return [];
  }
}
