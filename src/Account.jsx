import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EditableText, repairFields, useEdits } from './edits';
import './account.css';

const administrator = { username: 'admin', password: 'amster', role: '网站管理员', level: 1 };
const guest = { username: '', role: '访客', level: 0 };
const gameKey = 'luna-tour-accounts-v1';
const offerKey = 'luna-tour-offer-complete-v1';
const GameContext = createContext(null);

function readSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(gameKey)) || {};
    return {
      username: saved.username === administrator.username ? administrator.username : '',
      assessment: ['regret', 'perfect'].includes(saved.assessment) ? saved.assessment : null,
    };
  } catch {
    return { username: '', assessment: null };
  }
}

export function GameProvider({ children }) {
  const [save, setSave] = useState(readSave);
  const memoryOnly = useRef(false);
  const { pathname } = useLocation();
  const atOffer = pathname === '/' || pathname.replace(/\/+$/, '') === '/offer';
  const lastAtOffer = useRef(atOffer);
  const [offerComplete, setOfferComplete] = useState(() => {
    try { return localStorage.getItem(offerKey) === '1'; }
    catch { return false; }
  });
  useEffect(() => {
    function sync(event) {
      if (event.storageArea !== localStorage) return;
      if (event.key === gameKey || event.key === null) {
        setSave(readSave());
        memoryOnly.current = false;
      }
      if (event.key === offerKey || event.key === null) {
        setOfferComplete(localStorage.getItem(offerKey) === '1');
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    if (lastAtOffer.current && !atOffer && !offerComplete) {
      setOfferComplete(true);
      try { localStorage.setItem(offerKey, '1'); }
      catch { /* The in-memory flag still covers navigation in this visit. */ }
    }
    lastAtOffer.current = atOffer;
  }, [atOffer, offerComplete]);
  const current = save.username === administrator.username ? administrator : guest;

  function write(changes) {
    // A different tab may have saved a newer assessment or identity since render.
    const latest = memoryOnly.current ? save : readSave();
    const next = { ...latest, ...changes };
    try {
      localStorage.setItem(gameKey, JSON.stringify(next));
      memoryOnly.current = false;
    } catch {
      memoryOnly.current = true;
    }
    setSave(next);
  }

  function login(username, password) {
    if (username.trim() !== administrator.username || password !== administrator.password) return false;
    write({ username: administrator.username });
    return true;
  }

  function assess(edits) {
    const outcome = repairFields.every(key => edits[key] === true) ? 'perfect' : 'regret';
    write({ assessment: outcome });
    return outcome;
  }

  return (
    <GameContext.Provider value={{
      offerComplete,
      username: current.username,
      role: current.role,
      level: current.level,
      login,
      logout: () => write({ username: '' }),
      assessment: save.assessment,
      assess,
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  return useContext(GameContext);
}

export function Offer() {
  const { offerComplete } = useGame();
  if (offerComplete) return <Navigate to="/home" replace/>;
  return (
    <main className="offer-page">
      <div className="offer-mailbox"><span className="mail-symbol" aria-hidden="true">✉</span> 工作邮箱 <span aria-hidden="true">/</span> 收件箱</div>
      <article className="offer-letter">
        <div className="offer-letterhead">
          <span className="offer-seal" aria-hidden="true">玉</span>
          <div><strong>玉蟾集团</strong><small>人力资源部</small></div>
          <span className="offer-reference">人事函 · 017</span>
        </div>
        <h1>录用通知书</h1>
        <dl className="offer-address">
          <div><dt>发件人</dt><dd>玉蟾集团人力资源部</dd></div>
          <div><dt>收件人</dt><dd>新任网站管理员</dd></div>
        </dl>
        <div className="offer-copy">
          <p>您好：</p>
          <p>很高兴通知您，玉蟾集团正式聘用您担任旗下露娜号旅行团的网站管理员。感谢您愿意在这个航次加入我们。</p>
          <p>近日，有乘客反映官网出现了异常文字。请您在下一班旅客登船前核对页面，完成修复后，通过工作台提交验收。</p>
        </div>
        <div className="offer-credentials">
          <span>管理员账号 <code>admin</code></span>
          <span>初始密码 <code>amster</code></span>
        </div>
        <p className="offer-signature">玉蟾集团人力资源部</p>
        <div className="offer-actions"><Link to="/home">前往露娜号旅行团主页 <span aria-hidden="true">↗</span></Link></div>
      </article>
    </main>
  );
}

function AccountFrame({ section, title, children }) {
  return (
    <main className="inner account-page">
      <Link className="back-link" to="/home">← 返回旅行首页</Link>
      <div className="eyebrow">{section}</div>
      <h1>{title}</h1>
      {children}
    </main>
  );
}

function RequireLogin() {
  const location = useLocation();
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }}/>;
}

export function Login() {
  const game = useGame();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    if (!game.login(username, password)) {
      setError('账号或密码有误，请重新输入。');
      return;
    }
    const from = location.state?.from;
    navigate(typeof from === 'string' && /^\/(?!\/)/.test(from) ? from : '/account', { replace: true });
  }
  return (
    <AccountFrame title="用户登录" section="玉蟾集团 · 账户服务">
      <p className="index-note">首次登录请使用邀请函中的账号和密码。系统会核对您的<EditableText field="loginNotice" original="遗体" replacement="身份" label="修改登录说明中的遗体"/>。</p>
      <form onSubmit={submit} className="account-form" autoComplete="off">
        <label>账号<input name="username" required value={username} onChange={event => setUsername(event.target.value)} autoCapitalize="none" spellCheck={false}/></label>
        <label>密码<input name="password" required type="password" value={password} onChange={event => setPassword(event.target.value)}/></label>
        {error && <p role="alert" className="account-error">{error}</p>}
        <button type="submit" className="button light">登录 <span aria-hidden="true">→</span></button>
      </form>
    </AccountFrame>
  );
}

export function Account() {
  const game = useGame();
  const navigate = useNavigate();
  if (!game.level) return <RequireLogin/>;
  return (
    <AccountFrame title="账号管理" section="露娜号旅行团 · 员工中心">
      <div className="panel account-panel">
        <h2>{game.role}</h2><p>当前账号　<code>{game.username}</code></p>
        <div className="account-shortcuts">
          <Link to="/workbench">工作台检索 <span>↗</span></Link>
        </div>
        <div className="account-actions">
          <Link to="/login" className="button">切换账号</Link>
          <button className="button" onClick={() => { game.logout(); navigate('/home'); }}>退出登录</button>
        </div>
      </div>
    </AccountFrame>
  );
}

export function Workbench() {
  const game = useGame();
  const { edits } = useEdits();
  const navigate = useNavigate();
  if (!game.level) return <RequireLogin/>;
  return (
    <AccountFrame title="工作台检索" section="玉蟾集团 · 运维中心">
      <div className="panel account-panel">
        <h2>航班发布前验收</h2>
        <p>提交后，系统将核对当前页面的修复状态，并回传本次验收结果。</p>
        <button className="button light" onClick={() => navigate('/ending/' + game.assess(edits))}>提交验收 <span aria-hidden="true">→</span></button>
      </div>
    </AccountFrame>
  );
}

const endings = {
  perfect: {
    number: '结局一',
    title: '完美达成',
    status: '全部修复 · 验收通过',
    letter: '末班乘客合上舷窗的那一刻，官网重新开放了预订。人事部发来一封感谢信，称这次修订让每位旅客都能看见最美的月球。你翻回那条五星评价，头像再也没有亮过。',
  },
  regret: {
    number: '结局二',
    title: '遗憾收场',
    status: '仍有异常 · 验收未通过',
    letter: '航班照常离港。你的验收单被退回，备注栏只写着“有内容未处理”。夜班结束前，你再一次打开官网。页面的某个角落，仍有人试着让地球听见。',
  },
};

export function Ending() {
  const { id } = useParams();
  const game = useGame();
  if (!game.level) return <RequireLogin/>;
  if (game.assessment !== id || !Object.hasOwn(endings, id)) return <Navigate replace to="/workbench"/>;
  const ending = endings[id];
  return (
    <AccountFrame title={ending.title} section={ending.number + ' · 工作台回执'}>
      <article className="panel ending-panel"><h2>{ending.status}</h2><p>{ending.letter}</p></article>
      <div className="account-actions"><Link className="button light" to="/home">继续浏览官网</Link><Link className="button" to="/workbench">返回工作台</Link></div>
    </AccountFrame>
  );
}
