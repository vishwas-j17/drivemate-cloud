import { File, FileImage, FileText, FileVideo, FileAudio, FileArchive, FileCode } from "lucide-react";

export const fileIconFor = (mime?: string | null) => {
  if (!mime) return File;
  if (mime.startsWith("image/")) return FileImage;
  if (mime.startsWith("video/")) return FileVideo;
  if (mime.startsWith("audio/")) return FileAudio;
  if (mime === "application/pdf" || mime.startsWith("text/")) return FileText;
  if (mime.includes("zip") || mime.includes("rar") || mime.includes("tar")) return FileArchive;
  if (mime.includes("json") || mime.includes("javascript") || mime.includes("xml")) return FileCode;
  return File;
};
