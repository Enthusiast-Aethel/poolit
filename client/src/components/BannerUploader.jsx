import { useState, useRef } from "react";
import Icon from "./Icon";
import { useToast } from "./Toast";

export default function BannerUploader({ 
  chamaId, 
  currentBanner, 
  chamaName, 
  onUploadSuccess 
}) {
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast("Only JPEG, PNG, or WebP images are allowed", "error");
      return;
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      toast("File is too large. Maximum size is 4MB", "error");
      return;
    }

    // Create preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    // Upload file
    const formData = new FormData();
    formData.append("banner", file);

    setUploading(true);
    fetch(`/api/chamas/${chamaId}/banner`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${localStorage.getItem("poolit_token")}`
      },
      body: formData
    })
      .then((res) => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.message) });
        return res.json();
      })
      .then((data) => {
        URL.revokeObjectURL(url);
        setPreviewUrl(null);
        toast("Banner uploaded successfully");
        onUploadSuccess?.(data.bannerUrl);
      })
      .catch((err) => {
        URL.revokeObjectURL(url);
        setPreviewUrl(null);
        toast(err.message || "Failed to upload banner", "error");
      })
      .finally(() => {
        setUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      });
  };

  const handleRemove = () => {
    if (!window.confirm(`Remove the banner image for ${chamaName || "this Chama"}?`)) return;

    setUploading(true);
    fetch(`/api/chamas/${chamaId}/banner`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${localStorage.getItem("poolit_token")}`
      }
    })
      .then((res) => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.message) });
        return res.json();
      })
      .then((data) => {
        toast("Banner removed successfully");
        onUploadSuccess?.(null);
      })
      .catch((err) => {
        toast(err.message || "Failed to remove banner", "error");
      })
      .finally(() => {
        setUploading(false);
      });
  };

  return (
    <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
      <h3 className="font-label-md text-label-md font-bold text-on-surface mb-4">Chama banner</h3>
      <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
        Add a custom cover image for your Chama. Recommended size: 1600x900px.
      </p>

      {currentBanner ? (
        <div className="relative mb-4">
          <img 
            src={currentBanner} 
            alt="Chama banner preview" 
            className="w-full h-48 object-cover rounded-lg"
            onLoad={() => {
              if (fileInputRef.current) {
                URL.revokeObjectURL(previewUrl);
              }
            }}
          />
          <button
            onClick={handleRemove}
            disabled={uploading}
            className="absolute top-2 right-2 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 disabled:opacity-50"
            aria-label="Remove banner"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      ) : (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-outline-variant/40 rounded-lg p-8 text-center cursor-pointer hover:border-outline-transition"
        >
          <Icon name="add_a_photo" className="text-secondary text-[32px] mb-2" />
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-1">Click to upload banner</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">JPEG, PNG, or WebP up to 4MB</p>
        </div>
      )}

      {previewUrl && (
        <div className="mt-4 relative">
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="w-full h-48 object-cover rounded-lg"
          />
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => {
                setPreviewUrl(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-label-sm text-label-sm"
            >
              Cancel
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-4 py-2 rounded-lg bg-secondary text-on-secondary font-label-sm text-label-sm disabled:opacity-50"
            >
              {uploading ? "Uploading…" : "Confirm"}
            </button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {!currentBanner && !previewUrl && (
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="mt-3 px-5 py-2 rounded-lg bg-secondary text-on-secondary font-label-sm text-label-sm font-bold disabled:opacity-50"
        >
          {uploading ? "Uploading…" : "Upload banner"}
        </button>
      )}
    </div>
  );
}