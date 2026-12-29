import NextImage from "next/image";

export default function CmsImage({ src, unoptimized, ...props }) {
  const isUploadedAsset = typeof src === "string" && src.startsWith("/media/uploads/");
  return <NextImage src={src} unoptimized={unoptimized ?? isUploadedAsset} {...props} />;
}
