import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Icon from "../../components/Icon";
import { kes } from "../../utils/format";
import RegisterGroupModal from "./RegisterGroupModal";

export default function SuperAdminConsole() {
  const { user } = useAuth();
  const [chamas, setChamas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadChamas = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/super-admin/chamas");
      const list = Array.isArray(res.data) ? res.data : res.data?.chamas || [];
      setChamas(list);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load registered groups.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChamas();
  }, []);

  const stats = useMemo(() => {
    const totalGroups = chamas.length;
    const activeGroups = chamas.filter((c) => (c.status || "active") === "active").length;
    const totalMembers = chamas.reduce((sum, c) => sum + (c.memberCount || c.membersCount || 0), 0);
    return { totalGroups, activeGroups, totalMembers };
  }, [chamas]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chamas;
    return chamas.filter((c) => {
      const chairName = c.chairperson?.name || c.chairpersonName || "";
      const chairPhone = c.chairperson?.phone || c.chairpersonPhone || "";
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.registrationNumber || "").toLowerCase().includes(q) ||
        chairName.toLowerCase().includes(q) ||
        chairPhone.toLowerCase().includes(q)
      );
    });
  }, [chamas, search]);

  const handleToggleStatus = async (chama) => {
    const current = chama.status || "active";
    const nextStatus = current === "active" ? "suspended" : "active";
    setTogglingId(chama._id);
    try {
      await api.patch(`/super-admin/chamas/${chama._id}/status`, { status: nextStatus });
      setChamas((prev) =>
        prev.map((item) => (item._id === chama._id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update group status.");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6">
      {/* Platform Owner Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl p-6 lg:p-8 text-white shadow-md">
        <img
          src="/images/heroes/anthony-mckissic-t-Kzi9Wqdko-unsplash.jpg"
          alt="Platform hero"
          className="absolute inset-0 w-full h-full object-cover object-center top-0"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#093E3B]/70 to-[#136B64]/70" />
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#C89B3C]/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C89B3C]/20 text-[#C89B3C] font-label-sm text-label-sm font-bold mb-3">
              <Icon name="verified_user" fill className="text-[14px]" />
              Platform Super Admin
            </span>
            <h1 className="font-headline-lg text-headline-lg font-bold tracking-tight">
              Welcome, {user?.name || "Platform Owner"}
            </h1>
            <p className="font-body-md text-body-md text-white/85 mt-1 max-w-xl">
              Onboard new Chama groups, assign their Chairpersons, and monitor active tenant workspaces across PoolIt.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#C89B3C] text-[#093E3B] font-label-lg text-label-lg font-extrabold hover:brightness-105 transition shadow-sm shrink-0"
          >
            <Icon name="add_business" className="text-[20px]" />
            Register New Group
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-surface-container-lowest p-5 shadow-sm border border-outline-variant/20">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-on-surface-variant font-bold">Total Groups</span>
            <Icon name="account_balance" className="text-[#136B64] text-[22px]" />
          </div>
          <div className="mt-2 font-headline-lg text-headline-lg font-extrabold text-[#093E3B]">
            {stats.totalGroups}
          </div>
          <p className="text-body-sm text-on-surface-variant mt-0.5">{stats.activeGroups} active workspaces</p>
        </div>

        <div className="rounded-xl bg-surface-container-lowest p-5 shadow-sm border border-outline-variant/20">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-on-surface-variant font-bold">Active Chamas</span>
            <Icon name="check_circle" className="text-[#136B64] text-[22px]" />
          </div>
          <div className="mt-2 font-headline-lg text-headline-lg font-extrabold text-[#136B64]">
            {stats.activeGroups}
          </div>
          <p className="text-body-sm text-on-surface-variant mt-0.5">
            {stats.totalGroups - stats.activeGroups} suspended
          </p>
        </div>

        <div className="rounded-xl bg-surface-container-lowest p-5 shadow-sm border border-outline-variant/20">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-label-md text-on-surface-variant font-bold">Total Platform Members</span>
            <Icon name="groups" className="text-[#C89B3C] text-[22px]" />
          </div>
          <div className="mt-2 font-headline-lg text-headline-lg font-extrabold text-[#093E3B]">
            {stats.totalMembers}
          </div>
          <p className="text-body-sm text-on-surface-variant mt-0.5">Across all registered groups</p>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm">
          {error}
        </div>
      )}

      {/* Registered Chamas Table */}
      <section className="rounded-2xl bg-surface-container-lowest shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="p-5 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">Registered Chama Groups</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Each group's Chairperson manages their own members and ledgers.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]" />
            <input
              type="text"
              placeholder="Search group, reg no, or chair..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-outline-variant bg-surface text-body-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-on-surface-variant font-body-md">Loading registered groups...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-on-surface-variant font-body-md">
            No Chama groups found. Click <strong>Register New Group</strong> to onboard your first group.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/20 bg-surface-container-low/60 font-label-sm text-label-sm uppercase text-on-surface-variant">
                  <th className="py-3.5 px-5">Group Name</th>
                  <th className="py-3.5 px-4">Chairperson</th>
                  <th className="py-3.5 px-4">Members</th>
                  <th className="py-3.5 px-4">Contribution</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 font-body-md text-body-md">
                {filtered.map((chama) => {
                  const status = chama.status || "active";
                  const isActive = status === "active";
                  const chairName = chama.chairperson?.name || chama.chairpersonName || "Unassigned";
                  const chairPhone = chama.chairperson?.phone || chama.chairpersonPhone || "";
                  const count = chama.memberCount ?? chama.membersCount ?? 0;

                  return (
                    <tr key={chama._id} className="hover:bg-surface-container-low/40 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-on-surface">{chama.name}</div>
                        <div className="text-body-sm text-on-surface-variant">
                          {chama.registrationNumber || "No Reg #"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-on-surface">{chairName}</div>
                        {chairPhone && <div className="text-body-sm text-on-surface-variant">{chairPhone}</div>}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{count}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold">{kes(chama.contributionAmount || 0)}</span>
                        <span className="text-body-sm text-on-surface-variant capitalize">
                          {" "}/ {chama.contributionFrequency || "monthly"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-bold capitalize ${
                            isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={togglingId === chama._id}
                          onClick={() => handleToggleStatus(chama)}
                          className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm font-bold border transition ${
                            isActive
                              ? "border-red-300 text-red-700 hover:bg-red-50"
                              : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                          } disabled:opacity-50`}
                        >
                          {togglingId === chama._id
                            ? "Updating..."
                            : isActive
                            ? "Suspend"
                            : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RegisterGroupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadChamas}
      />
    </div>
  );
}