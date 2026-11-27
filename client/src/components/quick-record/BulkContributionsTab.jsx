import { useState, useEffect, useCallback } from "react";
import { useChama } from "../../context/ChamaContext";
import api from "../../api/client";
import { useToast } from "../Toast";
import { inputCls, btnPrimary, btnSecondary, PageHeader, Loading, ErrorNote } from "../ui";
import Icon from "../Icon";
import { kes } from "../../utils/format";

export default function BulkContributionsTab({ activeChama, members, contributionTypes, onSuccess, onClose }) {
  const { chamas } = useChama();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [contributions, setContributions] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    setError("");
    try {
      const res = await api.post(`/chamas/${activeChama?._id}/contributions/bulk`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      toast("Contributions imported successfully");
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to import contributions");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader 
        title="Bulk Contributions" 
        subtitle="Import contributions from a CSV file or upload multiple member contributions."
      />

      {error && <ErrorNote message={error} onRetry={() => setError("")} />}

      {loading && <Loading text="Loading contribution data..." />}

      <div className="rounded-xl bg-surface-container-lowest p-5 shadow-sm">
        <h3 className="font-label-md text-label-md font-bold text-on-surface mb-3">Add Multiple Contributions</h3>
        <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
          Upload a CSV file with member IDs/emails and contribution amounts.
        </p>

        <div className="border-2 border-dashed border-outline-variant/40 rounded-lg p-6 text-center mb-4">
          <Icon name="upload" className="text-secondary text-[32px] mb-2" />
          <p className="font-label-sm text-label-sm text-on-surface-variant mb-1">Drop file here or click</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-3">
            Supported: CSV, Excel (.xlsx) | Members will be looked up by ID or phone
          </p>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
            id="bulk-upload"
          />
          <label
            htmlFor="bulk-upload"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-secondary-container text-on-secondary font-label-md text-label-md font-bold cursor-pointer hover:bg-secondary-fixed-dim disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? "Uploading..." : "Choose File"}
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={onClose} className={btnSecondary}>Cancel</button>
      </div>
    </div>
  );
}