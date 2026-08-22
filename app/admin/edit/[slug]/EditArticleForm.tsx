"use client";

import Link from "next/link";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../../lib/supabase/client";

type Author = {
  id: string;
  name: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type ContentBlock =
  | {
      type: "paragraph" | "heading" | "quote";
      text: string;
    }
  | {
      type: "list";
      style: "unordered" | "ordered";
      items: string[];
    }
  | {
      type: "link";
      text: string;
      url: string;
    }
  | {
      type: "image";
      mediaId: string;
      url?: string;
      file?: File;
      previewUrl?: string;
      alt: string;
      caption: string;
      credit: string;
    };

type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  author_id: string;
  category_id: string;
  cover_image_id: string | null;
  status: string;
  content: ContentBlock[];
  published_at: string | null;

  // Editorial ordering
  featured: boolean;
  editorial_order: number;
};

type CoverImage = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
  public_url: string;
};

type EditArticleFormProps = {
  article: Article;
  coverImage: CoverImage | null;
  authors: Author[];
  categories: Category[];
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function normaliseLinkUrl(value: string) {
  const url = value.trim();

  if (!url) {
    return null;
  }

  if (url.startsWith("/") || url.startsWith("#")) {
    return url;
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) {
    return null;
  }

  return `https://${url}`;
}




function makeStoragePath(file: File) {
  const extension =
    file.name.split(".").pop()?.toLowerCase() || "jpg";

  const safeExtension = extension.replace(
    /[^a-z0-9]/g,
    ""
  );

  const randomPart = Math.random()
    .toString(36)
    .slice(2);

  const timestamp = Date.now();

  return `covers/${timestamp}-${randomPart}.${
    safeExtension || "jpg"
  }`;
}

export default function EditArticleForm({
  article,
  coverImage,
  authors,
  categories,
}: EditArticleFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState(article.title);

  const [subtitle, setSubtitle] = useState(
    article.subtitle ?? ""
  );

  const [slug, setSlug] = useState(article.slug);

  const [slugEdited, setSlugEdited] = useState(true);

  const [authorId, setAuthorId] = useState(
    article.author_id
  );

  const [categoryId, setCategoryId] =
    useState(article.category_id);

  const [content, setContent] =
    useState<ContentBlock[]>(
      article.content.length > 0
        ? article.content
        : [
            {
              type: "paragraph",
              text: "",
            },
          ]
    );

  const [status, setStatus] = useState(
    article.status
  );

  /*
   * =====================================================
   * EDITORIAL ORDERING
   * =====================================================
   */

  const [featured, setFeatured] = useState(
    Boolean(article.featured)
  );

  const [editorialOrder, setEditorialOrder] =
    useState(
      Number.isInteger(article.editorial_order) &&
        article.editorial_order >= 0
        ? article.editorial_order
        : 0
    );

  /*
   * =====================================================
   * COVER IMAGE
   * =====================================================
   */

  const [
    currentCoverImage,
    setCurrentCoverImage,
  ] = useState<CoverImage | null>(coverImage);

  const [coverFile, setCoverFile] =
    useState<File | null>(null);

  const [coverPreview, setCoverPreview] =
    useState<string | null>(null);

  const [
    coverMarkedForRemoval,
    setCoverMarkedForRemoval,
  ] = useState(false);

  const [altText, setAltText] = useState(
    coverImage?.alt_text ?? ""
  );

  const [caption, setCaption] = useState(
    coverImage?.caption ?? ""
  );

  const [credit, setCredit] = useState(
    coverImage?.credit ?? ""
  );

  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

function addInlineItalic(index: number) {
  const textarea = document.getElementById(
    `paragraph-${index}`
  ) as HTMLTextAreaElement | null;

  if (!textarea) {
    setError("Could not find the paragraph editor.");
    return;
  }

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;

  if (start === end) {
    setError(
      "Select the words you want to italicise first."
    );
    return;
  }

  const selectedText = textarea.value.slice(start, end);
  const replacement = `*${selectedText}*`;

  setContent((current) =>
    current.map((block, blockIndex) => {
      if (
        blockIndex !== index ||
        block.type !== "paragraph"
      ) {
        return block;
      }

      return {
        ...block,
        text:
          block.text.slice(0, start) +
          replacement +
          block.text.slice(end),
      };
    })
  );

  setError("");
}

function addInlineLink(index: number) {
  const textarea = document.getElementById(
    `paragraph-${index}`
  ) as HTMLTextAreaElement | null;

  if (!textarea) {
    setError("Could not find the paragraph editor.");
    return;
  }

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;

  if (start === end) {
    setError(
      "Select the words you want to turn into a link first."
    );
    return;
  }

  const selectedText = textarea.value.slice(start, end);

  const rawUrl = window.prompt(
    "Enter the link URL:",
    "https://"
  );

  if (rawUrl === null) {
    return;
  }

  const url = normaliseLinkUrl(rawUrl);

  if (!url) {
    setError(
      "Please enter a valid http, https, /path, or #anchor URL."
    );
    return;
  }

  const replacement = `[${selectedText}](${url})`;

  setContent((current) =>
    current.map((block, blockIndex) => {
      if (
        blockIndex !== index ||
        block.type !== "paragraph"
      ) {
        return block;
      }

      return {
        ...block,
        text:
          block.text.slice(0, start) +
          replacement +
          block.text.slice(end),
      };
    })
  );

  setError("");
}


  useEffect(() => {
    return () => {
      if (coverPreview) {
        URL.revokeObjectURL(coverPreview);
      }

      for (const block of content) {
        if (block.type === "image" && block.previewUrl) {
          URL.revokeObjectURL(block.previewUrl);
        }
      }
    };
  }, [coverPreview, content]);

  function updateTitle(value: string) {
    setTitle(value);

    if (!slugEdited) {
      setSlug(makeSlug(value));
    }
  }

  function updateBlock(
    index: number,
    field:
      | "type"
      | "text"
      | "url"
      | "alt"
      | "caption"
      | "credit",
    value: string
  ) {
    setContent((current) =>
      current.map((block, blockIndex) => {
        if (blockIndex !== index) {
          return block;
        }

        if (field === "type") {
          if (value === "list") {
            return {
              type: "list",
              style: "unordered",
              items: [""],
            };
          }

          if (value === "link") {
            return {
              type: "link",
              text: "",
              url: "",
            };
          }

          if (value === "image") {
            return {
              type: "image",
              mediaId: "",
              alt: "",
              caption: "",
              credit: "",
            };
          }

          return {
            type: value as
              | "paragraph"
              | "heading"
              | "quote",
            text: "",
          };
        }

        return {
          ...block,
          [field]: value,
        } as ContentBlock;
      })
    );
  }

  function updateListStyle(
    blockIndex: number,
    style: "unordered" | "ordered"
  ) {
    setContent((current) =>
      current.map((block, index) =>
        index === blockIndex && block.type === "list"
          ? { ...block, style }
          : block
      )
    );
  }

  function updateListItem(
    blockIndex: number,
    itemIndex: number,
    value: string
  ) {
    setContent((current) =>
      current.map((block, index) => {
        if (index !== blockIndex || block.type !== "list") {
          return block;
        }
        return {
          ...block,
          items: block.items.map((item, index2) =>
            index2 === itemIndex ? value : item
          ),
        };
      })
    );
  }

  function addListItem(blockIndex: number) {
    setContent((current) =>
      current.map((block, index) =>
        index === blockIndex && block.type === "list"
          ? { ...block, items: [...block.items, ""] }
          : block
      )
    );
  }

  function removeListItem(
    blockIndex: number,
    itemIndex: number
  ) {
    setContent((current) =>
      current.map((block, index) => {
        if (index !== blockIndex || block.type !== "list") {
          return block;
        }
        const items = block.items.filter(
          (_, index2) => index2 !== itemIndex
        );
        return {
          ...block,
          items: items.length > 0 ? items : [""],
        };
      })
    );
  }

  function handleInlineImageChange(
    index: number,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0] ?? null;

    setError("");

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      event.target.value = "";
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      setError(
        "Please choose an image smaller than 5 MB."
      );
      event.target.value = "";
      return;
    }

    setContent((current) =>
      current.map((block, blockIndex) => {
        if (
          blockIndex !== index ||
          block.type !== "image"
        ) {
          return block;
        }

        if (block.previewUrl) {
          URL.revokeObjectURL(block.previewUrl);
        }

        return {
          ...block,
          file,
          previewUrl: URL.createObjectURL(file),
        };
      })
    );
  }

  function addBlock(type: ContentBlock["type"]) {
    setContent((current) => [
      ...current,
      type === "list"
        ? {
            type: "list",
            style: "unordered",
            items: [""],
          }
        : type === "link"
        ? {
            type: "link",
            text: "",
            url: "",
          }
        : type === "image"
        ? {
            type: "image",
            mediaId: "",
            alt: "",
            caption: "",
            credit: "",
          }
        : {
            type,
            text: "",
          },
    ]);
  }

  function removeBlock(index: number) {
    setContent((current) =>
      current.filter(
        (_, blockIndex) => blockIndex !== index
      )
    );
  }

  function moveBlock(
    index: number,
    direction: "up" | "down"
  ) {
    setContent((current) => {
      const next = [...current];

      const targetIndex =
        direction === "up"
          ? index - 1
          : index + 1;

      if (
        targetIndex < 0 ||
        targetIndex >= next.length
      ) {
        return current;
      }

      const temporary = next[index];

      next[index] = next[targetIndex];
      next[targetIndex] = temporary;

      return next;
    });
  }

  /*
   * =====================================================
   * COVER IMAGE HANDLERS
   * =====================================================
   */

  function handleCoverChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0] ?? null;

    setError("");

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      event.target.value = "";
      return;
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      setError(
        "Please choose an image smaller than 5 MB."
      );

      event.target.value = "";
      return;
    }

    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
    }

    const previewUrl =
      URL.createObjectURL(file);

    setCoverFile(file);
    setCoverPreview(previewUrl);
    setCoverMarkedForRemoval(false);
  }

  function cancelCoverReplacement() {
    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
    }

    setCoverFile(null);
    setCoverPreview(null);
    setCoverMarkedForRemoval(false);

    setAltText(
      currentCoverImage?.alt_text ?? ""
    );

    setCaption(
      currentCoverImage?.caption ?? ""
    );

    setCredit(
      currentCoverImage?.credit ?? ""
    );
  }

  function markCoverForRemoval() {
    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
    }

    setCoverFile(null);
    setCoverPreview(null);
    setCoverMarkedForRemoval(true);

    setAltText("");
    setCaption("");
    setCredit("");
  }

  /*
   * =====================================================
   * UPLOAD COVER IMAGE
   * =====================================================
   */

  async function uploadCoverImage() {
    if (!coverFile) {
      return null;
    }

    const storagePath =
      makeStoragePath(coverFile);

    const { error: uploadError } =
      await supabase.storage
        .from("article-images")
        .upload(
          storagePath,
          coverFile,
          {
            cacheControl: "3600",
            upsert: false,
            contentType: coverFile.type,
          }
        );

    if (uploadError) {
      throw new Error(
        `Cover image upload failed: ${uploadError.message}`
      );
    }

    const {
      data: publicUrlData,
    } = supabase.storage
      .from("article-images")
      .getPublicUrl(storagePath);

    const publicUrl =
      publicUrlData.publicUrl;

    const {
      data: media,
      error: mediaError,
    } = await supabase
      .from("media")
      .insert({
        filename: coverFile.name,
        storage_path: storagePath,
        alt_text:
          altText.trim() ||
          title.trim() ||
          null,
        caption:
          caption.trim() || null,
        credit:
          credit.trim() || null,
      })
      .select("id")
      .single();

    if (mediaError || !media) {
      await supabase.storage
        .from("article-images")
        .remove([storagePath]);

      throw new Error(
        `Could not save image metadata: ${
          mediaError?.message ||
          "No media record was returned."
        }`
      );
    }

    return {
      id: media.id as string,
      storagePath,
      publicUrl,
    };
  }

  /*
   * =====================================================
   * UPDATE COVER IMAGE METADATA
   * =====================================================
   */

  async function updateCoverMetadata(
    mediaId: string
  ) {
    const {
      error: metadataError,
    } = await supabase
      .from("media")
      .update({
        alt_text:
          altText.trim() || null,
        caption:
          caption.trim() || null,
        credit:
          credit.trim() || null,
      })
      .eq("id", mediaId);

    if (metadataError) {
      throw new Error(
        `Could not update image metadata: ${metadataError.message}`
      );
    }
  }

  /*
   * =====================================================
   * DELETE MEDIA ASSET
   * =====================================================
   */

  async function deleteMediaAsset(
    media: CoverImage
  ) {
    const {
      error: storageError,
    } = await supabase.storage
      .from("article-images")
      .remove([media.storage_path]);

    if (storageError) {
      console.error(
        "Failed to delete old cover file:",
        storageError
      );
    }

    const {
      error: mediaError,
    } = await supabase
      .from("media")
      .delete()
      .eq("id", media.id);

    if (mediaError) {
      console.error(
        "Failed to delete old media record:",
        mediaError
      );
    }
  }

  /*
   * =====================================================
   * SAVE ARTICLE
   * =====================================================
   */

  async function saveArticle(
    requestedStatus: "draft" | "published",
    previewAfterSave = false
  ) {
    setError("");
    setSuccess("");

    const cleanTitle = title.trim();
    const cleanSlug = slug.trim();

    if (!cleanTitle) {
      setError("Please enter a title.");
      return;
    }

    if (!cleanSlug) {
      setError("Please enter a slug.");
      return;
    }

    if (!authorId) {
      setError("Please select an author.");
      return;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    const validContent = content.filter((block) => {
      if (block.type === "image") {
        return Boolean(block.mediaId || block.file);
      }
      if (block.type === "list") {
        return block.items.some(
          (item) => item.trim().length > 0
        );
      }
      if (block.type === "link") {
        return Boolean(
          block.text.trim() &&
          block.url.trim()
        );
      }
      return block.text.trim().length > 0;
    });

    if (validContent.length === 0) {
      setError(
        "Please add at least one content block."
      );
      return;
    }

    setSaving(true);

    const uploadedInlineImages: Array<{
      id: string;
      storagePath: string;
    }> = [];

    const cleanContent: Array<
      | {
          type: "paragraph" | "heading" | "quote";
          text: string;
        }
      | {
          type: "list";
          style: "unordered" | "ordered";
          items: string[];
        }
      | {
          type: "link";
          text: string;
          url: string;
        }
      | {
          type: "image";
          mediaId: string;
          alt: string;
          caption: string;
          credit: string;
        }
    > = [];

    try {
      for (const block of validContent) {
        if (block.type === "list") {
          const items = block.items
            .map((item) => item.trim())
            .filter(Boolean);

          if (items.length > 0) {
            cleanContent.push({
              type: "list",
              style: block.style,
              items,
            });
          }
          continue;
        }

        if (block.type === "link") {
          const text = block.text.trim();
          const url = normaliseLinkUrl(block.url);

          if (!text || !url) {
            throw new Error(
              "Every link block needs link text and a valid URL."
            );
          }

          cleanContent.push({
            type: "link",
            text,
            url,
          });

          continue;
        }

        if (block.type !== "image") {
          cleanContent.push({
            type: block.type,
            text: block.text.trim(),
          });
          continue;
        }

        if (block.mediaId) {
          cleanContent.push({
            type: "image",
            mediaId: block.mediaId,
            alt: block.alt.trim(),
            caption: block.caption.trim(),
            credit: block.credit.trim(),
          });
          continue;
        }

        if (!block.file) {
          throw new Error(
            "Every image block needs an image file."
          );
        }

        const storagePath = `inline/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}.${
          block.file.name.split(".").pop()?.toLowerCase() || "jpg"
        }`;

        const { error: uploadError } =
          await supabase.storage
            .from("article-images")
            .upload(
              storagePath,
              block.file,
              {
                cacheControl: "3600",
                upsert: false,
                contentType: block.file.type,
              }
            );

        if (uploadError) {
          throw new Error(
            `Inline image upload failed: ${uploadError.message}`
          );
        }

        const {
          data: media,
          error: mediaError,
        } = await supabase
          .from("media")
          .insert({
            filename: block.file.name,
            storage_path: storagePath,
            alt_text: block.alt.trim() || null,
            caption: block.caption.trim() || null,
            credit: block.credit.trim() || null,
          })
          .select("id")
          .single();

        if (mediaError || !media) {
          await supabase.storage
            .from("article-images")
            .remove([storagePath]);

          throw new Error(
            `Could not save inline image metadata: ${
              mediaError?.message ||
              "No media record was returned."
            }`
          );
        }

        uploadedInlineImages.push({
          id: media.id as string,
          storagePath,
        });

        cleanContent.push({
          type: "image",
          mediaId: media.id as string,
          alt: block.alt.trim(),
          caption: block.caption.trim(),
          credit: block.credit.trim(),
        });
      }
    } catch (inlineError) {
      for (const image of uploadedInlineImages) {
        await supabase.storage
          .from("article-images")
          .remove([image.storagePath]);

        await supabase
          .from("media")
          .delete()
          .eq("id", image.id);
      }

      setSaving(false);

      setError(
        inlineError instanceof Error
          ? inlineError.message
          : "Could not prepare inline images."
      );

      return;
    }

    const cleanEditorialOrder =
      Number.isInteger(editorialOrder)
        ? editorialOrder
        : 0;

    if (cleanEditorialOrder < 0) {
      setError(
        "Editorial order cannot be negative."
      );
      return;
    }

    /*
     * Preview is intentionally treated as a draft.
     * Drafts cannot remain featured.
     */
    const effectiveStatus =
      previewAfterSave
        ? "draft"
        : requestedStatus;

    const targetFeatured =
      effectiveStatus === "published"
        ? featured
        : false;

    const targetEditorialOrder =
      targetFeatured
        ? cleanEditorialOrder
        : 0;

    if (
      targetFeatured &&
      targetEditorialOrder < 1
    ) {
      setError(
        "Featured articles must have editorial order 1 or greater."
      );
      return;
    }

    let uploadedCover: {
      id: string;
      storagePath: string;
      publicUrl: string;
    } | null = null;

    const oldCoverImage =
      currentCoverImage;

    try {
      /*
       * If a replacement image has been
       * selected, upload it first.
       */

      if (coverFile) {
        uploadedCover =
          await uploadCoverImage();
      }

      let nextCoverImageId =
        article.cover_image_id;

      if (uploadedCover) {
        nextCoverImageId =
          uploadedCover.id;
      }

      if (
        coverMarkedForRemoval &&
        !uploadedCover
      ) {
        nextCoverImageId = null;
      }

      const publishedAt =
        effectiveStatus === "published"
          ? article.published_at ??
            new Date().toISOString()
          : null;

      /*
       * ===================================================
       * REMOVE FROM FEATURED ORDERING BEFORE A DOWNGRADE
       * ===================================================
       *
       * The database function must see the article's
       * previous published state in order to close the
       * ordering gap correctly.
       */

      if (
        effectiveStatus !== "published" &&
        article.status === "published"
      ) {
        const {
          error: editorialError,
        } = await supabase.rpc(
          "set_article_editorial_order",
          {
            p_article_id: article.id,
            p_featured: false,
            p_editorial_order: 0,
          }
        );

        if (editorialError) {
          throw new Error(
            editorialError.message
          );
        }
      }

      /*
       * ===================================================
       * SAVE ORDINARY ARTICLE FIELDS
       * ===================================================
       *
       * Editorial fields are deliberately NOT updated
       * here. The database function is the sole authority
       * for featured ordering.
       */

      const {
        error: updateError,
      } = await supabase
        .from("articles")
        .update({
          title: cleanTitle,
          subtitle:
            subtitle.trim() || null,
          slug: cleanSlug,
          author_id: authorId,
          category_id: categoryId,
          cover_image_id:
            nextCoverImageId,
          status: effectiveStatus,
          content: cleanContent,
          published_at: publishedAt,
        })
        .eq("id", article.id);

      if (updateError) {
        /*
         * Restore the old editorial state if we had removed
         * a published article from featured ordering before
         * the ordinary article update failed.
         */

        if (
          effectiveStatus !== "published" &&
          article.status === "published"
        ) {
          await supabase.rpc(
            "set_article_editorial_order",
            {
              p_article_id: article.id,
              p_featured:
                Boolean(article.featured),
              p_editorial_order:
                article.featured &&
                article.editorial_order > 0
                  ? article.editorial_order
                  : 0,
            }
          );
        }

        if (uploadedCover) {
          await supabase.storage
            .from("article-images")
            .remove([
              uploadedCover.storagePath,
            ]);

          await supabase
            .from("media")
            .delete()
            .eq(
              "id",
              uploadedCover.id
            );
        }

        throw new Error(
          updateError.message
        );
      }

      /*
       * ===================================================
       * APPLY FEATURED ORDERING
       * ===================================================
       *
       * For publication saves, the article is already in
       * published state, so the database function can safely
       * insert or move it within the featured sequence.
       */

      if (effectiveStatus === "published") {
        const {
          error: editorialError,
        } = await supabase.rpc(
          "set_article_editorial_order",
          {
            p_article_id: article.id,
            p_featured: targetFeatured,
            p_editorial_order:
              targetEditorialOrder,
          }
        );

        if (editorialError) {
          /*
           * A draft being published must not remain published
           * if its editorial operation fails.
           */

          if (article.status !== "published") {
            await supabase
              .from("articles")
              .update({
                status: article.status,
                published_at:
                  article.published_at,
                featured: false,
                editorial_order: 0,
              })
              .eq("id", article.id);
          }

          if (uploadedCover) {
            await supabase.storage
              .from("article-images")
              .remove([
                uploadedCover.storagePath,
              ]);

            await supabase
              .from("media")
              .delete()
              .eq(
                "id",
                uploadedCover.id
              );
          }

          throw new Error(
            editorialError.message
          );
        }
      } else {
        /*
         * Drafts must never remain featured.
         *
         * For an already-draft article this call simply
         * normalises the editorial state to false / 0.
         */

        if (article.status !== "published") {
          const {
            error: editorialError,
          } = await supabase.rpc(
            "set_article_editorial_order",
            {
              p_article_id: article.id,
              p_featured: false,
              p_editorial_order: 0,
            }
          );

          if (editorialError) {
            if (uploadedCover) {
              await supabase.storage
                .from("article-images")
                .remove([
                  uploadedCover.storagePath,
                ]);

              await supabase
                .from("media")
                .delete()
                .eq(
                  "id",
                  uploadedCover.id
                );
            }

            throw new Error(
              editorialError.message
            );
          }
        }
      }

      /*
       * ===================================================
       * CLEAN UP OLD COVER
       * ===================================================
       *
       * Only delete the old asset after all database
       * operations have succeeded.
       */

      if (
        uploadedCover &&
        oldCoverImage
      ) {
        await deleteMediaAsset(
          oldCoverImage
        );
      }

      if (
        coverMarkedForRemoval &&
        !uploadedCover &&
        oldCoverImage
      ) {
        await deleteMediaAsset(
          oldCoverImage
        );
      }

      /*
       * ===================================================
       * READ BACK FINAL ARTICLE STATE
       * ===================================================
       *
       * This ensures the editor UI reflects the ordering
       * after any automatic shifts made by the database.
       */

      const {
        data: savedArticle,
        error: savedArticleError,
      } = await supabase
        .from("articles")
        .select(
          `
            id,
            slug,
            status,
            cover_image_id,
            featured,
            editorial_order
          `
        )
        .eq("id", article.id)
        .single();

      if (
        savedArticleError ||
        !savedArticle
      ) {
        throw new Error(
          savedArticleError?.message ||
            "The article was saved, but its final state could not be read back."
        );
      }

      setStatus(savedArticle.status);

      setFeatured(
        Boolean(savedArticle.featured)
      );

      setEditorialOrder(
        Number(
          savedArticle.editorial_order ?? 0
        )
      );

      /*
       * ===================================================
       * UPDATE LOCAL COVER STATE
       * ===================================================
       */

      if (uploadedCover) {
        setCurrentCoverImage({
          id: uploadedCover.id,
          filename:
            coverFile?.name ||
            "Cover image",
          storage_path:
            uploadedCover.storagePath,
          alt_text:
            altText.trim() ||
            cleanTitle ||
            null,
          caption:
            caption.trim() || null,
          credit:
            credit.trim() || null,
          public_url:
            uploadedCover.publicUrl,
        });
      } else if (
        currentCoverImage &&
        !coverMarkedForRemoval
      ) {
        setCurrentCoverImage({
          ...currentCoverImage,
          alt_text:
            altText.trim() || null,
          caption:
            caption.trim() || null,
          credit:
            credit.trim() || null,
        });
      }

      if (
        coverMarkedForRemoval &&
        !uploadedCover
      ) {
        setCurrentCoverImage(null);
        setAltText("");
        setCaption("");
        setCredit("");
      }

      setCoverFile(null);
      setCoverPreview(null);
      setCoverMarkedForRemoval(false);

      /*
       * ===================================================
       * PREVIEW
       * ===================================================
       */

      if (previewAfterSave) {
        router.push(
          `/admin/preview/${savedArticle.id}`
        );

        router.refresh();
        return;
      }

      setSuccess(
        effectiveStatus === "published"
          ? "Article published successfully."
          : "Draft saved successfully."
      );

      if (
        savedArticle.slug !== article.slug
      ) {
        router.push(
          `/admin/edit/${savedArticle.slug}`
        );

        router.refresh();
        return;
      }

      router.refresh();
    } catch (saveError) {
      console.error(
        "Failed to save article:",
        saveError
      );

      setError(
        saveError instanceof Error
          ? saveError.message
          : "Something went wrong while saving the article."
      );
    } finally {
      setSaving(false);
    }
  }

  /*
   * =====================================================
   * DELETE ARTICLE
   * =====================================================
   */

  async function deleteArticle() {
    const confirmed =
      window.confirm(
        "Delete this article permanently? This cannot be undone."
      );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");
    setDeleting(true);

    const oldCoverImage =
      currentCoverImage;

    const {
      error: deleteError,
    } = await supabase
      .from("articles")
      .delete()
      .eq("id", article.id);

    if (deleteError) {
      console.error(
        "Failed to delete article:",
        deleteError
      );

      setDeleting(false);

      setError(
        deleteError.message
      );

      return;
    }

    /*
     * The article has now been deleted.
     * Clean up its cover asset as well.
     */

    if (oldCoverImage) {
      await deleteMediaAsset(
        oldCoverImage
      );
    }

    setDeleting(false);

    router.push("/admin");
    router.refresh();
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    /*
     * Saving an already-published article must not
     * accidentally demote it back to a draft.
     */

    void saveArticle(
      status === "published"
        ? "published"
        : "draft"
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        maxWidth: "900px",
        margin: "0 auto",
      }}
    >
      <div
        style={{
          display: "grid",
          gap: "28px",
        }}
      >
        {/* =====================================================
            ARTICLE STATUS
            ===================================================== */}

        <section
          style={{
            padding: "16px 18px",
            border: "1px solid #ddd",
            background: "#fafafa",
          }}
        >
          <strong>Status: </strong>

          <span
            style={{
              textTransform: "capitalize",
            }}
          >
            {status}
          </span>
        </section>

        {/* =====================================================
            EDITORIAL ORDERING
            ===================================================== */}

        <section
          style={{
            padding: "20px",
            border: "1px solid #ddd",
            background: "#fafafa",
          }}
        >
          <div
            style={{
              marginBottom: "18px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "24px",
              }}
            >
              Editorial ordering
            </h2>

            <p
              style={{
                margin: "6px 0 0",
                color: "#666",
                fontSize: "14px",
                lineHeight: 1.5,
              }}
            >
              Control whether this article is
              featured and where it sits in the
              editorial order. Lower numbers have
              higher priority.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "minmax(0, 1fr) minmax(180px, 240px)",
              gap: "20px",
              alignItems: "end",
            }}
          >
            <label
              htmlFor="featured"
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
                cursor:
                  saving || deleting
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              <input
                id="featured"
                type="checkbox"
                checked={featured}
                onChange={(event) =>
                  setFeatured(
                    event.target.checked
                  )
                }
                disabled={
                  saving || deleting
                }
                style={{
                  width: "18px",
                  height: "18px",
                }}
              />

              <span>
                <strong>
                  Featured article
                </strong>

                <small
                  style={{
                    display: "block",
                    marginTop: "4px",
                    color: "#666",
                  }}
                >
                  Give this article editorial
                  priority.
                </small>
              </span>
            </label>

            <div>
              <label
                htmlFor="editorial-order"
                style={{
                  display: "block",
                  marginBottom: "8px",
                  fontWeight: 600,
                }}
              >
                Editorial order
              </label>

              <input
                id="editorial-order"
                type="number"
                min={
                  featured ? "1" : "0"
                }
                step="1"
                value={editorialOrder}
                onChange={(event) => {
                  const value =
                    event.target.value;

                  if (value === "") {
                    setEditorialOrder(
                      featured ? 1 : 0
                    );
                    return;
                  }

                  const parsed =
                    Number(value);

                  if (
                    Number.isInteger(parsed) &&
                    parsed >= 0
                  ) {
                    setEditorialOrder(
                      parsed
                    );
                  }
                }}
                disabled={
                  saving || deleting
                }
                style={{
                  width: "100%",
                  padding: "12px",
                  border:
                    "1px solid #ccc",
                  borderRadius: "4px",
                }}
              />

              <p
                style={{
                  margin: "5px 0 0",
                  fontSize: "12px",
                  color: "#777",
                }}
              >
                Use 1 for first priority,
                2 for second, and so on.
              </p>
            </div>
          </div>
        </section>

        {/* =====================================================
            TITLE
            ===================================================== */}

        <section>
          <label
            htmlFor="title"
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: 600,
            }}
          >
            Title
          </label>

          <input
            id="title"
            type="text"
            value={title}
            onChange={(event) =>
              updateTitle(
                event.target.value
              )
            }
            required
            disabled={
              saving || deleting
            }
            style={{
              width: "100%",
              padding: "14px",
              fontSize: "22px",
              border:
                "1px solid #ccc",
              borderRadius: "4px",
            }}
          />
        </section>

        {/* =====================================================
            SUBTITLE
            ===================================================== */}

        <section>
          <label
            htmlFor="subtitle"
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: 600,
            }}
          >
            Subtitle
          </label>

          <textarea
            id="subtitle"
            value={subtitle}
            onChange={(event) =>
              setSubtitle(
                event.target.value
              )
            }
            placeholder="A short description beneath the headline"
            rows={3}
            disabled={
              saving || deleting
            }
            style={{
              width: "100%",
              padding: "14px",
              fontSize: "17px",
              border:
                "1px solid #ccc",
              borderRadius: "4px",
              resize: "vertical",
            }}
          />
        </section>

        {/* =====================================================
            SLUG
            ===================================================== */}

        <section>
          <label
            htmlFor="slug"
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: 600,
            }}
          >
            Slug
          </label>

          <input
            id="slug"
            type="text"
            value={slug}
            onChange={(event) => {
              setSlug(
                makeSlug(
                  event.target.value
                )
              );

              setSlugEdited(true);
            }}
            required
            disabled={
              saving || deleting
            }
            style={{
              width: "100%",
              padding: "12px",
              border:
                "1px solid #ccc",
              borderRadius: "4px",
              fontFamily:
                "monospace",
            }}
          />

          <p
            style={{
              marginTop: "7px",
              fontSize: "13px",
              color: "#666",
            }}
          >
            The article appears at:{" "}
            /journal/{slug}
          </p>
        </section>

        {/* =====================================================
            COVER IMAGE
            ===================================================== */}

        <section>
          <div
            style={{
              marginBottom: "12px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "24px",
              }}
            >
              Cover image
            </h2>

            <p
              style={{
                margin: "6px 0 0",
                color: "#666",
                fontSize: "14px",
              }}
            >
              Replace or remove the image used as
              this article&apos;s cover.
            </p>
          </div>

          <div
            style={{
              border:
                "1px solid #ddd",
              borderRadius: "5px",
              padding: "18px",
              background: "#fafafa",
            }}
          >
            {/* IMAGE PREVIEW */}

            {coverPreview ? (
              <>
                <div
                  style={{
                    marginBottom:
                      "12px",
                    fontSize: "14px",
                    color: "#666",
                  }}
                >
                  New cover preview
                </div>

                <img
                  src={coverPreview}
                  alt={
                    altText ||
                    "New cover preview"
                  }
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: "420px",
                    objectFit: "cover",
                    border:
                      "1px solid #ddd",
                  }}
                />
              </>
            ) : currentCoverImage &&
              !coverMarkedForRemoval ? (
              <>
                <img
                  src={
                    currentCoverImage.public_url
                  }
                  alt={
                    currentCoverImage.alt_text ||
                    title
                  }
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: "420px",
                    objectFit: "cover",
                    border:
                      "1px solid #ddd",
                  }}
                />

                <div
                  style={{
                    marginTop: "12px",
                    fontSize: "14px",
                    color: "#666",
                  }}
                >
                  <strong>
                    File:
                  </strong>{" "}
                  {
                    currentCoverImage.filename
                  }
                </div>
              </>
            ) : (
              <>
                <p
                  style={{
                    margin: "0 0 14px",
                    color: "#666",
                  }}
                >
                  No cover image is currently
                  assigned to this article.
                </p>

                {coverMarkedForRemoval && (
                  <p
                    style={{
                      margin: "0 0 14px",
                      color: "#a00",
                      fontSize: "14px",
                    }}
                  >
                    The current cover will be
                    removed when you save.
                  </p>
                )}
              </>
            )}

            {/* IMAGE METADATA */}

            <div
              style={{
                display: "grid",
                gap: "16px",
                marginTop: "20px",
              }}
            >
              <div>
                <label
                  htmlFor="cover-alt-text"
                  style={{
                    display: "block",
                    marginBottom:
                      "7px",
                    fontWeight: 600,
                  }}
                >
                  Alt text
                </label>

                <input
                  id="cover-alt-text"
                  type="text"
                  value={altText}
                  onChange={(event) =>
                    setAltText(
                      event.target.value
                    )
                  }
                  placeholder="Describe the image for accessibility"
                  disabled={
                    saving ||
                    deleting ||
                    coverMarkedForRemoval
                  }
                  style={{
                    width: "100%",
                    padding:
                      "10px 12px",
                    border:
                      "1px solid #ccc",
                    borderRadius:
                      "4px",
                  }}
                />

                <p
                  style={{
                    margin:
                      "5px 0 0",
                    fontSize: "12px",
                    color: "#777",
                  }}
                >
                  A short description of what the
                  image shows.
                </p>
              </div>

              <div>
                <label
                  htmlFor="cover-caption"
                  style={{
                    display: "block",
                    marginBottom:
                      "7px",
                    fontWeight: 600,
                  }}
                >
                  Caption
                </label>

                <textarea
                  id="cover-caption"
                  value={caption}
                  onChange={(event) =>
                    setCaption(
                      event.target.value
                    )
                  }
                  placeholder="Optional caption displayed with the image"
                  rows={2}
                  disabled={
                    saving ||
                    deleting ||
                    coverMarkedForRemoval
                  }
                  style={{
                    width: "100%",
                    padding:
                      "10px 12px",
                    border:
                      "1px solid #ccc",
                    borderRadius:
                      "4px",
                    resize: "vertical",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="cover-credit"
                  style={{
                    display: "block",
                    marginBottom:
                      "7px",
                    fontWeight: 600,
                  }}
                >
                  Credit
                </label>

                <input
                  id="cover-credit"
                  type="text"
                  value={credit}
                  onChange={(event) =>
                    setCredit(
                      event.target.value
                    )
                  }
                  placeholder="Photographer, archive, source, etc."
                  disabled={
                    saving ||
                    deleting ||
                    coverMarkedForRemoval
                  }
                  style={{
                    width: "100%",
                    padding:
                      "10px 12px",
                    border:
                      "1px solid #ccc",
                    borderRadius:
                      "4px",
                  }}
                />
              </div>
            </div>

            {/* IMAGE ACTIONS */}

            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "18px",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              {coverPreview ? (
                <button
                  type="button"
                  onClick={
                    cancelCoverReplacement
                  }
                  disabled={
                    saving || deleting
                  }
                  style={{
                    padding:
                      "9px 14px",
                  }}
                >
                  Cancel replacement
                </button>
              ) : currentCoverImage &&
                !coverMarkedForRemoval ? (
                <>
                  <label
                    htmlFor="cover-image-existing"
                    style={{
                      display:
                        "inline-block",
                      padding:
                        "9px 14px",
                      border:
                        "1px solid #222",
                      background: "#fff",
                      cursor:
                        saving ||
                        deleting
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    Replace cover
                  </label>

                  <button
                    type="button"
                    onClick={
                      markCoverForRemoval
                    }
                    disabled={
                      saving || deleting
                    }
                    style={{
                      padding:
                        "9px 14px",
                      border:
                        "1px solid #a00",
                      background: "#fff",
                      color: "#a00",
                    }}
                  >
                    Remove cover
                  </button>
                </>
              ) : (
                <label
                  htmlFor="cover-image"
                  style={{
                    display:
                      "inline-block",
                    padding:
                      "9px 14px",
                    border:
                      "1px solid #222",
                    background: "#fff",
                    cursor:
                      saving ||
                      deleting
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  Choose cover image
                </label>
              )}
            </div>

            {/* FILE INPUTS */}

            {currentCoverImage &&
              !coverPreview &&
              !coverMarkedForRemoval && (
                <input
                  id="cover-image-existing"
                  type="file"
                  accept="image/*"
                  onChange={
                    handleCoverChange
                  }
                  disabled={
                    saving || deleting
                  }
                  style={{
                    display: "none",
                  }}
                />
              )}

            {(!currentCoverImage ||
              coverMarkedForRemoval) &&
              !coverPreview && (
                <input
                  id="cover-image"
                  type="file"
                  accept="image/*"
                  onChange={
                    handleCoverChange
                  }
                  disabled={
                    saving || deleting
                  }
                  style={{
                    display: "none",
                  }}
                />
              )}

            {coverFile && (
              <div
                style={{
                  marginTop: "14px",
                  fontSize: "14px",
                  color: "#666",
                }}
              >
                Selected:{" "}
                <strong>
                  {coverFile.name}
                </strong>
              </div>
            )}
          </div>
        </section>

        {/* =====================================================
            AUTHOR + CATEGORY
            ===================================================== */}

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(2, minmax(0, 1fr))",
            gap: "20px",
          }}
        >
          <div>
            <label
              htmlFor="author"
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: 600,
              }}
            >
              Author
            </label>

            <select
              id="author"
              value={authorId}
              onChange={(event) =>
                setAuthorId(
                  event.target.value
                )
              }
              disabled={
                saving || deleting
              }
              style={{
                width: "100%",
                padding: "12px",
                border:
                  "1px solid #ccc",
                borderRadius: "4px",
                background: "#fff",
              }}
            >
              <option value="">
                Select author
              </option>

              {authors.map((author) => (
                <option
                  key={author.id}
                  value={author.id}
                >
                  {author.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="category"
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: 600,
              }}
            >
              Category
            </label>

            <select
              id="category"
              value={categoryId}
              onChange={(event) =>
                setCategoryId(
                  event.target.value
                )
              }
              disabled={
                saving || deleting
              }
              style={{
                width: "100%",
                padding: "12px",
                border:
                  "1px solid #ccc",
                borderRadius: "4px",
                background: "#fff",
              }}
            >
              <option value="">
                Select category
              </option>

              {categories.map(
                (category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                )
              )}
            </select>
          </div>
        </section>

        {/* =====================================================
            ARTICLE CONTENT
            ===================================================== */}

        <section>
          <div
            style={{
              marginBottom: "15px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "24px",
              }}
            >
              Article content
            </h2>

            <p
              style={{
                margin:
                  "6px 0 0",
                color: "#666",
                fontSize: "14px",
              }}
            >
              Edit the article using paragraphs, headings, quotations, lists, links and images.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gap: "14px",
            }}
          >
            {content.map(
              (block, index) => (
                <div
                  key={index}
                  style={{
                    border: "1px solid #ddd",
                    borderRadius: "5px",
                    padding: "16px",
                    background: "#fafafa",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "center",
                      marginBottom: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <select
                      value={block.type}
                      onChange={(event) =>
                        updateBlock(
                          index,
                          "type",
                          event.target.value
                        )
                      }
                        disabled={saving}
                      style={{
                        padding: "8px",
                        border: "1px solid #ccc",
                        background: "#fff",
                      }}
                    >
                      <option value="paragraph">Paragraph</option>
                      <option value="heading">Heading</option>
                      <option value="quote">Quote</option>
                      <option value="list">List</option>
                      <option value="link">Link</option>
                      <option value="image">Image</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => moveBlock(index, "up")}
                      disabled={index === 0 || saving}
                    >
                      ↑
                    </button>

                    <button
                      type="button"
                      onClick={() => moveBlock(index, "down")}
                      disabled={index === content.length - 1 || saving}
                    >
                      ↓
                    </button>

                    <button
                      type="button"
                      onClick={() => removeBlock(index)}
                            disabled={saving}
                    >
                      Remove
                    </button>
                  </div>

                  {block.type === "list" ? (
                    <div
                      style={{
                        display: "grid",
                        gap: "10px",
                      }}
                    >
                      <select
                        value={block.style}
                        onChange={(event) =>
                          updateListStyle(
                            index,
                            event.target.value as "unordered" | "ordered"
                          )
                        }
                        disabled={saving}
                        style={{
                          width: "fit-content",
                          padding: "8px",
                          border: "1px solid #ccc",
                          background: "#fff",
                        }}
                      >
                        <option value="unordered">Bulleted list</option>
                        <option value="ordered">Numbered list</option>
                      </select>

                      {block.items.map((item, itemIndex) => (
                        <div
                          key={itemIndex}
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{
                              width: "24px",
                              color: "#666",
                              textAlign: "center",
                            }}
                          >
                            {block.style === "ordered"
                              ? `${itemIndex + 1}.`
                              : "•"}
                          </span>

                          <input
                            type="text"
                            value={item}
                            onChange={(event) =>
                              updateListItem(
                                index,
                                itemIndex,
                                event.target.value
                              )
                            }
                        disabled={saving}
                            placeholder="List item"
                            style={{
                              flex: 1,
                              padding: "10px 12px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />

                          <button
                            type="button"
                            onClick={() =>
                              removeListItem(index, itemIndex)
                            }
                            disabled={saving}
                          >
                            Remove
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => addListItem(index)}
                            disabled={saving}
                        style={{ width: "fit-content" }}
                      >
                        + List item
                      </button>
                    </div>
                  ) : block.type === "link" ? (
                    <div
                      style={{
                        display: "grid",
                        gap: "14px",
                      }}
                    >
                      <div>
                        <label
                          htmlFor={`link-text-${index}`}
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            fontWeight: 600,
                          }}
                        >
                          Link text
                        </label>
                        <input
                          id={`link-text-${index}`}
                          type="text"
                          value={block.text}
                          onChange={(event) =>
                            updateBlock(index, "text", event.target.value)
                          }
                          disabled={saving}
                          placeholder="Text shown to readers"
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`link-url-${index}`}
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            fontWeight: 600,
                          }}
                        >
                          URL
                        </label>
                        <input
                          id={`link-url-${index}`}
                          type="text"
                          value={block.url}
                          onChange={(event) =>
                            updateBlock(index, "url", event.target.value)
                          }
                          disabled={saving}
                          placeholder="https://example.com"
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>
                    </div>
                  ) : block.type === "image" ? (
                    <div
                      style={{
                        display: "grid",
                        gap: "14px",
                      }}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) =>
                          handleInlineImageChange(index, event)
                        }
                            disabled={saving}
                      />

                      {(block.previewUrl || block.url) && (
                        <img
                          src={block.previewUrl || block.url}
                          alt={block.alt || "Inline article image"}
                          style={{
                            display: "block",
                            width: "100%",
                            maxHeight: "420px",
                            objectFit: "contain",
                            border: "1px solid #ddd",
                            background: "#fff",
                          }}
                        />
                      )}

                      <div>
                        <label
                          htmlFor={`inline-alt-${index}`}
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            fontWeight: 600,
                          }}
                        >
                          Alt text
                        </label>
                        <input
                          id={`inline-alt-${index}`}
                          type="text"
                          value={block.alt}
                          onChange={(event) =>
                            updateBlock(index, "alt", event.target.value)
                          }
                            disabled={saving}
                          placeholder="Describe the image for accessibility"
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`inline-caption-${index}`}
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            fontWeight: 600,
                          }}
                        >
                          Caption
                        </label>
                        <textarea
                          id={`inline-caption-${index}`}
                          value={block.caption}
                          onChange={(event) =>
                            updateBlock(index, "caption", event.target.value)
                          }
                            disabled={saving}
                          rows={2}
                          placeholder="Optional image caption"
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            resize: "vertical",
                          }}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`inline-credit-${index}`}
                          style={{
                            display: "block",
                            marginBottom: "6px",
                            fontWeight: 600,
                          }}
                        >
                          Credit
                        </label>
                        <input
                          id={`inline-credit-${index}`}
                          type="text"
                          value={block.credit}
                          onChange={(event) =>
                            updateBlock(index, "credit", event.target.value)
                          }
                            disabled={saving}
                          placeholder="Photographer, archive, source, etc."
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gap: "8px",
                      }}
                    >
                      <textarea
                        id={
                          block.type === "paragraph"
                            ? `paragraph-${index}`
                            : undefined
                        }
                        value={block.text}
                        onChange={(event) =>
                          updateBlock(index, "text", event.target.value)
                        }
                        disabled={saving}
                        placeholder={
                          block.type === "heading"
                            ? "Heading"
                            : block.type === "quote"
                            ? "Quotation"
                            : "Write this paragraph..."
                        }
                        rows={
                          block.type === "paragraph"
                            ? 7
                            : 3
                        }
                        style={{
                          width: "100%",
                          padding: "12px",
                          border: "1px solid #ccc",
                          background: "#fff",
                          resize: "vertical",
                          fontSize:
                            block.type === "heading"
                              ? "21px"
                              : "17px",
                          lineHeight: 1.5,
                        }}
                      />

                      {block.type === "paragraph" && (
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              addInlineItalic(index)
                            }
                            disabled={saving}
                          >
                            Italic
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              addInlineLink(index)
                            }
                            disabled={saving}
                          >
                            Link selected text
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              marginTop: "14px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => addBlock("paragraph")}
              disabled={saving || deleting}
            >
              + Paragraph
            </button>

            <button
              type="button"
              onClick={() => addBlock("heading")}
              disabled={saving || deleting}
            >
              + Heading
            </button>

            <button
              type="button"
              onClick={() => addBlock("quote")}
              disabled={saving || deleting}
            >
              + Quote
            </button>

            <button
              type="button"
              onClick={() => addBlock("list")}
              disabled={saving || deleting}
            >
              + List
            </button>

            <button
              type="button"
              onClick={() => addBlock("link")}
              disabled={saving || deleting}
            >
              + Link
            </button>

            <button
              type="button"
              onClick={() => addBlock("image")}
              disabled={saving || deleting}
            >
              + Image
            </button>
          </div>
        </section>

        {/* =====================================================
            ERROR / SUCCESS
            ===================================================== */}

        {error && (
          <div
            style={{
              padding: "14px",
              border:
                "1px solid #d33",
              background:
                "#fff5f5",
              color: "#a00",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              padding: "14px",
              border:
                "1px solid #398",
              background:
                "#f3fbf8",
              color: "#174",
            }}
          >
            {success}
          </div>
        )}

        {/* =====================================================
            ACTIONS
            ===================================================== */}

        <div
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            paddingBottom: "60px",
            flexWrap: "wrap",
          }}
        >
          <button
            type="submit"
            disabled={
              saving || deleting
            }
            style={{
              padding: "12px 20px",
              border:
                "1px solid #222",
              background: "#fff",
              cursor:
                saving || deleting
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {saving
              ? "Saving..."
              : status === "published"
              ? "Save changes"
              : "Save draft"}
          </button>

          <button
            type="button"
            disabled={
              saving || deleting
            }
            onClick={() =>
              void saveArticle(
                "draft",
                true
              )
            }
            style={{
              padding: "12px 20px",
              border:
                "1px solid #222",
              background: "#fff",
              color: "#151515",
              cursor:
                saving || deleting
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {saving
              ? "Saving..."
              : "Save & preview"}
          </button>

          <button
            type="button"
            disabled={
              saving || deleting
            }
            onClick={() =>
              void saveArticle(
                "published"
              )
            }
            style={{
              padding: "12px 20px",
              border:
                "1px solid #222",
              background: "#151515",
              color: "#fff",
              cursor:
                saving || deleting
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {saving
              ? "Publishing..."
              : status ===
                "published"
              ? "Update published article"
              : "Publish"}
          </button>

          <Link
            href={`/journal/${article.slug}`}
            style={{
              marginLeft: "8px",
            }}
          >
            View article
          </Link>

          <Link
            href="/admin"
            style={{
              marginLeft: "8px",
            }}
          >
            Cancel
          </Link>

          <button
            type="button"
            disabled={
              saving || deleting
            }
            onClick={() =>
              void deleteArticle()
            }
            style={{
              marginLeft: "auto",
              padding: "12px 20px",
              border:
                "1px solid #a00",
              background: "#fff",
              color: "#a00",
              cursor:
                saving || deleting
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {deleting
              ? "Deleting..."
              : "Delete article"}
          </button>
        </div>
      </div>
    </form>
  );
}
