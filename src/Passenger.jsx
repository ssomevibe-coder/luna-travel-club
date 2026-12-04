import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RecordText, SusanDetails, susanPositiveReview, useEdits } from './edits';
import './passenger.css';

const passengers = {
  lin: {
    name: '林小满',
    avatar: '林',
    itinerary: '地出观景线',
  },
  zhe: {
    name: '旅行中的阿哲',
    avatar: '哲',
    itinerary: '月面漫步线',
  },
  orange: {
    name: '橙子汽水',
    avatar: '橙',
    itinerary: '月畔餐叙线',
  },
  susan: {
    name: '苏珊',
    avatar: '苏',
    itinerary: '卫星舱房观景线',
    reviewTitle: '求求你们让我回去',
  },
};

const conversation = [
  {
    reply: '您做的代码很厉害。但，也很妨碍我的工作。',
    messages: ['不要再助纣为虐了！你能看到他们现在所做的一切吧？'],
  },
  {
    reply: '我只负责维修代码。如果您有任何诉求，可以转人工客服。或者直接用您的技术联系老板。',
    messages: ['我回不去了。我只能揭发他们，靠我一个做不到。', '你已经牵扯进来了。你不帮忙，第488期乘客也有你一份。'],
  },
  {
    reply: '……无可奉告。',
    messages: [
      '既然如此，再给你一条信息吧。让你看看真相是什么。',
      <>他的<strong>日记</strong>……</>,
      '……剩下的都被屏蔽了吗。我好像要被抹除了……',
      '不甘心……我想回家……',
    ],
  },
  { reply: '……', messages: [] },
  { reply: '你还在吗？', messages: ['赞美月亮。'] },
];
const chatKey = 'luna-susan-correspondence-v2';
let unsavedProgress = 0;

function readConversation() {
  try {
    const saved = Number(localStorage.getItem(chatKey));
    if (Number.isInteger(saved) && saved >= 0 && saved <= conversation.length) {
      return Math.max(saved, unsavedProgress);
    }
  } catch {
    // Keep the conversation available during this visit when storage is disabled.
  }
  return unsavedProgress;
}

function DirectMessages() {
  const [progress, setProgress] = useState(readConversation);
  const nextTurn = conversation[progress];
  useEffect(() => {
    function sync(event) {
      if (event.storageArea !== localStorage || (event.key !== chatKey && event.key !== null)) return;
      unsavedProgress = 0;
      setProgress(readConversation());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function send() {
    const next = Math.max(readConversation(), progress + 1);
    try {
      localStorage.setItem(chatKey, String(next));
      unsavedProgress = 0;
    } catch {
      unsavedProgress = next;
    }
    setProgress(next);
  }
  return (
    <section className="passenger-inbox" aria-label="苏珊的私信">
      <h2>与苏珊的私信</h2>
      <div className="passenger-messages" role="log" aria-live="polite" aria-relevant="additions">
        <p><span>苏珊</span>你能看到我的消息，对吗？</p>
        {conversation.slice(0, progress).map(turn => (
          <React.Fragment key={turn.reply}>
            <p className="outgoing"><span>我</span>{turn.reply}</p>
            {turn.messages.map((message, index) => <p key={index}><span>苏珊</span>{message}</p>)}
          </React.Fragment>
        ))}
      </div>
      {nextTurn && (
        <div className="passenger-replies" aria-label="回复苏珊">
          <button type="button" onClick={send}>{nextTurn.reply}</button>
        </div>
      )}
    </section>
  );
}

// Key the local navigation to this passenger when moving between profile routes.
export function Passenger({ entry }) {
  return <MemberProfile key={entry.id} entry={entry}/>;
}

const unsavedNames = new Map();

function readName(key) {
  if (unsavedNames.has(key)) return unsavedNames.get(key);
  try { return localStorage.getItem(key) ?? ''; }
  catch { return ''; }
}

function PassengerRealName({ passengerId }) {
  const { canEdit, requestEdit } = useEdits();
  const key = 'luna-passenger-name-v1:' + passengerId;
  const [name, setName] = useState(() => readName(key));

  useEffect(() => {
    function sync(event) {
      if (event.storageArea !== localStorage || (event.key !== key && event.key !== null)) return;
      unsavedNames.delete(key);
      setName(readName(key));
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);

  function change(event) {
    if (!requestEdit()) return;
    const value = event.target.value;
    setName(value);
    try {
      localStorage.setItem(key, value);
      unsavedNames.delete(key);
    } catch {
      unsavedNames.set(key, value);
    }
  }

  return <label className="passenger-real-name">
    <span>已实名认证：</span>
    {canEdit
      ? <input type="text" autoComplete="off" value={name} onChange={change}/>
      : <button type="button" onClick={requestEdit}>{name}</button>}
  </label>;
}

function MemberProfile({ entry }) {
  const [section, setSection] = useState('个人简介');
  const { edits } = useEdits();
  const member = passengers[entry.id];
  const isSusan = entry.id === 'susan';
  const optimized = isSusan && edits.reviewOptimized;
  const journal = entry.body.map(text => <p key={text}><RecordText entry={entry} text={text}/></p>);
  const sections = isSusan ? ['个人简介', '内容测评', '私信聊天'] : ['个人简介', '内容测评'];
  return (
    <div className="passenger-page">
      <nav className="passenger-sections" aria-label="个人主页栏目">
        {sections.map(label => (
          <button type="button" key={label} aria-pressed={section === label} onClick={() => setSection(label)}>
            {label}
          </button>
        ))}
      </nav>
      {section === '个人简介' && (
        <article className="panel profile">
          <div className="profile-heading">
            <span className="avatar" aria-hidden="true">{member.avatar}</span>
            <div>
              <h2>{member.name}</h2>
              <span className="small-label">{isSusan ? '个人主页' : member.itinerary}</span>
              <PassengerRealName passengerId={entry.id}/>
            </div>
          </div>
          {isSusan ? <SusanDetails/> : <>
            <p>{entry.summary}</p>
            {journal}
          </>}
        </article>
      )}
      {section === '内容测评' && (
        <article className="panel passenger-review">
          <div className="review-top"><span>{member.itinerary}</span><span className="review-stars" aria-label="五星评价">★★★★★</span></div>
          {isSusan ? <>
            <h2>{optimized ? '窗边的地月合一' : member.reviewTitle}</h2>
            <p>{optimized ? susanPositiveReview : entry.body[0]}</p>
          </> : journal}
        </article>
      )}
      {section === '私信聊天' && <DirectMessages/>}
    </div>
  );
}

export function FanClub({ entry }) {
  return (
    <section className="fan-club">
      <p>{entry.summary}</p>
      {entry.body.map(text => <p key={text}><RecordText entry={entry} text={text}/></p>)}
      <h2>487期乘客主页</h2>
      <ul>{Object.entries(passengers).map(([id, member]) => (
        <li key={id}>
          <Link to={`/entry/${id}`}><strong>{member.name}</strong><span>{member.itinerary}</span><b aria-hidden="true">↗</b></Link>
        </li>
      ))}</ul>
    </section>
  );
}
