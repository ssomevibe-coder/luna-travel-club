import React, { useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { forumThreads, searchForumThreads } from './data';
import InlineEmphasis from './InlineEmphasis';
import Moon from './Moon';
import { useForum } from './ForumSession';
import './forum.css';

function ForumLayout({ children }) {
  const { signedIn, logout } = useForum();
  return <div className="order-forum">
    <header className="forum-header">
      <Link className="forum-brand" to="/forum" aria-label="渴月教内部论坛首页">
        <span className="forum-seal" aria-hidden="true"/>渴月教内部论坛
      </Link>
      <nav aria-label="论坛导航">
        <Link to="/home">返回旅行首页</Link>
        <Link to="/search">旅行团资料检索</Link>
        {signedIn && <button type="button" onClick={logout}>退出论坛</button>}
      </nav>
    </header>
    <main className="forum-main">{children}</main>
  </div>;
}

export function ForumLogin() {
  const { signedIn, login } = useForum();
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  if (signedIn) {
    const target = forumThreads.find(thread => thread.path === params.get('returnTo'));
    return <Navigate to={target?.path ?? '/forum'} replace/>;
  }

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (!login(fields.get('username'), fields.get('password'))) {
      setError('论坛账号或密码有误，请重新输入。');
    }
  }

  return <ForumLayout>
    <div className="forum-login">
      <div className="forum-login-cover"><Moon/></div>
      <form className="forum-login-form" onSubmit={submit}>
        <h1>论坛登录</h1>
        <label>论坛账号<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required/></label>
        <label>论坛密码<input name="password" type="password" autoComplete="current-password" required/></label>
        {error && <p role="alert">{error}</p>}
        <button type="submit">登录论坛 <span aria-hidden="true">→</span></button>
      </form>
    </div>
  </ForumLayout>;
}

function ForumSearch() {
  const { signedIn } = useForum();
  const guestNotice = useRef(null);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const results = signedIn && query ? searchForumThreads(query) : [];

  function submit(event) {
    event.preventDefault();
    if (!signedIn) {
      guestNotice.current.showModal();
      return;
    }
    setQuery(draft.trim());
  }
  return <div className="forum-search">
    <form role="search" aria-label="论坛搜索" onSubmit={submit}>
      <input type="search" aria-label="搜索论坛帖子" placeholder="搜索论坛帖子"
        value={draft} onChange={event => { setDraft(event.target.value); setQuery(''); }}/>
      <button type="submit">搜索</button>
    </form>
    <div className="forum-search-status" role="status">
      {signedIn && query && (results.length ? `找到 ${results.length} 个主题` : '无关联帖子')}
    </div>
    {results.length > 0 && <ul aria-label="论坛搜索结果">
      {results.map(thread => <li key={thread.id}>
        <Link to={thread.path} target="_blank" rel="noopener" title="在新标签页打开">
          {thread.title}<span aria-hidden="true">↗</span>
        </Link>
      </li>)}
    </ul>}
    {!signedIn && <dialog ref={guestNotice} className="forum-guest-notice" aria-labelledby="forum-guest-message">
      <p id="forum-guest-message">信施月予，渴月得幸；非渴月者，勿得月恩。</p>
      <button type="button" onClick={() => guestNotice.current.close()}>关闭</button>
    </dialog>}
  </div>;
}

export function ForumHome() {
  const { signedIn, logout } = useForum();
  const [params] = useSearchParams();
  const requestedTopic = forumThreads.find(thread => thread.path === params.get('returnTo'));
  const loginPath = requestedTopic ? '/forum/login?' + new URLSearchParams({ returnTo: requestedTopic.path }) : '/forum/login';
  return <main className="order-forum forum-home">
    <Moon/>
    <div className="forum-home-account">
      {signedIn ? <button type="button" onClick={logout}>退出论坛</button> : <Link to={loginPath}>登录</Link>}
    </div>
    <div className="forum-home-content">
      <h1>渴月教内部论坛</h1>
      <ForumSearch key={signedIn ? 'member' : 'guest'}/>
    </div>
  </main>;
}

function ForumArticle({ entry }) {
  if (entry.roster) {
    return <table className="forum-roster" aria-label="第487期献灵名单">
      <thead><tr><th scope="col">网络ID</th><th scope="col">真实姓名</th><th scope="col">是否献灵</th></tr></thead>
      <tbody>{entry.roster.map(person => <tr key={person.screenName}>
        <th scope="row">{person.screenName}</th>
        <td>{person.realName}</td>
        <td className={person.status === '待献灵' ? 'roster-pending' : undefined}>{person.status}</td>
      </tr>)}</tbody>
    </table>;
  }
  if (entry.forumTopic.format === 'manuscript' || entry.forumTopic.format === 'transcript') {
    return <article className="forum-manuscript">
      {entry.summary && <p className="manuscript-note">{entry.summary}</p>}
      {entry.body.map(paragraph => <p key={paragraph}><InlineEmphasis text={paragraph}/></p>)}
    </article>;
  }
  if (!entry.body) return null;
  return <ol className="forum-thread" aria-label="按发表顺序排列的帖子">
      {entry.body.map((paragraph, index) => {
        const author = entry.authors?.[index] || '匿名会员';
        return <li key={paragraph} className="forum-message">
          <div className="forum-byline">
            <span className="forum-author">{author}</span>
            <span className="forum-floor">{index === 0 ? '楼主' : (index + 1) + ' 楼'}</span>
          </div>
          <p>{paragraph}</p>
        </li>;
      })}
  </ol>;
}

export default function OrderForum({ entry }) {
  const topic = entry.forumTopic;
  const category = entry.authors ? '主题讨论' : topic.heading ? topic.title : entry.type;
  return <ForumLayout>
    <div className="forum-masthead">
      <Moon/>
      <div className="forum-topic">
        {category && <p>{category}</p>}
        <h1>{topic.heading ?? topic.title}</h1>
      </div>
    </div>
    <ForumSearch key={entry.id}/>
    <ForumArticle entry={entry}/>
  </ForumLayout>;
}
