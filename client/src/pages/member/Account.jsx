import { useState, useRef, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/client";
import { useToast } from "../../components/Toast";
import { Avatar } from "../../components/ui";
import Icon from "../../components/Icon";
import PasswordForm from "../../components/PasswordForm";
import { ROLE_LABEL } from "../../utils/labels";

export default function Account() {
  const { user, setAvatar, loading } = useAuth();
  const toast = useToast();

  // Show loading state while auth is resolving
  if (loading || !user) {
    return <div className="py-16 text-center text-on-surface-variant font-body-md">Loading…</div>;
  }

  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const handleAvatarClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast("Please select a JPG, PNG, or WebP image file", "error");
      return;
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      toast("Image must be less than 2MB", "error");
      return;
    }

    // Create preview
    const preview = URL.createObjectURL(file);
    setPreviewUrl(preview);

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const { data } = await api.post("/users/me/avatar", formData);

      // Update user avatar in context
      setAvatar(data.avatarUrl);
      toast("Profile photo updated");
    } catch (e) {
      toast(e.response?.data?.message || "Failed to upload photo", "error");
    } finally {
      setUploading(false);
      URL.revokeURL(preview);
      setPreviewUrl(null);
    }
  }, [setAvatar, toast]);

  const handleRemoveAvatar = useCallback(async () => {
    if (!window.confirm("Remove your profile photo? You'll see initials instead.")) return;

    setUploading(true);
    try {
      const { data } = await api.delete("/users/me/avatar");
      setAvatar(null);
      toast("Profile photo removed");
    } catch (e) {
      toast(e.response?.data?.message || "Failed to remove photo", "error");
    } finally {
      setUploading(false);
    }
  }, [setAvatar, toast]);

  const hasAvatar = user?.avatarUrl;

  return (
    <div className="px-margin-mobile flex flex-col gap-space-md pt-space-md pb-space-lg">
      <div>
        <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface font-extrabold tracking-tight">My account</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">Your details and your password.</p>
      </div>

      <section className="rounded-xl bg-surface-container-lowest p-4 shadow-sm flex items-center gap-4">
        <div className="relative">
          <Avatar name={user.name} size="w-14 h-14" avatarUrl={previewUrl || user.avatarUrl} />
          <button
            type="button"
            onClick={handleAvatarClick}
            disabled={uploading}
            className="absolute -bottom-1 -right-1 w-5 h-5 bg-secondary-container text-on-secondary-container rounded-full flex items-center justify-center hover:bg-secondary-fixed-dim transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Change profile photo"
            title="Change profile photo"
          >
            <Icon name="edit" className="text-[10px]" />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/jpeg,image/png,image/webp"
            hidden
          />
        </div>
        <div className="min-w-0">
          <p className="font-headline-sm text-headline-sm font-bold text-primary-container truncate">{user.name}</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{ROLE_LABEL[user.role]}{user.memberNo ? ` · #${user.memberNo}` : ""}</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{user.phone}</p>
        </div>
        {hasAvatar && (
          <button
            onClick={handleRemoveAvatar}
            disabled={uploading}
            className="ml-auto px-3 py-1.5 rounded-lg bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-bold hover:bg-surface-container-high disabled:opacity-50"
            aria-label="Remove profile photo"
          >
            <Icon name="close" className="text-[16px]" />
          </button>
        )}
      </section>

      {uploading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-lg flex items-center gap-3">
            <Icon name="sync" className="text-secondary animate-spin" />
            <span className="font-body-md text-body-md">Uploading...</span>
          </div>
        </div>
      )}

      <section className="rounded-xl bg-surface-container-lowest p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-1"><Icon name="key" className="text-secondary" /><h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Change password</h3></div>
        <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">If you forget it, ask the chairperson to give you a new temporary one.</p>
        <PasswordForm />
      </section>

      <button onClick={() => {
        localStorage.removeItem("poolit_token");
        window.location.assign("/login");
      }} className="min-h-[48px] rounded-xl bg-surface-container text-on-surface-variant font-label-lg text-label-lg font-bold flex items-center justify-center gap-2">
        <Icon name="logout" className="text-[20px]" /> Sign out
      </button>
    </div>
  );
}
