import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 240 },
    slug: { type: String, required: true, unique: true, index: true, trim: true, lowercase: true },
    legacyPath: { type: String, required: true, unique: true, trim: true },
    cover: { type: mongoose.Schema.Types.Mixed, default: null },
    excerpt: { type: String, default: "", maxlength: 1000 },
    bodyBlocks: { type: [mongoose.Schema.Types.Mixed], default: [] },
    publishedAt: { type: String, default: null },
    seo: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      required: true,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    approved: { type: Boolean, required: true, default: false },
    approvalFlags: { type: [String], default: [] },
    everPublished: { type: Boolean, required: true, default: false },
    version: { type: Number, required: true, default: 1, min: 1 },
  },
  {
    collection: "cms_posts",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const PostModel =
  mongoose.models.CmsPost || mongoose.model("CmsPost", postSchema);
