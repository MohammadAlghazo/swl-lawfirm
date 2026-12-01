import { sanitizeArticleHtml } from "@/lib/article-html";
import { isValidCoverImageUrl, isValidArticleSlug } from "@/lib/article-validation";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "غير مصرح لك للقيام بهذه العملية" }, { status: 401 });
    }

    const { title, slug, excerpt, content, coverImage, published } = await request.json();

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof slug !== "string" ||
      !slug.trim() ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return NextResponse.json({ error: "يرجى تعبئة جميع الحقول المطلوبة" }, { status: 400 });
    }

    const normalizedSlug = slug.trim();
    if (!isValidArticleSlug(normalizedSlug)) {
      return NextResponse.json(
        { error: "رابط المقال (Slug) غير صالح: يجب أن يحتوي على حروف وأرقام وشرطات (-) فقط بدون مسافات أو علامات ترقيم (مثل ؟ أو :)." },
        { status: 400 }
      );
    }

    if (!isValidCoverImageUrl(coverImage)) {
      return NextResponse.json(
        { error: "رابط صورة الغلاف غير صالح. يرجى إدخال رابط يبدأ بـ https:// أو رفع صورة." },
        { status: 400 }
      );
    }

    const existingArticle = await prisma.article.findUnique({
      where: { slug: normalizedSlug },
    });

    if (existingArticle) {
      return NextResponse.json({ error: "رابط المقال (Slug) موجود مسبقاً، يرجى تغييره" }, { status: 400 });
    }

    const article = await prisma.article.create({
      data: {
        title: title.trim(),
        slug: normalizedSlug,
        excerpt: typeof excerpt === "string" ? excerpt.trim() || null : null,
        content: sanitizeArticleHtml(content),
        coverImage: typeof coverImage === "string" && coverImage.trim() ? coverImage.trim() : null,
        published: Boolean(published),
      },
    });

    revalidatePath("/");
    revalidatePath("/blog", "layout");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true, article }, { status: 201 });
  } catch (error) {
    console.error("Create Article Error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء حفظ المقال" }, { status: 500 });
  }
}
