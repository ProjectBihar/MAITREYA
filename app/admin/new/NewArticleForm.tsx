"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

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
      mediaId?: string;
      url?: string;
      file?: File;
      previewUrl?: string;
      alt: string;
      caption: string;
      credit: string;
    };

type NewArticleFormProps = {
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

  if (/^https?:$/i.test(url)) {
    return null;
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) {
    return null;
  }

  return `https://${url}`;
}




function makeStoragePath(file: File, folder: "covers" | "inline") {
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

  return `${folder}/${timestamp}-${randomPart}.${safeExtension || "jpg"}`;
}

export default function NewArticleForm({
  authors,
  categories,
}: NewArticleFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [authorId, setAuthorId] = useState(
    authors[0]?.id ?? ""
  );

  const [categoryId, setCategoryId] = useState(
    categories[0]?.id ?? ""
  );

  const [featured, setFeatured] = useState(false);
  const [editorialOrder, setEditorialOrder] = useState(0);

  const [content, setContent] = useState<ContentBlock[]>([
    {
      type: "paragraph",
      text: "",
    },
  ]);

  const [coverFile, setCoverFile] =
    useState<File | null>(null);

  const [coverPreview, setCoverPreview] =
    useState<string | null>(null);

  const [saving, setSaving] = useState(false);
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

function addInlineLink(
  index: number
) {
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

    const previewUrl =
      URL.createObjectURL(file);

    setContent((current) =>
      current.map((block, blockIndex) =>
        blockIndex === index &&
        block.type === "image"
          ? {
              ...block,
              file,
              previewUrl,
            }
          : block
      )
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

  function handleCoverChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0] ?? null;

    setError("");

    if (!file) {
      setCoverFile(null);
      setCoverPreview(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError(
        "Please select an image file."
      );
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

    setCoverFile(file);

    const previewUrl =
      URL.createObjectURL(file);

    setCoverPreview(previewUrl);
  }

  function removeCover() {
    setCoverFile(null);
    setCoverPreview(null);
  }

  async function uploadCoverImage() {
    if (!coverFile) {
      return null;
    }

    const storagePath =
      makeStoragePath(coverFile, "covers");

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
          title.trim() || null,
        caption: null,
        credit: null,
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

  async function uploadInlineImage(
    block: Extract<ContentBlock, { type: "image" }>
  ) {
    if (!block.file) {
      return null;
    }

    const storagePath =
      makeStoragePath(
        block.file,
        "inline"
      );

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
        alt_text:
          block.alt.trim() ||
          title.trim() ||
          null,
        caption:
          block.caption.trim() || null,
        credit:
          block.credit.trim() || null,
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

    return {
      id: media.id as string,
      storagePath,
    };
  }

  async function saveArticle(
    requestedStatus:
      | "draft"
      | "published"
  ) {
    setError("");
    setSuccess("");

    const cleanTitle =
      title.trim();

    const cleanSlug =
      slug.trim();

    if (!cleanTitle) {
      setError(
        "Please enter a title."
      );
      return;
    }

    if (!cleanSlug) {
      setError(
        "Please enter a slug."
      );
      return;
    }

    if (!authorId) {
      setError(
        "Please select an author."
      );
      return;
    }

    if (!categoryId) {
      setError(
        "Please select a category."
      );
      return;
    }

    if (content.length === 0) {
      setError(
        "Please add at least one content block."
      );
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

    for (const block of validContent) {
      if (
        block.type === "image" &&
        !block.mediaId &&
        !block.file
      ) {
        setError(
          "Every image block needs an image file."
        );
        return;
      }
    }

    setSaving(true);

    let uploadedInlineImages: Array<{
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

        const uploaded =
          await uploadInlineImage(block);

        if (!uploaded) {
          throw new Error(
            "Could not upload an inline image."
          );
        }

        uploadedInlineImages.push(uploaded);

        cleanContent.push({
          type: "image",
          mediaId: uploaded.id,
          alt: block.alt.trim(),
          caption: block.caption.trim(),
          credit: block.credit.trim(),
        });
      }
    } catch (error) {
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
        error instanceof Error
          ? error.message
          : "Could not prepare inline images."
      );

      return;
    }

    let uploadedCover: {
      id: string;
      storagePath: string;
      publicUrl: string;
    } | null = null;

    try {
      if (coverFile) {
        uploadedCover =
          await uploadCoverImage();
      }

      const publishedAt =
        requestedStatus === "published"
          ? new Date().toISOString()
          : null;

      const finalFeatured =
        requestedStatus === "published"
          ? featured
          : false;

      const finalEditorialOrder =
        finalFeatured
          ? Math.max(1, editorialOrder)
          : 0;

      /*
       * Create the article without assigning a featured
       * position first. The database ordering function is
       * the only authority that assigns featured positions.
       */
      const {
        data,
        error: insertError,
      } = await supabase
        .from("articles")
        .insert({
          title: cleanTitle,
          subtitle:
            subtitle.trim() || null,
          slug: cleanSlug,
          author_id: authorId,
          category_id: categoryId,
          cover_image_id:
            uploadedCover?.id ?? null,
          status: requestedStatus,
          content: cleanContent,
          featured: false,
          editorial_order: 0,
          published_at: publishedAt,
        })
        .select("id, slug")
        .single();

      if (insertError) {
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

        for (const image of uploadedInlineImages) {
          await supabase.storage
            .from("article-images")
            .remove([
              image.storagePath,
            ]);

          await supabase
            .from("media")
            .delete()
            .eq(
              "id",
              image.id
            );
        }

        throw new Error(
          insertError.message
        );
      }

      if (!data) {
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

        for (const image of uploadedInlineImages) {
          await supabase.storage
            .from("article-images")
            .remove([
              image.storagePath,
            ]);

          await supabase
            .from("media")
            .delete()
            .eq(
              "id",
              image.id
            );
        }

        throw new Error(
          "The article was created, but no article record was returned."
        );
      }

      if (
        finalFeatured &&
        requestedStatus === "published"
      ) {
        const {
          error: editorialError,
        } = await supabase.rpc(
          "set_article_editorial_order",
          {
            p_article_id: data.id,
            p_featured: true,
            p_editorial_order:
              finalEditorialOrder,
          }
        );

        if (editorialError) {
          await supabase
            .from("articles")
            .delete()
            .eq(
              "id",
              data.id
            );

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

          for (const image of uploadedInlineImages) {
            await supabase.storage
              .from("article-images")
              .remove([
                image.storagePath,
              ]);

            await supabase
              .from("media")
              .delete()
              .eq(
                "id",
                image.id
              );
          }

          throw new Error(
            editorialError.message
          );
        }
      }

      setSuccess(
        requestedStatus ===
          "published"
          ? "Article published successfully."
          : "Draft saved successfully."
      );

      router.push(
        `/admin/edit/${data.slug}`
      );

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

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void saveArticle("draft");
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
            placeholder="Article title"
            required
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
            placeholder="article-slug"
            required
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
            The article will appear at:{" "}
            /journal/
            {slug || "article-slug"}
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
                margin:
                  "6px 0 0",
                color: "#666",
                fontSize: "14px",
              }}
            >
              This image will be
              associated with the
              article as its cover
              image.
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
            <input
              id="cover-image"
              type="file"
              accept="image/*"
              onChange={
                handleCoverChange
              }
              disabled={saving}
            />

            <p
              style={{
                margin:
                  "8px 0 0",
                fontSize: "13px",
                color: "#666",
              }}
            >
              JPG, PNG, WebP or
              another image format,
              maximum 5 MB.
            </p>

            {coverFile && (
              <div
                style={{
                  marginTop: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent:
                      "space-between",
                    alignItems:
                      "center",
                    marginBottom:
                      "10px",
                    gap: "12px",
                  }}
                >
                  <div>
                    <strong>
                      {
                        coverFile.name
                      }
                    </strong>

                    <div
                      style={{
                        marginTop:
                          "3px",
                        fontSize:
                          "13px",
                        color:
                          "#666",
                      }}
                    >
                      {(
                        coverFile.size /
                        1024 /
                        1024
                      ).toFixed(
                        2
                      )}{" "}
                      MB
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={
                      removeCover
                    }
                    disabled={
                      saving
                    }
                  >
                    Remove
                  </button>
                </div>

                {coverPreview && (
                  <img
                    src={
                      coverPreview
                    }
                    alt="Cover preview"
                    style={{
                      display:
                        "block",
                      width: "100%",
                      maxHeight:
                        "420px",
                      objectFit:
                        "cover",
                      border:
                        "1px solid #ddd",
                    }}
                  />
                )}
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

              {authors.map(
                (author) => (
                  <option
                    key={author.id}
                    value={author.id}
                  >
                    {author.name}
                  </option>
                )
              )}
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
            EDITORIAL SETTINGS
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
              Editorial settings
            </h2>

            <p
              style={{
                margin:
                  "6px 0 0",
                color: "#666",
                fontSize: "14px",
              }}
            >
              Control whether this
              article is featured and
              where it appears in the
              editorial order.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "minmax(0, 1fr) minmax(180px, 260px)",
              gap: "20px",
              alignItems: "end",
              border:
                "1px solid #ddd",
              borderRadius: "5px",
              padding: "18px",
              background: "#fafafa",
            }}
          >
            <label
              htmlFor="featured"
              style={{
                display: "flex",
                alignItems:
                  "flex-start",
                gap: "10px",
                cursor: saving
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
                    event.target
                      .checked
                  )
                }
                disabled={saving}
                style={{
                  marginTop: "3px",
                }}
              />

              <span>
                <strong
                  style={{
                    display:
                      "block",
                    marginBottom:
                      "4px",
                  }}
                >
                  Featured article
                </strong>

                <span
                  style={{
                    display:
                      "block",
                    color: "#666",
                    fontSize:
                      "13px",
                    lineHeight:
                      1.5,
                  }}
                >
                  Give this article
                  priority on the
                  homepage. Only
                  published articles
                  can appear publicly.
                </span>
              </span>
            </label>

            <div>
              <label
                htmlFor="display-order"
                style={{
                  display:
                    "block",
                  marginBottom:
                    "8px",
                  fontWeight: 600,
                }}
              >
                Editorial order
              </label>

              <input
                id="editorial-order"
                type="number"
                min={0}
                step={1}
                value={
                  editorialOrder
                }
                onChange={(
                  event
                ) => {
                  const value =
                    Number(
                      event.target
                        .value
                    );

                  setEditorialOrder(
                    Number.isFinite(
                      value
                    ) &&
                      value >= 0
                      ? Math.floor(
                          value
                        )
                      : 0
                  );
                }}
                disabled={saving}
                style={{
                  width: "100%",
                  padding:
                    "12px",
                  border:
                    "1px solid #ccc",
                  borderRadius:
                    "4px",
                  background:
                    "#fff",
                }}
              />

              <p
                style={{
                  margin:
                    "7px 0 0",
                  fontSize:
                    "13px",
                  color: "#666",
                  lineHeight:
                    1.5,
                }}
              >
                Use 1 for highest
                priority, then 2,
                3, and so on. Use
                0 when no editorial
                order is assigned.
              </p>
            </div>
          </div>
        </section>

        {/* =====================================================
            ARTICLE CONTENT
            ===================================================== */}

        <section>
          <div
            style={{
              display: "flex",
              justifyContent:
                "space-between",
              alignItems:
                "center",
              marginBottom:
                "15px",
            }}
          >
            <div>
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
                  fontSize:
                    "14px",
                }}
              >
                Build the article from paragraphs, headings, quotations, lists, links and images.
              </p>
            </div>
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
                            onClick={() => addInlineItalic(index)}
                            disabled={saving}
                          >
                            Italic
                          </button>

                          <button
                            type="button"
                            onClick={() => addInlineLink(index)}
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
          {/* Add block buttons */}

          <div
            style={{
              display: "flex",
              gap: "8px",
              marginTop:
                "14px",
              flexWrap:
                "wrap",
            }}
          >
            <button
              type="button"
              onClick={() =>
                addBlock(
                  "paragraph"
                )
              }
            >
              + Paragraph
            </button>

            <button
              type="button"
              onClick={() =>
                addBlock(
                  "heading"
                )
              }
            >
              + Heading
            </button>

            <button
              type="button"
              onClick={() =>
                addBlock(
                  "quote"
                )
              }
            >
              + Quote
            </button>
            
            <button
              type="button"
              onClick={() =>
                addBlock("link")
              }
            >
              + Link
            </button>

            <button
              type="button"
              onClick={() =>
                addBlock("image")
              }
            >
              + Image
            </button>

            <button
              type="button"
              onClick={() =>
                addBlock("list")
              }
            >
              + List
            </button>
          </div>
        </section>

        {/* =====================================================
            ERROR / SUCCESS
            ===================================================== */}

        {error && (
          <div
            style={{
              padding:
                "14px",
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
              padding:
                "14px",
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
            alignItems:
              "center",
            paddingBottom:
              "60px",
          }}
        >
          <button
            type="submit"
            disabled={saving}
            style={{
              padding:
                "12px 20px",
              border:
                "1px solid #222",
              background:
                "#fff",
              cursor: saving
                ? "not-allowed"
                : "pointer",
            }}
          >
            {saving
              ? "Saving..."
              : "Save draft"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void saveArticle(
                "published"
              )
            }
            style={{
              padding:
                "12px 20px",
              border:
                "1px solid #222",
              background:
                "#151515",
              color: "#fff",
              cursor: saving
                ? "not-allowed"
                : "pointer",
            }}
          >
            {saving
              ? "Publishing..."
              : "Publish"}
          </button>

          <Link
            href="/admin"
            style={{
              marginLeft:
                "8px",
            }}
          >
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}
