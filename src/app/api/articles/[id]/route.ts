import { sanitizeArticleHtml } from "@/lib/article-html";
import { isValidCoverImageUrl, isValidArticleSlug } from "@/lib/article-validation";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "غير مصرح لك للقيام بهذه العملية" }, { status: 401 });
    }

    const articleId = parseInt((await params).id, 10);
    if (isNaN(articleId)) {
      return NextResponse.json({ error: "معرف المقال غير صالح" }, { status: 400 });
    }

    const existingArticle = await prisma.article.findUnique({
      where: { id: articleId },
    });

    if (!existingArticle) {
      return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 });
    }

    await prisma.article.delete({
      where: { id: articleId },
    });

    revalidatePath("/");
    revalidatePath("/blog", "layout");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Delete Article Error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء حذف المقال" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "غير مصرح لك للقيام بهذه العملية" }, { status: 401 });
    }

    const articleId = parseInt((await params).id, 10);
    if (isNaN(articleId)) {
      return NextResponse.json({ error: "معرف المقال غير صالح" }, { status: 400 });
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

    const currentArticle = await prisma.article.findUnique({
      where: { id: articleId },
      select: { id: true },
    });

    if (!currentArticle) {
      return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 });
    }

    const existingSlugArticle = await prisma.article.findUnique({
      where: { slug: normalizedSlug },
    });

    if (existingSlugArticle && existingSlugArticle.id !== articleId) {
      return NextResponse.json({ error: "رابط المقال (Slug) مستخدم لمقال آخر، يرجى تغييره" }, { status: 400 });
    }

    const updatedArticle = await prisma.article.update({
      where: { id: articleId },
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

    return NextResponse.json({ success: true, article: updatedArticle }, { status: 200 });
  } catch (error) {
    console.error("Update Article Error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء تحديث المقال" }, { status: 500 });
  }
}
