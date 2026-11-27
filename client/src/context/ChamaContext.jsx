import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../api/client";
import { useAuth } from "./AuthContext";

const ChamaContext = createContext(null);
export const useChama = () => useContext(ChamaContext);

export function ChamaProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [chamas, setChamas] = useState([]);
  const [activeChamaId, setActiveChamaId] = useState(null);
  const [activeChamaMember, setActiveChamaMember] = useState(null);
  const [fetchLoading, setFetchLoading] = useState(false);

  // Fetching chamas only when auth is resolved and user is present
  const loading = authLoading || fetchLoading;

  // Fetch user's chamas when auth is resolved and user is present
  useEffect(() => {
    // Don't fetch chamas while auth is still loading, or if not authenticated
    if (authLoading) return;
    if (!user) return;

    setFetchLoading(true);
    api.get("/chamas")
      .then((res) => {
        const userChamas = res.data;
        setChamas(userChamas);
        
        if (userChamas.length === 1) {
          // If only one chama, load directly
          setActiveChamaId(userChamas[0].chama._id);
          setActiveChamaMember(userChamas[0]);
        } else if (userChamas.length > 1) {
          // Show workspace selector - set first active but let user switch
          setActiveChamaId(userChamas[0].chama._id);
          setActiveChamaMember(userChamas[0]);
        }
      })
      .catch(() => {
        // No chamas or error - user needs to create one
        setChamas([]);
      })
      .finally(() => setFetchLoading(false));
  }, [authLoading, user]);

  const switchChama = useCallback((chamaId) => {
    const chamaMember = chamas.find(c => c.chama._id === chamaId);
    if (chamaMember) {
      setActiveChamaId(chamaId);
      setActiveChamaMember(chamaMember);
    }
  }, [chamas]);

  const createChama = useCallback(async (data) => {
    const res = await api.post("/chamas", data);
    const newChama = res.data;
    
    setChamas(prev => [...prev, newChama.member ? { ...newChama, chama: newChama.chama } : newChama]);
    
    // If this is the first chama, make it active
    if (chamas.length === 0) {
      setActiveChamaId(newChama.chama._id);
      setActiveChamaMember(newChama.member ? { chama: newChama.chama, role: newChama.member.role } : newChama);
    }
    
    return newChama;
  }, [chamas.length]);

  const activeChama = () => activeChamaId ? chamas.find(c => c.chama._id === activeChamaId)?.chama : null;

  const value = {
    chamas,
    activeChamaId,
    activeChama,
    activeChamaMember,
    loading,
    switchChama,
    createChama,
    isMultiTenant: chamas.length > 1,
  };

  return (
    <ChamaContext.Provider value={value}>
      {children}
    </ChamaContext.Provider>
  );
}