import { useEffect, useState } from 'react';
import { Button } from './ui/index.jsx';

export default function PlansBar({ cloud, focusAuth }) {
  const [showAuth, setShowAuth] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shareEmail, setShareEmail] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');
  const [shareFeedbackError, setShareFeedbackError] = useState(false);
  const [mode, setMode] = useState('login');
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (focusAuth) setShowAuth(true);
  }, [focusAuth]);

  if (!cloud) return null;

  const {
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
  } = cloud;

  const active = plans.find((p) => p.id === activePlanId);

  const submitAuth = async (e) => {
    e.preventDefault();
    try {
      if (mode === 'login') await login(email, password);
      else await register(email, password);
      setShowAuth(false);
      setPassword('');
    } catch (err) {
      alert(err.message || 'Sign in failed');
    }
  };

  return (
    <div className="px-4 py-3 border-b-2 border-forest bg-[#EDE7DB] text-sm" role="region" aria-label="Account">
      <p className="font-display uppercase text-xs tracking-wide text-forestDeep mb-2">Account · cloud save</p>
      <div className="flex flex-wrap items-center gap-2">
        {!user ? (
          <>
            <span className="text-brandBlack font-medium">
              All tabs work here without signing in — data saves in this browser. Sign in to sync named plans to the cloud.
            </span>
            <Button type="button" variant="outline" className="text-xs py-1 px-2" onClick={() => setShowAuth((v) => !v)}>
              {showAuth ? 'Hide sign in' : 'Sign in or register'}
            </Button>
          </>
        ) : (
          <>
            <span className="text-secondary truncate max-w-[140px]">{user.email}</span>
            <select
              className="text-xs border border-[#C8BCA6] rounded px-2 py-1 bg-white max-w-[180px]"
              value={activePlanId || ''}
              onChange={(e) => switchPlan(e.target.value)}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="text-xs border border-[#C8BCA6] rounded px-2 py-1 w-28"
              placeholder="Rename"
              value={newName || active?.name || ''}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={() => {
                if (newName && activePlanId) renamePlan(activePlanId, newName);
                setNewName('');
              }}
            />
            <Button type="button" variant="outline" className="text-xs py-1 px-2" onClick={() => newPlan()}>
              New plan
            </Button>
            <span className="text-[10px] uppercase tracking-wide text-secondary">{saveStatus}</span>
            {user.role === 'admin' && (
              <Button type="button" variant="outline" className="text-xs py-1 px-2" onClick={publishSystemDefaults}>
                Publish org defaults
              </Button>
            )}
            <Button type="button" variant="outline" className="text-xs py-1 px-2" onClick={logout}>
              Sign out
            </Button>
          </>
        )}
      </div>
      {user && (
        <div className="mt-2 space-y-2">
          <p className="text-[11px] text-secondary leading-snug max-w-3xl">
            Share does not send email. The other person registers or signs in with that exact address, then uses{' '}
            <span className="text-brandBlack font-medium">Accept plan</span> in Account below.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              placeholder="Their account email"
              className="text-xs border border-[#C8BCA6] rounded px-2 py-1 min-w-[200px]"
              value={shareEmail}
              onChange={(e) => {
                setShareEmail(e.target.value);
                setShareFeedback('');
                setShareFeedbackError(false);
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="text-xs py-1 px-2"
              disabled={!shareEmail.trim()}
              onClick={async () => {
                setShareFeedback('');
                setShareFeedbackError(false);
                try {
                  const email = shareEmail.trim().toLowerCase();
                  await shareActivePlan(email);
                  setShareEmail('');
                  setShareFeedback(`Invitation saved for ${email}. They will see it after they sign in.`);
                } catch (err) {
                  setShareFeedbackError(true);
                  setShareFeedback(err.message || 'Share failed');
                }
              }}
            >
              Share plan
            </Button>
          </div>
          {shareFeedback && (
            <p className={`text-xs ${shareFeedbackError ? 'text-[#A5442E]' : 'text-forestDeep'}`} role="status">
              {shareFeedback}
            </p>
          )}
          {incomingShares?.length > 0 && (
            <div className="flex flex-col gap-1 pt-1 border-t border-[#C8BCA6]/60">
              <span className="text-[10px] uppercase tracking-wide text-secondary">Plans shared with you</span>
              <div className="flex flex-wrap gap-1">
                {incomingShares.map((s) => (
                  <Button
                    key={s.id}
                    type="button"
                    variant="outline"
                    className="text-[10px] py-0.5 px-1"
                    onClick={async () => {
                      try {
                        setShareFeedbackError(false);
                        await acceptShare(s.id);
                        setShareFeedback('Plan added to your list.');
                      } catch (err) {
                        setShareFeedbackError(true);
                        setShareFeedback(err.message || 'Accept failed');
                      }
                    }}
                  >
                    Accept plan
                    {s.owner_email ? ` from ${s.owner_email}` : ''}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {showAuth && !user && (
        <form onSubmit={submitAuth} className="flex flex-wrap gap-2 mt-2 items-end">
          <input
            type="email"
            required
            placeholder="Email"
            className="text-xs border border-[#C8BCA6] rounded px-2 py-1"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password"
            className="text-xs border border-[#C8BCA6] rounded px-2 py-1"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" className="text-xs py-1 px-2">
            {mode === 'login' ? 'Sign in' : 'Register'}
          </Button>
          <button type="button" className="text-xs text-mustard underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Create account' : 'Use existing account'}
          </button>
        </form>
      )}
    </div>
  );
}