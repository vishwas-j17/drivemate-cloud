import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DriveTopNav } from "@/components/drive/DriveTopNav";
import { fileIconFor } from "@/components/drive/FileIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  FolderPlus, Upload, Grid3x3, List, Search, MoreVertical, Folder,
  Download, Share2, Trash2, Pencil, Eye, ChevronRight, Plus, Loader2, Copy,
} from "lucide-react";
import { formatBytes, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type FolderRow = { id: string; name: string; parent_id: string | null; user_id: string; is_trashed: boolean; created_at: string };
type FileRow = { id: string; name: string; folder_id: string | null; user_id: string; storage_path: string; size: number; mime_type: string | null; is_trashed: boolean; share_token: string | null; created_at: string };

type Mode = "drive" | "shared" | "trash";

interface Props { mode: Mode }

const Drive = ({ mode }: Props) => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { folderId } = useParams();
  const [folders, setFolders] = useState<FolderRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [crumbs, setCrumbs] = useState<FolderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [storageUsed, setStorageUsed] = useState(0);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renameTarget, setRenameTarget] = useState<{ kind: "file" | "folder"; id: string; name: string } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<FileRow | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth", { replace: true });
  }, [user, authLoading, navigate]);

  const loadStorage = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("files").select("size").eq("user_id", user.id).eq("is_trashed", false);
    setStorageUsed((data ?? []).reduce((s, f) => s + Number(f.size), 0));
  }, [user]);

  const loadCrumbs = useCallback(async (fid: string | null) => {
    if (!fid) return setCrumbs([]);
    const chain: FolderRow[] = [];
    let cur: string | null = fid;
    while (cur) {
      const { data } = await supabase.from("folders").select("*").eq("id", cur).maybeSingle();
      if (!data) break;
      chain.unshift(data as FolderRow);
      cur = data.parent_id;
    }
    setCrumbs(chain);
  }, []);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    if (mode === "drive") {
      const fid = folderId ?? null;
      let foldersQ = supabase.from("folders").select("*").eq("user_id", user.id).eq("is_trashed", false);
      let filesQ = supabase.from("files").select("*").eq("user_id", user.id).eq("is_trashed", false);
      if (fid) { foldersQ = foldersQ.eq("parent_id", fid); filesQ = filesQ.eq("folder_id", fid); }
      else { foldersQ = foldersQ.is("parent_id", null); filesQ = filesQ.is("folder_id", null); }
      const [f2, fl2] = await Promise.all([foldersQ.order("name"), filesQ.order("created_at", { ascending: false })]);
      setFolders((f2.data ?? []) as FolderRow[]);
      setFiles((fl2.data ?? []) as FileRow[]);
      await loadCrumbs(fid);
    } else if (mode === "shared") {
      const { data } = await supabase.from("files").select("*").eq("user_id", user.id)
        .not("share_token", "is", null).eq("is_trashed", false).order("created_at", { ascending: false });
      setFolders([]);
      setFiles((data ?? []) as FileRow[]);
      setCrumbs([]);
    } else {
      const [fRes, flRes] = await Promise.all([
        supabase.from("folders").select("*").eq("user_id", user.id).eq("is_trashed", true).order("name"),
        supabase.from("files").select("*").eq("user_id", user.id).eq("is_trashed", true).order("created_at", { ascending: false }),
      ]);
      setFolders((fRes.data ?? []) as FolderRow[]);
      setFiles((flRes.data ?? []) as FileRow[]);
      setCrumbs([]);
    }
    setLoading(false);
  }, [user, folderId, mode, loadCrumbs]);

  useEffect(() => { load(); loadStorage(); }, [load, loadStorage]);

  const createFolder = async () => {
    if (!user || !newFolderName.trim()) return;
    const { error } = await supabase.from("folders").insert({
      user_id: user.id,
      name: newFolderName.trim(),
      parent_id: folderId ?? null,
    });
    if (error) toast.error(error.message);
    else { toast.success("Folder created"); setNewFolderOpen(false); setNewFolderName(""); load(); }
  };

  const uploadFiles = async (filesToUpload: FileList | File[]) => {
    if (!user) return;
    const arr = Array.from(filesToUpload);
    for (const file of arr) {
      const path = `${user.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("drive").upload(path, file);
      if (upErr) { toast.error(`${file.name}: ${upErr.message}`); continue; }
      const { error: dbErr } = await supabase.from("files").insert({
        user_id: user.id,
        folder_id: folderId ?? null,
        name: file.name,
        storage_path: path,
        size: file.size,
        mime_type: file.type || null,
      });
      if (dbErr) toast.error(`${file.name}: ${dbErr.message}`);
    }
    toast.success(`Uploaded ${arr.length} file${arr.length > 1 ? "s" : ""}`);
    load(); loadStorage();
  };

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) uploadFiles(e.target.files);
    e.target.value = "";
  };

  const downloadFile = async (f: FileRow) => {
    const { data, error } = await supabase.storage.from("drive").createSignedUrl(f.storage_path, 60);
    if (error || !data) return toast.error("Download failed");
    const a = document.createElement("a");
    a.href = data.signedUrl;
    a.download = f.name;
    a.click();
  };

  const previewOpen = async (f: FileRow) => {
    setPreviewFile(f);
    const { data } = await supabase.storage.from("drive").createSignedUrl(f.storage_path, 300);
    setPreviewUrl(data?.signedUrl ?? null);
  };

  const trashFile = async (f: FileRow) => {
    await supabase.from("files").update({ is_trashed: true }).eq("id", f.id);
    toast.success("Moved to trash");
    load(); loadStorage();
  };
  const trashFolder = async (f: FolderRow) => {
    await supabase.from("folders").update({ is_trashed: true }).eq("id", f.id);
    toast.success("Folder moved to trash"); load();
  };
  const restoreFile = async (f: FileRow) => {
    await supabase.from("files").update({ is_trashed: false }).eq("id", f.id);
    load(); loadStorage();
  };
  const restoreFolder = async (f: FolderRow) => {
    await supabase.from("folders").update({ is_trashed: false }).eq("id", f.id);
    load();
  };
  const deleteFilePerm = async (f: FileRow) => {
    await supabase.storage.from("drive").remove([f.storage_path]);
    await supabase.from("files").delete().eq("id", f.id);
    toast.success("Deleted permanently"); load(); loadStorage();
  };
  const deleteFolderPerm = async (f: FolderRow) => {
    await supabase.from("folders").delete().eq("id", f.id);
    toast.success("Folder deleted"); load();
  };

  const renameSubmit = async () => {
    if (!renameTarget || !renameValue.trim()) return;
    const table = renameTarget.kind === "file" ? "files" : "folders";
    await supabase.from(table).update({ name: renameValue.trim() }).eq("id", renameTarget.id);
    setRenameTarget(null); load();
  };

  const shareFile = async (f: FileRow) => {
    let token = f.share_token;
    if (!token) {
      token = crypto.randomUUID();
      await supabase.from("files").update({ share_token: token }).eq("id", f.id);
    }
    setShareUrl(`${window.location.origin}/share/${token}`);
    load();
  };
  const unshareFile = async (f: FileRow) => {
    await supabase.from("files").update({ share_token: null }).eq("id", f.id);
    toast.success("Sharing disabled"); load();
  };

  const filteredFolders = folders.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));
  const filteredFiles = files.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    if (mode !== "drive") return;
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  };

  if (authLoading) return null;

  const title = mode === "drive" ? "My Drive" : mode === "shared" ? "Shared" : "Trash";

  return (
    <div className="flex flex-col min-h-screen w-full bg-background">
      <DriveTopNav storageUsed={storageUsed} />
      <main
        className={cn("flex-1 min-w-0 relative", dragOver && "ring-2 ring-primary ring-inset")}
        onDragOver={(e) => { e.preventDefault(); if (mode === "drive") setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {dragOver && (
          <div className="absolute inset-0 z-50 bg-primary/10 backdrop-blur-sm flex items-center justify-center pointer-events-none">
            <div className="bg-card border-2 border-dashed border-primary rounded-2xl p-12 text-center">
              <Upload className="h-10 w-10 mx-auto mb-3 text-primary" />
              <p className="font-display text-lg font-semibold">Drop to upload</p>
            </div>
          </div>
        )}

        <div className="border-b sticky top-0 bg-background/80 backdrop-blur z-10">
          <div className="px-6 py-4 flex items-center gap-4">
            <h1 className="text-2xl font-bold font-display">{title}</h1>
            <div className="flex-1 max-w-md ml-4 relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search in drive..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1 border rounded-lg p-0.5">
              <Button size="icon" variant={view === "grid" ? "secondary" : "ghost"} className="h-8 w-8" onClick={() => setView("grid")}>
                <Grid3x3 className="h-4 w-4" />
              </Button>
              <Button size="icon" variant={view === "list" ? "secondary" : "ghost"} className="h-8 w-8" onClick={() => setView("list")}>
                <List className="h-4 w-4" />
              </Button>
            </div>
            {mode === "drive" && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="shadow-elegant"><Plus className="h-4 w-4 mr-1" /> New</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setNewFolderOpen(true)}>
                    <FolderPlus className="h-4 w-4 mr-2" /> New folder
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-4 w-4 mr-2" /> Upload files
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={onPickFiles} />
          </div>

          {mode === "drive" && (
            <div className="px-6 pb-3 flex items-center text-sm text-muted-foreground gap-1">
              <Link to="/drive" className="hover:text-foreground">My Drive</Link>
              {crumbs.map((c) => (
                <span key={c.id} className="flex items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5" />
                  <Link to={`/drive/folder/${c.id}`} className="hover:text-foreground">{c.name}</Link>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-10 pb-12">
          {/* SECTION 1 — Hero upload zone (always visible in drive mode) */}
          {mode === "drive" && (
            <section className="px-6 pt-6">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="relative overflow-hidden rounded-2xl border-2 border-dashed border-primary/40 bg-gradient-to-br from-primary/5 via-background to-accent/30 p-8 md:p-10 cursor-pointer hover:border-primary hover:shadow-elegant transition-all group"
              >
                <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
                  <div className="h-16 w-16 md:h-20 md:w-20 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/20 transition-transform">
                    <Upload className="h-8 w-8 md:h-10 md:w-10 text-primary" />
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <h2 className="font-display text-xl md:text-2xl font-bold mb-1">Drop files to upload</h2>
                    <p className="text-sm text-muted-foreground">
                      or click anywhere in this area to browse — files land in <span className="font-medium text-foreground">{crumbs.length ? crumbs[crumbs.length - 1].name : "My Drive"}</span>
                    </p>
                  </div>
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button size="lg" onClick={() => fileInputRef.current?.click()} className="shadow-elegant">
                      <Upload className="h-4 w-4 mr-2" /> Upload
                    </Button>
                    <Button size="lg" variant="outline" onClick={() => setNewFolderOpen(true)}>
                      <FolderPlus className="h-4 w-4 mr-2" /> New folder
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Loading / empty state */}
          {loading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : filteredFolders.length === 0 && filteredFiles.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground px-6">
              <Folder className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p>{mode === "trash" ? "Trash is empty" : mode === "shared" ? "No shared files yet" : "Nothing here yet — upload your first file above."}</p>
            </div>
          ) : view === "grid" ? (
            <>
              {/* SECTION 2 — Folders */}
              {filteredFolders.length > 0 && (
                <section className="px-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-semibold">Folders</h2>
                    <span className="text-xs text-muted-foreground">{filteredFolders.length} {filteredFolders.length === 1 ? "folder" : "folders"}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filteredFolders.map((f) => (
                      <FolderCard key={f.id} folder={f} mode={mode}
                        onOpen={() => navigate(`/drive/folder/${f.id}`)}
                        onRename={() => { setRenameTarget({ kind: "folder", id: f.id, name: f.name }); setRenameValue(f.name); }}
                        onTrash={() => trashFolder(f)}
                        onRestore={() => restoreFolder(f)}
                        onDelete={() => deleteFolderPerm(f)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* SECTION 3 — Recent files */}
              {filteredFiles.length > 0 && (
                <section className="px-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-semibold">{mode === "drive" ? "Recent files" : "Files"}</h2>
                    <span className="text-xs text-muted-foreground">{filteredFiles.length} {filteredFiles.length === 1 ? "file" : "files"}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filteredFiles.map((f) => (
                      <FileCard key={f.id} file={f} mode={mode}
                        onPreview={() => previewOpen(f)}
                        onDownload={() => downloadFile(f)}
                        onShare={() => shareFile(f)}
                        onUnshare={() => unshareFile(f)}
                        onRename={() => { setRenameTarget({ kind: "file", id: f.id, name: f.name }); setRenameValue(f.name); }}
                        onTrash={() => trashFile(f)}
                        onRestore={() => restoreFile(f)}
                        onDelete={() => deleteFilePerm(f)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <section className="px-6">
              <div className="border rounded-xl overflow-hidden bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-muted-foreground text-xs uppercase">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">Name</th>
                      <th className="text-left px-4 py-3 font-medium">Size</th>
                      <th className="text-left px-4 py-3 font-medium">Modified</th>
                      <th className="px-4 py-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFolders.map((f) => (
                      <tr key={f.id} className="border-t hover:bg-muted/30 cursor-pointer"
                        onClick={() => mode === "drive" && navigate(`/drive/folder/${f.id}`)}>
                        <td className="px-4 py-3 flex items-center gap-2">
                          <Folder className="h-4 w-4 text-primary" /> {f.name}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">—</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(f.created_at)}</td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <FolderMenu folder={f} mode={mode}
                            onRename={() => { setRenameTarget({ kind: "folder", id: f.id, name: f.name }); setRenameValue(f.name); }}
                            onTrash={() => trashFolder(f)} onRestore={() => restoreFolder(f)} onDelete={() => deleteFolderPerm(f)}
                          />
                        </td>
                      </tr>
                    ))}
                    {filteredFiles.map((f) => {
                      const Icon = fileIconFor(f.mime_type);
                      return (
                        <tr key={f.id} className="border-t hover:bg-muted/30 cursor-pointer" onClick={() => previewOpen(f)}>
                          <td className="px-4 py-3 flex items-center gap-2">
                            <Icon className="h-4 w-4 text-muted-foreground" /> {f.name}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{formatBytes(f.size)}</td>
                          <td className="px-4 py-3 text-muted-foreground">{formatDate(f.created_at)}</td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <FileMenu file={f} mode={mode}
                              onPreview={() => previewOpen(f)} onDownload={() => downloadFile(f)}
                              onShare={() => shareFile(f)} onUnshare={() => unshareFile(f)}
                              onRename={() => { setRenameTarget({ kind: "file", id: f.id, name: f.name }); setRenameValue(f.name); }}
                              onTrash={() => trashFile(f)} onRestore={() => restoreFile(f)} onDelete={() => deleteFilePerm(f)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* New folder dialog */}
      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New folder</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createFolder()} autoFocus />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNewFolderOpen(false)}>Cancel</Button>
            <Button onClick={createFolder}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename dialog */}
      <Dialog open={!!renameTarget} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Rename</DialogTitle></DialogHeader>
          <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && renameSubmit()} autoFocus />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>Cancel</Button>
            <Button onClick={renameSubmit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share dialog */}
      <Dialog open={!!shareUrl} onOpenChange={(o) => !o && setShareUrl(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share link</DialogTitle>
            <DialogDescription>Anyone with this link can view and download the file.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Input readOnly value={shareUrl ?? ""} />
            <Button onClick={() => { navigator.clipboard.writeText(shareUrl!); toast.success("Copied"); }}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview dialog */}
      <Dialog open={!!previewFile} onOpenChange={(o) => { if (!o) { setPreviewFile(null); setPreviewUrl(null); } }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="truncate">{previewFile?.name}</DialogTitle>
            <DialogDescription>
              {previewFile && `${formatBytes(previewFile.size)} · ${formatDate(previewFile.created_at)}`}
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted rounded-lg overflow-hidden flex items-center justify-center min-h-[400px] max-h-[70vh]">
            {!previewUrl ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : previewFile?.mime_type?.startsWith("image/") ? (
              <img src={previewUrl} alt={previewFile.name} className="max-w-full max-h-[70vh] object-contain" />
            ) : previewFile?.mime_type === "application/pdf" ? (
              <iframe src={previewUrl} className="w-full h-[70vh]" title={previewFile.name} />
            ) : previewFile?.mime_type?.startsWith("video/") ? (
              <video src={previewUrl} controls className="max-w-full max-h-[70vh]" />
            ) : previewFile?.mime_type?.startsWith("audio/") ? (
              <audio src={previewUrl} controls />
            ) : (
              <div className="text-center text-muted-foreground p-12">
                <p className="mb-3">No preview available</p>
                <Button onClick={() => previewFile && downloadFile(previewFile)}>
                  <Download className="h-4 w-4 mr-2" /> Download
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

interface FolderCardProps {
  folder: FolderRow;
  mode: Mode;
  onOpen: () => void;
  onRename: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

const FolderCard = ({ folder, mode, onOpen, onRename, onTrash, onRestore, onDelete }: FolderCardProps) => (
  <div className="group relative p-4 rounded-xl border bg-card hover:shadow-card hover:border-primary/30 transition-all cursor-pointer"
    onDoubleClick={mode === "drive" ? onOpen : undefined}
    onClick={mode === "drive" ? onOpen : undefined}>
    <div className="flex items-start justify-between mb-3">
      <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center">
        <Folder className="h-5 w-5 text-accent-foreground" />
      </div>
      <div onClick={(e) => e.stopPropagation()} className="opacity-0 group-hover:opacity-100 transition-opacity">
        <FolderMenu folder={folder} mode={mode} onRename={onRename} onTrash={onTrash} onRestore={onRestore} onDelete={onDelete} />
      </div>
    </div>
    <p className="font-medium text-sm truncate">{folder.name}</p>
    <p className="text-xs text-muted-foreground mt-1">{formatDate(folder.created_at)}</p>
  </div>
);

interface FileCardProps {
  file: FileRow;
  mode: Mode;
  onPreview: () => void;
  onDownload: () => void;
  onShare: () => void;
  onUnshare: () => void;
  onRename: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

const FileCard = ({ file, mode, onPreview, onDownload, onShare, onUnshare, onRename, onTrash, onRestore, onDelete }: FileCardProps) => {
  const Icon = fileIconFor(file.mime_type);
  return (
    <div className="group relative p-4 rounded-xl border bg-card hover:shadow-card hover:border-primary/30 transition-all cursor-pointer"
      onClick={onPreview}>
      <div className="flex items-start justify-between mb-3">
        <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
          <Icon className="h-5 w-5 text-secondary-foreground" />
        </div>
        <div onClick={(e) => e.stopPropagation()} className="opacity-0 group-hover:opacity-100 transition-opacity">
          <FileMenu file={file} mode={mode} onPreview={onPreview} onDownload={onDownload}
            onShare={onShare} onUnshare={onUnshare} onRename={onRename}
            onTrash={onTrash} onRestore={onRestore} onDelete={onDelete} />
        </div>
      </div>
      <p className="font-medium text-sm truncate">{file.name}</p>
      <p className="text-xs text-muted-foreground mt-1">{formatBytes(file.size)} · {formatDate(file.created_at)}</p>
    </div>
  );
};

interface FolderMenuProps {
  folder: FolderRow;
  mode: Mode;
  onRename: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

const FolderMenu = ({ folder, mode, onRename, onTrash, onRestore, onDelete }: FolderMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {mode === "drive" && <DropdownMenuItem onClick={onRename}><Pencil className="h-4 w-4 mr-2" /> Rename</DropdownMenuItem>}
      {mode === "drive" && <DropdownMenuItem onClick={onTrash} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" /> Move to trash</DropdownMenuItem>}
      {mode === "trash" && <DropdownMenuItem onClick={onRestore}>Restore</DropdownMenuItem>}
      {mode === "trash" && <DropdownMenuItem onClick={onDelete} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" /> Delete forever</DropdownMenuItem>}
    </DropdownMenuContent>
  </DropdownMenu>
);

interface FileMenuProps {
  file: FileRow;
  mode: Mode;
  onPreview: () => void;
  onDownload: () => void;
  onShare: () => void;
  onUnshare: () => void;
  onRename: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

const FileMenu = ({ file, mode, onPreview, onDownload, onShare, onUnshare, onRename, onTrash, onRestore, onDelete }: FileMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button size="icon" variant="ghost" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={onPreview}><Eye className="h-4 w-4 mr-2" /> Preview</DropdownMenuItem>
      <DropdownMenuItem onClick={onDownload}><Download className="h-4 w-4 mr-2" /> Download</DropdownMenuItem>
      {mode !== "trash" && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onShare}><Share2 className="h-4 w-4 mr-2" /> {file.share_token ? "Copy share link" : "Share"}</DropdownMenuItem>
          {file.share_token && <DropdownMenuItem onClick={onUnshare}>Stop sharing</DropdownMenuItem>}
          <DropdownMenuItem onClick={onRename}><Pencil className="h-4 w-4 mr-2" /> Rename</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onTrash} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" /> Move to trash</DropdownMenuItem>
        </>
      )}
      {mode === "trash" && (
        <>
          <DropdownMenuItem onClick={onRestore}>Restore</DropdownMenuItem>
          <DropdownMenuItem onClick={onDelete} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" /> Delete forever</DropdownMenuItem>
        </>
      )}
    </DropdownMenuContent>
  </DropdownMenu>
);

export default Drive;
