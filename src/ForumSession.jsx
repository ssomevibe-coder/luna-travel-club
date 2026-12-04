import React, { createContext, useContext, useEffect, useState } from 'react';

const ForumContext = createContext(null);
const sessionKey = 'luna-order-forum-session-v1';

function restoreSession() {
  try {
    const stored = localStorage.getItem(sessionKey);
    if (stored !== null) return stored === 'jordan';

    // Preserve forum access already earned in the version with a shared login.
    const legacy = JSON.parse(localStorage.getItem('luna-tour-accounts-v1'));
    if (legacy?.username === 'jordan' || (legacy?.username === 'admin' && legacy.forumVerified === true)) {
      localStorage.setItem(sessionKey, 'jordan');
      return true;
    }
  } catch { /* A fresh session can also run in memory. */ }
  return false;
}

export function ForumProvider({ children }) {
  const [signedIn, setSignedIn] = useState(restoreSession);
  useEffect(() => {
    function sync(event) {
      if (event.storageArea === localStorage && (event.key === sessionKey || event.key === null)) {
        setSignedIn(localStorage.getItem(sessionKey) === 'jordan');
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function save(active) {
    try { localStorage.setItem(sessionKey, active ? 'jordan' : 'signed-out'); }
    catch { /* Keep the forum session available in this tab. */ }
    setSignedIn(active);
  }
  function login(username, password) {
    if (username.trim() !== 'jordan' || password !== 'tide-17') return false;
    save(true);
    return true;
  }
  return <ForumContext.Provider value={{ signedIn, login, logout: () => save(false) }}>
    {children}
  </ForumContext.Provider>;
}

export function useForum() { return useContext(ForumContext); }
