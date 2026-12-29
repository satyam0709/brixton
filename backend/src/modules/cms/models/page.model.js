import mongoose from "mongoose";

const pageSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      index: true,
      enum: ["home", "aboutus", "contactus", "blogs"],
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    sections: { type: [mongoose.Schema.Types.Mixed], default: [] },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    seo: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      required: true,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    approved: { type: Boolean, required: true, default: false },
    approvalFlags: { type: [String], default: [] },
    version: { type: Number, required: true, default: 1, min: 1 },
  },
  {
    collection: "cms_pages",
    timestamps: true,
    bufferCommands: false,
    autoCreate: false,
    autoIndex: false,
    versionKey: false,
  }
);

export const PageModel =
  mongoose.models.CmsPage || mongoose.model("CmsPage", pageSchema);
