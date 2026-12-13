"use client";

import React, { useRef, useState } from "react";
import { Upload, X, Loader2, FileCheck2 } from "lucide-react";
import { toast } from "sonner";

export interface UploadedLogoData {
  uploadId: string;
  url: string;
  filename: string;
}

interface LogoUploadBoxProps {
  uploadedLogo: UploadedLogoData | null;
  onLogoChange: (logo: UploadedLogoData | null) => void;
  instructions: string;
  onInstructionsChange: (val: string) => void;
}

export function LogoUploadBox({
  uploadedLogo,
  onLogoChange,
  instructions,
  onInstructionsChange,
}: LogoUploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const compressImageIfNeeded = async (file: File): Promise<File> => {
    const isRaster = /^image\/(png|jpeg|jpg|webp)$/i.test(file.type);
    if (!isRaster || file.size <= 3.5 * 1024 * 1024) return file;

    return new Promise((resolve) => {
      const img = new window.Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxDim = 2000;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const name = file.name.replace(/\.[^.]+$/, ".png");
            resolve(new File([blob], name, { type: "image/png" }));
          },
          "image/png",
          0.92
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    if (rawFile.size > 20 * 1024 * 1024) {
      toast.error("File is too large. Maximum size is 20 MB.");
      e.target.value = "";
      return;
    }

    setIsUploading(true);
    try {
      const file = await compressImageIfNeeded(rawFile);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "logo");

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });

      const rawText = await res.text();
      let data: {
        success?: boolean;
        error?: string;
        uploadId?: string;
        url?: string;
        filename?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        if (res.status === 413) {
          throw new Error("File is too large for upload (max 4 MB). Please use a smaller image or PNG/SVG.");
        }
        throw new Error(`Upload failed (${res.status}). Please try a PNG, JPG, SVG, or PDF file.`);
      }

      if (!res.ok || !data.success || !data.uploadId || !data.url) {
        throw new Error(data.error || "Upload failed");
      }

      onLogoChange({
        uploadId: data.uploadId,
        url: data.url,
        filename: data.filename || file.name,
      });
      toast.success("Logo uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload logo.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const isPreviewableImage =
    uploadedLogo?.url &&
    (uploadedLogo.url.startsWith("data:image/") ||
      /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(uploadedLogo.filename || uploadedLogo.url));

  return (
    <div className="p-4 bg-paper-pure border-2 border-ink rounded-sm shadow-stamp-sm space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.pdf,.ai,.cdr,.svg,image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload your logo file"
      />

      {!uploadedLogo ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className="w-full flex items-center gap-3.5 p-3.5 rounded-xs border-2 border-dashed border-ink/35 hover:border-violet bg-paper/60 hover:bg-lilac/15 text-left transition-colors disabled:opacity-60"
        >
          <div className="h-10 w-10 rounded-xs bg-violet/15 border border-violet/30 text-violet flex items-center justify-center shrink-0">
            {isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Upload className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-ink">
              {isUploading ? "Uploading logo..." : "Upload your logo"}
            </div>
            <div className="font-mono text-[11px] text-ink/60 truncate">
              PNG, JPG, PDF, AI, CDR or SVG • up to 20 MB
            </div>
          </div>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xs border-2 border-violet bg-lilac/15">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-xs border border-ink/20 bg-white flex items-center justify-center shrink-0 overflow-hidden">
              {isPreviewableImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={uploadedLogo.url}
                  alt={uploadedLogo.filename}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <FileCheck2 className="h-5 w-5 text-violet" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-mono text-xs font-bold text-ink truncate">
                {uploadedLogo.filename}
              </div>
              <div className="font-mono text-[10px] text-emerald-700 font-semibold">
                Logo attached to order
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onLogoChange(null)}
            aria-label="Remove uploaded logo"
            className="p-1.5 rounded-xs border border-ink/20 bg-white hover:bg-rose-50 text-ink/70 hover:text-rose-600 transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <textarea
        value={instructions}
        onChange={(e) => onInstructionsChange(e.target.value)}
        placeholder="Any text or special instructions?"
        rows={2}
        maxLength={500}
        className="w-full px-3 py-2.5 rounded-xs border border-ink/30 bg-white font-sans text-xs text-ink placeholder:text-ink/45 focus:outline-none focus:border-violet resize-none"
      />

      <p className="font-sans text-[11px] text-ink/65 leading-snug">
        Our team designs it for you and sends a preview on WhatsApp to approve before printing.
      </p>
    </div>
  );
}
