import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  HashRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation,
  useParams, useSearchParams,
} from 'react-router-dom';
import './styles.css';
import Moon from './Moon';
import ShipGallery from './ShipGallery';
import { ConfidentialNotes, DamagedCabinLine, EditProvider, EditableText, RecordText, Reviews } from './edits';
import { GameProvider, useGame, Offer, Login, Account, Workbench, Ending } from './Account';
import { Passenger, FanClub } from './Passenger';
import OrderForum, { ForumHome, ForumLogin } from './OrderForum';
import { ForumProvider, useForum } from './ForumSession';
import { records } from './catalog';
import { discoverBySearch, forumEntries, isDiscovered, searchEntries } from './data';
import './travel.css';

const brand = '露娜号旅行团';
const passengerIds = ['lin', 'zhe', 'orange', 'susan'];

function Header() {
  const { level } = useGame();
  const [showNotice, setNotice] = useState(false);
  const timer = useRef(null);
  const location = useLocation();
  useEffect(() => {
    setNotice(false);
    return () => clearTimeout(timer.current);
  }, [location.pathname]);
  function register() {
    clearTimeout(timer.current);
    setNotice(true);
    timer.current = setTimeout(() => setNotice(false), 3200);
  }
  return <header className="site-header">
    <Link to="/home" className="brand" aria-label={brand + '首页'}>
      <span className="brand-icon" aria-hidden="true">◒</span>{brand}
    </Link>
    <nav aria-label="主导航">
      <NavLink to="/home">旅行首页</NavLink>
      <NavLink to="/search">资料检索</NavLink>
    </nav>
    <div className="header-account">
      {level > 0 ? <Link to="/account">账号管理 ↗</Link> : <Link to="/login">登录</Link>}
      <span aria-hidden="true">|</span><button onClick={register}>注册</button>
    </div>
    {showNotice && <div className="invite-notice" role="status">仅受邀请新用户可操作</div>}
  </header>;
}

function SearchForm({ initial = '', compact = false }) {
  const [value, setValue] = useState(initial);
  const [submitted, setSubmitted] = useState(null);
  const query = submitted ?? initial;
  const results = searchEntries(query);

  function submit(event) {
    event.preventDefault();
    const keyword = value.trim();
    if (keyword) discoverBySearch(keyword);
    setSubmitted(keyword);
  }
  return <div className={'search-box' + (compact ? ' compact-search-box' : '')}>
    <form className={'search-form' + (compact ? ' compact' : '')} onSubmit={submit}>
      <span aria-hidden="true">⌕</span>
      <input aria-label="搜索资料关键词" placeholder="搜索目的地、人物或关键词" value={value}
        onChange={event => { setValue(event.target.value); setSubmitted(''); }}/>
      <button aria-label="提交搜索" type="submit">↗</button>
    </form>
    <div role="status" className="search-status">
      {query && (results.length ? `找到 ${results.length} 条资料` : '暂未找到相关资料。')}
    </div>
    {results.length > 0 && <ul className="search-hits" aria-label="检索结果">
      {results.map(item => <li key={item.id}>
        <Link to={item.searchPath ?? item.forumTopic?.path ?? '/entry/' + item.id} target="_blank" rel="noopener" title="在新标签页打开">
          {item.title}<span aria-hidden="true">↗</span>
        </Link>
      </li>)}
    </ul>}
  </div>;
}

function Home() {
  return <main>
    <section className="home">
      <div className="stars"/><div className="orbital"/><Moon/>
      <div className="moon-label"><span/>月球 · 静候你的抵达</div>
      <div className="hero">
        <div className="eyebrow"><span/>下一站，月球</div>
        <h1>{brand}<span className="title-dot">.</span></h1>
        <p className="tagline">这将会是一场<EditableText field="tagline" original="有去无回" replacement="流连忘返" label="修改首页宣传文案"/>的奇妙旅程！</p>
        <p className="journey-intro">渴月AI已接入全程，为露娜号自动化旅程提供便利、保驾护航。请乘客尽情享受这段愉快美好的渴月旅程！</p>
        <div className="hero-actions">
          <Link to="/entry/itinerary" className="button light">旅游线路介绍 <span aria-hidden="true">↗</span></Link>
          <button type="button" className="text-link reviews-jump" onClick={() => document.getElementById('ship-environment')?.scrollIntoView()}>太空飞船环境 <span aria-hidden="true">↓</span></button>
          <button type="button" className="text-link reviews-jump" onClick={() => document.getElementById('reviews')?.scrollIntoView()}>用户好评 <span aria-hidden="true">↓</span></button>
        </div>
      </div>
      <div className="landing-bottom">
        <div className="coordinates"><span className="small-label">目的地坐标</span><p>00°41′15″ N &nbsp; 23°26′00″ E</p></div>
        <SearchForm compact/>
      </div>
    </section>
    <ShipGallery/>
    <Reviews/>
  </main>;
}

function Frame({ category, title, children }) {
  return <main className="inner">
    <Link className="back-link" to="/home">← 返回旅行首页</Link>
    <div className="eyebrow">{category}</div><h1>{title}</h1>
    {children}
  </main>;
}

function Search() {
  const [params] = useSearchParams();
  const { level } = useGame();
  const q = (params.get('q') || '').trim();
  return <Frame category={level ? '站内资料库' : '公开资料库'} title="资料检索">
    <p className="index-note">请输入完整关键词。乘客资料以登船时的<EditableText field="searchNotice" original="遗名" replacement="登记名" label="修改检索说明中的遗名"/>为准。</p>
    <SearchForm key={q} initial={q}/>
  </Frame>;
}

function ArchiveParagraph({ entry, text }) {
  if (entry.chant && text.startsWith(entry.chant)) {
    return <p className="ink-chant">{text.split('\n').map((line, i) => <span key={i}>{line}</span>)}</p>;
  }
  if (entry.id === 'cabins' && /^▇+$/.test(text)) return <DamagedCabinLine text={text}/>;
  return <p><RecordText entry={entry} text={text}/></p>;
}

function Entry() {
  const { id } = useParams();
  const { level } = useGame();
  const entry = records.find(item => item.id === id);
  if (!entry || !isDiscovered(entry)) return <Missing/>;
  if (entry.level > level) {
    return <Frame title="当前账号无法调阅" category="档案室">
      <p className="index-note">这份资料仅对授权员工开放。</p>
      <Link className="button" to="/login" state={{ from: '/entry/' + id }}>切换账号 ↗</Link>
    </Frame>;
  }
  if (entry.image) {
    return <main className="membership-view" aria-label={entry.title}>
      <img src={import.meta.env.BASE_URL + entry.image}
        alt="渴月教内部论坛会员卡。乔登，账号 jordan，密码 tide-17。"/>
    </main>;
  }
  return <Frame title={entry.title} category={entry.type}>
    {passengerIds.includes(id) ? <Passenger entry={entry}/> : id === 'club' ? <FanClub entry={entry}/> :
      <article className={'panel archive-page' + (entry.level ? ' internal' : '')}>
        <p className="abstract">{entry.summary}</p>
        {entry.body.map(paragraph => <ArchiveParagraph key={paragraph} entry={entry} text={paragraph}/>)}
        {entry.confidentialNotes && <ConfidentialNotes notes={entry.confidentialNotes}/>}
        {entry.links?.length > 0 && <div className="record-links">
          {entry.links.map(link => <Link key={link.id} to={'/entry/' + link.id}>{link.label} ↗</Link>)}
        </div>}
      </article>}
    <SearchForm key={id}/>
  </Frame>;
}

function Missing() {
  return <Frame title="这份资料尚未收录" category="档案室"><Link className="button" to="/search">返回资料检索</Link></Frame>;
}

function ForumPage({ entry }) {
  const { signedIn } = useForum();
  if (signedIn) return <OrderForum key={entry.id} entry={entry}/>;
  const path = entry.forumTopic.path;
  return <Navigate to={'/forum?' + new URLSearchParams({ returnTo: path })} replace/>;
}

function TravelLayout() {
  return <>
    <Header/>
    <Outlet/>
    <footer><span>© {brand}</span><span>玉蟾集团</span><span className="footer-state"><i/>旅行服务在线</span></footer>
  </>;
}

function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const heading = document.querySelector('main h1')?.textContent || document.querySelector('main')?.getAttribute('aria-label');
    const site = location.pathname.startsWith('/forum') ? '渴月教内部论坛' : brand;
    document.title = heading && !heading.includes(site) ? heading + ' · ' + site : site;
  }, [location.pathname, location.search]);
  const { username, offerComplete } = useGame();
  return <EditProvider canEdit={username === 'admin'}><Routes>
    <Route path="/forum/login" element={<ForumLogin/>}/>
    <Route path="/forum" element={<ForumHome/>}/>
    {forumEntries.map(entry => <React.Fragment key={entry.id}>
      <Route path={entry.forumTopic.path} element={<ForumPage entry={entry}/>}/>
      {!entry.forumOnly && <Route path={'/entry/' + entry.id} element={<Navigate to={entry.searchPath ?? entry.forumTopic.path} replace/>}/>}
    </React.Fragment>)}
    <Route element={<TravelLayout/>}>
      <Route path="/" element={offerComplete ? <Navigate to="/home" replace/> : <Offer/>}/>
      <Route path="/offer" element={<Offer/>}/>
      <Route path="/home" element={<Home/>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/account" element={<Account/>}/>
      <Route path="/workbench" element={<Workbench/>}/>
      <Route path="/ending/:id" element={<Ending/>}/>
      <Route path="/search" element={<Search/>}/>
      <Route path="/entry/:id" element={<Entry/>}/>
      <Route path="*" element={<Missing/>}/>
    </Route>
  </Routes></EditProvider>;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><HashRouter><ForumProvider><GameProvider><App/></GameProvider></ForumProvider></HashRouter></React.StrictMode>
);
