import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createDefaultPlan } from './defaults.js';
import { clampPlanningHorizon } from '../lib/planningHorizon.js';
import { loadPlan, savePlan } from './planStore.js';
import { mergePlan } from './mergePlan.js';
import { clearSession, loadCachedUser, loadToken, saveSession } from './authStore.js';
import {
  acceptShare as apiAcceptShare,
  createShare,
  fetchIncomingShares,
  fetchWorkspace,
  login as apiLogin,
  register as apiRegister,
  saveSystemDefaults,
  saveWorkspace,
} from './planApi.js';

function newPlanRecord(name, plan) {
  return {
    id: crypto.randomUUID(),
    name: name || 'Untitled plan',
    plan,
    updatedAt: new Date().toISOString(),
  };
}

export function usePlanState() {
  const [plan, setPlan] = useState(() => mergePlan(loadPlan()));
  const [user, setUser] = useState(() => loadCachedUser());
  const [plans, setPlans] = useState([]);
  const [activePlanId, setActivePlanId] = useState(null);
  const [saveStatus, setSaveStatus] = useState('local');
  const [incomingShares, setIncomingShares] = useState([]);
  const systemDefaultsRef = useRef(null);
  const skipNextSave = useRef(false);
  const planRef = useRef(plan);
  planRef.current = plan;

  const persistLocal = useCallback((nextPlan) => {
    savePlan(nextPlan);
  }, []);

  const seedWorkspaceIfEmpty = useCallback(async (token, data) => {
    const list = Array.isArray(data.plans) ? data.plans : [];
    if (list.length) return data;
    const seeded = newPlanRecord('My plan', mergePlan(planRef.current, data.systemDefaults));
    await saveWorkspace(token, { plans: [seeded], activePlanId: seeded.id });
    return { ...data, plans: [seeded], activePlanId: seeded.id };
  }, []);

  const syncWorkspace = useCallback(
    async (nextPlans, nextActiveId, token) => {
      setSaveStatus('saving…');
      try {
        await saveWorkspace(token, { plans: nextPlans, activePlanId: nextActiveId });
        setSaveStatus('saved');
      } catch {
        setSaveStatus('save failed');
      }
    },
    []
  );

  const applyWorkspace = useCallback((data) => {
    const list = Array.isArray(data.plans) ? data.plans : [];
  if (data.systemDefaults) systemDefaultsRef.current = data.systemDefaults;
    if (!list.length) {
      const fresh = newPlanRecord('My plan', mergePlan(loadPlan(), systemDefaultsRef.current));
      setPlans([fresh]);
      setActivePlanId(fresh.id);
      skipNextSave.current = true;
      setPlan(mergePlan(fresh.plan, systemDefaultsRef.current));
      return [fresh];
    }
    setPlans(list);
    const activeId = data.activePlanId || list[0].id;
    setActivePlanId(activeId);
    const active = list.find((p) => p.id === activeId) || list[0];
    skipNextSave.current = true;
    setPlan(mergePlan(active.plan, systemDefaultsRef.current));
    return list;
  }, []);

  useEffect(() => {
    const token = loadToken();
    if (!token) return;
    (async () => {
      try {
        const data = await seedWorkspaceIfEmpty(token, await fetchWorkspace(token));
        applyWorkspace(data);
        const shares = await fetchIncomingShares(token);
        setIncomingShares(shares.shares || []);
        setSaveStatus('cloud');
      } catch {
        clearSession();
        setUser(null);
        setSaveStatus('local');
      }
    })();
  }, [applyWorkspace, seedWorkspaceIfEmpty]);

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    persistLocal(plan);
    if (!user) return;
    const token = loadToken();
    if (!token || !activePlanId) return;
    const t = setTimeout(() => {
      setPlans((currentPlans) => {
        const nextPlans = currentPlans.map((p) =>
          p.id === activePlanId ? { ...p, plan, updatedAt: new Date().toISOString() } : p
        );
        syncWorkspace(nextPlans, activePlanId, token);
        return nextPlans;
      });
    }, 700);
    return () => clearTimeout(t);
  }, [plan, user, activePlanId, persistLocal, syncWorkspace]);

  const patch = useCallback((key, value) => {
    setPlan((current) => ({
      ...current,
      [key]: typeof value === 'function' ? value(current[key]) : { ...current[key], ...value },
    }));
  }, []);

  const setField = useCallback((key, value) => {
    setPlan((current) => ({ ...current, [key]: value }));
  }, []);

  const resetToDefaults = useCallback(() => {
    setPlan(mergePlan(createDefaultPlan(), systemDefaultsRef.current));
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { token, user: nextUser } = await apiLogin(email, password);
      saveSession(token, nextUser);
      setUser(nextUser);
      const data = await seedWorkspaceIfEmpty(token, await fetchWorkspace(token));
      applyWorkspace(data);
      const shares = await fetchIncomingShares(token);
      setIncomingShares(shares.shares || []);
      setSaveStatus('cloud');
    },
    [applyWorkspace, seedWorkspaceIfEmpty]
  );

  const register = useCallback(async (email, password) => {
    const { token, user: nextUser } = await apiRegister(email, password);
    saveSession(token, nextUser);
    setUser(nextUser);
    const fresh = newPlanRecord('My plan', mergePlan(planRef.current));
    setPlans([fresh]);
    setActivePlanId(fresh.id);
    skipNextSave.current = true;
    setPlan(mergePlan(fresh.plan, systemDefaultsRef.current));
    await saveWorkspace(token, { plans: [fresh], activePlanId: fresh.id });
    setSaveStatus('cloud');
  }, []);

  const logout = useCallback(() => {
    savePlan(planRef.current);
    clearSession();
    setUser(null);
    setPlans([]);
    setActivePlanId(null);
    setIncomingShares([]);
    setSaveStatus('local');
    skipNextSave.current = true;
    setPlan(mergePlan(loadPlan()));
  }, []);

  const switchPlan = useCallback(
    (id) => {
      const found = plans.find((p) => p.id === id);
      if (!found) return;
      setActivePlanId(id);
      skipNextSave.current = true;
      setPlan(mergePlan(found.plan, systemDefaultsRef.current));
      const token = loadToken();
      if (token && user) syncWorkspace(plans, id, token);
    },
    [plans, user, syncWorkspace]
  );

  const newPlan = useCallback(async () => {
    const fresh = newPlanRecord(`Plan ${plans.length + 1}`, createDefaultPlan());
    const nextPlans = [...plans, fresh];
    setPlans(nextPlans);
    setActivePlanId(fresh.id);
    skipNextSave.current = true;
    setPlan(mergePlan(fresh.plan, systemDefaultsRef.current));
    const token = loadToken();
    if (token && user) await saveWorkspace(token, { plans: nextPlans, activePlanId: fresh.id });
  }, [plans, user]);

  const renamePlan = useCallback(
    async (id, name) => {
      const nextPlans = plans.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p));
      setPlans(nextPlans);
      const token = loadToken();
      if (token && user) await saveWorkspace(token, { plans: nextPlans, activePlanId: activePlanId });
    },
    [plans, user, activePlanId]
  );

  const shareActivePlan = useCallback(
    async (recipientEmail) => {
      const token = loadToken();
      if (!token || !activePlanId) throw new Error('Sign in and select a plan');
      const email = String(recipientEmail || '')
        .trim()
        .toLowerCase();
      if (!email.includes('@')) throw new Error('Enter a valid email address');
      return createShare(token, email, activePlanId);
    },
    [activePlanId]
  );

  const acceptShare = useCallback(
    async (shareId) => {
      const token = loadToken();
      if (!token) return;
      const data = await apiAcceptShare(token, shareId);
      applyWorkspace({ plans: data.plans, activePlanId: data.activePlanId });
      const shares = await fetchIncomingShares(token);
      setIncomingShares(shares.shares || []);
    },
    [applyWorkspace]
  );

  const publishSystemDefaults = useCallback(async () => {
    const token = loadToken();
    if (!token || user?.role !== 'admin') return;
    await saveSystemDefaults(token, createDefaultPlan());
    alert('Organization defaults published');
  }, [user]);

  const inputs = useMemo(() => plan, [plan]);

  const cloud = {
    user,
    plans,
    activePlanId,
    saveStatus,
    incomingShares,
    login,
    register,
    logout,
    switchPlan,
    newPlan,
    renamePlan,
    shareActivePlan,
    acceptShare,
    publishSystemDefaults,
  };

  return {
    plan,
    inputs,
    setPlan,
    cloud,
    setGen1: (value) => patch('gen1', value),
    setGen2: (value) => patch('gen2', value),
    setCareCosts: (value) => {
      setPlan((current) => {
        const careCosts = {
          ...current.careCosts,
          ...value,
          ...(value.totalYears !== undefined ? { totalYears: clampPlanningHorizon(value.totalYears) } : {}),
        };
        const crossover = careCosts.yearsIndependent + careCosts.yearsAssisted;
        return {
          ...current,
          careCosts,
          casita: { ...current.casita, skilledCrossoverYear: crossover },
        };
      });
    },
    setAgeInPlace: (value) => patch('ageInPlace', value),
    setCareFinancing: (value) => patch('careFinancing', value),
    setCasita: (value) => patch('casita', value),
    setNewHome: (value) => patch('newHome', value),
    setRental: (value) => patch('rental', value),
    setEconomics: (value) => patch('economics', value),
    setHomeCareHours: (value) => setField('homeCareHours', value),
    setSellingCostPct: (value) => setField('sellingCostPct', value),
    setScenario1Rental: (value) => setField('scenario1Rental', value),
    setScenario2Rental: (value) => setField('scenario2Rental', value),
    setScenario3Rental: (value) => setField('scenario3Rental', value),
    setScenario3ManualDP: (value) => setField('scenario3ManualDP', value),
    resetToDefaults,
  };
}