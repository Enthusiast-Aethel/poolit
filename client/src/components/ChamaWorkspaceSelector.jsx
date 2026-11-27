import { useChama } from "../context/ChamaContext";
import Icon from "./Icon";

export default function ChamaWorkspaceSelector() {
  const { chamas, activeChamaId, switchChama, loading } = useChama();
  
  if (loading || chamas.length <= 1) return null;
  
  

  return (
    <div className="relative">
      <select
        value={activeChamaId || ""}
        onChange={(e) => switchChama(e.target.value)}
        className="
          appearance-none bg-surface-container-low border border-border-subtle 
          rounded-lg px-4 py-2 pr-10 text-on-surface 
          font-body-md text-sm
          focus:outline-none focus:ring-2 focus:ring-secondary
          cursor-pointer
        "
        aria-label="Switch Chama"
      >
        {chamas.map(({ chama, role }) => (
          <option key={chama._id} value={chama._id}>
            {chama.name} ({role})
          </option>
        ))}
      </select>
      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
        <Icon name="expand_more" className="text-[20px]" />
      </div>
    </div>
  );
}