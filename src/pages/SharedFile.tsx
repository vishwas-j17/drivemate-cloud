import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Cloud, Download, Loader2 } from "lucide-react";
import { formatBytes, formatDate } from "@/lib/format";
import { fileIconFor } from "@/components/drive/FileIcon";

type FileRow = { id: string; name: string; folder_id: string | null; user_id: string; storage_path: string; size: number; mime_type: string | null; is_trashed: boolean; share_token: string | null; created_at: string };

const SharedFile = () => {
  const { token } = useParams();
  const [file, setFile] = useState<FileRow | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      if (!token) return;
      const { data } = await supabase.from("files").select("*").eq("share_token", token).maybeSingle();
      if (!data) { setNotFound(true); setLoading(false); return; }
      setFile(data);
      const { data: signed } = await supabase.storage.from("drive").createSignedUrl(data.storage_path, 3600);
      setUrl(signed?.signedUrl ?? null);
      setLoading(false);
    })();
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-subtle flex flex-col">
      <header className="container py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-primary flex items-center justify-center shadow-elegant">
            <Cloud className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl">Cloudify</span>
        </Link>
      </header>

      <main className="flex-1 container py-10 flex items-center justify-center">
        {loading ? (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        ) : notFound ? (
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-2">Link not found</h1>
            <p className="text-muted-foreground">This share link is invalid or has been disabled.</p>
          </div>
        ) : file && (
          <div className="w-full max-w-4xl">
            <div className="bg-card border rounded-2xl shadow-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-14 w-14 rounded-xl bg-accent flex items-center justify-center shrink-0">
                  {(() => { const I = fileIconFor(file.mime_type); return <I className="h-7 w-7 text-accent-foreground" />; })()}
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="font-display font-bold text-xl truncate">{file.name}</h1>
                  <p className="text-sm text-muted-foreground">{formatBytes(file.size)} · {formatDate(file.created_at)}</p>
                </div>
                {url && (
                  <Button asChild className="shadow-elegant">
                    <a href={url} download={file.name}><Download className="h-4 w-4 mr-2" /> Download</a>
                  </Button>
                )}
              </div>
              {url && (
                <div className="bg-muted rounded-xl overflow-hidden flex items-center justify-center min-h-[400px]">
                  {file.mime_type?.startsWith("image/") ? (
                    <img src={url} alt={file.name} className="max-w-full max-h-[70vh] object-contain" />
                  ) : file.mime_type === "application/pdf" ? (
                    <iframe src={url} className="w-full h-[70vh]" title={file.name} />
                  ) : file.mime_type?.startsWith("video/") ? (
                    <video src={url} controls className="max-w-full max-h-[70vh]" />
                  ) : file.mime_type?.startsWith("audio/") ? (
                    <audio src={url} controls />
                  ) : (
                    <p className="text-muted-foreground p-12">No preview available — download to view.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SharedFile;
