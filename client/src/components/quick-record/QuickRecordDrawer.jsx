import { useState } from "react";
import { Modal } from "../ui";
import Icon from "../Icon";
import SinglePaymentTab from "./SinglePaymentTab";
import BulkContributionsTab from "./BulkContributionsTab";
import FinesQueueTab from "./FinesQueueTab";

const TABS = [
  { id: "single", label: "Single Payment", icon: "add_circle" },
  { id: "bulk", label: "Bulk Monthly", icon: "group_add" },
  { id: "fines", label: "Fines Queue", icon: "gavel" },
];

export default function QuickRecordDrawer({ open, onClose, initialTab = "single", onSuccess, activeChama, members, contributionTypes, fines }) {
  const [activeTab, setActiveTab] = useState(initialTab);

  if (!open) return null;

  return (
    <Modal side title="Quick Record" onClose={onClose} size="max-w-2xl">
      <div className="mb-4 border-b border-outline-variant/30">
        <div className="flex gap-2 overflow-x-auto px-1 py-2">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 font-label-sm text-label-sm font-bold transition-colors ${
                activeTab === tab.id
                  ? "bg-primary-container text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Icon name={tab.icon} className="text-[16px]" />
                {tab.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="tab-content">
        {activeTab === "single" && (
          <SinglePaymentTab 
            activeChama={activeChama} members={members} contributionTypes={contributionTypes}
            onClose={onClose} onSuccess={onSuccess} />
        )}
        {activeTab === "bulk" && (
          <BulkContributionsTab 
            activeChama={activeChama} members={members} contributionTypes={contributionTypes}
            onClose={onClose} onSuccess={onSuccess} />
        )}
        {activeTab === "fines" && (
          <FinesQueueTab 
            activeChama={activeChama} fines={fines}
            onClose={onClose} onSuccess={onSuccess} />
        )}
      </div>
    </Modal>
  );
}
